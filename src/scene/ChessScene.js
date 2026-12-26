import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildChessBoard, squareToWorld, BOARD_TOP_Y } from './BoardBuilder.js';
import { createCatPiece, PIECE_TITLES } from './CatPieceFactory.js';
import { CatAnimator } from './CatAnimator.js';

const CAMERA_PRESETS = {
  white: { pos: new THREE.Vector3(0, 9.2, 10.6), target: new THREE.Vector3(0, 0.35, 0) },
  black: { pos: new THREE.Vector3(0, 9.2, -10.6), target: new THREE.Vector3(0, 0.35, 0) },
  side: { pos: new THREE.Vector3(10.8, 7.6, 5.4), target: new THREE.Vector3(0, 0.35, 0) },
  top: { pos: new THREE.Vector3(0, 14.2, 0.01), target: new THREE.Vector3(0, 0, 0) }
};

/**
 * Full 3D Three.js scene controller for Cat Chess 3D:
 * manages lighting, camera presets, raycasting, piece lifecycle,
 * sideline captured cats, and animation choreography.
 */
export class ChessScene {
  constructor(canvas, callbacks = {}) {
    this.canvas = canvas;
    this.callbacks = callbacks;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0xebe3d5);
    this.scene.fog = new THREE.Fog(0xebe3d5, 22, 46);

    this.camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    this.camera.position.copy(CAMERA_PRESETS.white.pos);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      powerPreference: 'high-performance'
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;

    this.controls = new OrbitControls(this.camera, canvas);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.065;
    this.controls.maxPolarAngle = Math.PI * 0.47;
    this.controls.minPolarAngle = 0.08;
    this.controls.minDistance = 6.2;
    this.controls.maxDistance = 21.0;
    this.controls.target.copy(CAMERA_PRESETS.white.target);

    // Camera preset tween state
    this.cameraTween = null;
    this.controls.addEventListener('start', () => {
      this.cameraTween = null;
    });

    // Build sunlit parlor lighting
    this._setupLighting();

    // Build board & indicators
    this.board = buildChessBoard();
    this.scene.add(this.board.boardGroup);

    // Piece registries
    this.piecesGroup = new THREE.Group();
    this.piecesGroup.name = 'CatPiecesGroup';
    this.scene.add(this.piecesGroup);

    this.squareToPiece = new Map();
    this.capturedWhitePieces = [];
    this.capturedBlackPieces = [];
    this.allPieces = [];
    this.pieceCounter = 0;

    // Animator & particles
    this.animator = new CatAnimator(this.scene);

    // Raycasting & pointer interaction state
    this.raycaster = new THREE.Raycaster();
    this.pointer = new THREE.Vector2();
    this.pointerDownPos = { x: 0, y: 0 };
    this.hoveredSquare = null;
    this.hoveredPiece = null;
    this.selectedSquare = null;

    this._bindEvents();
    this.resize();

    this.clock = new THREE.Clock();
    this._rafId = null;
    this._animate = this._animate.bind(this);
    this._rafId = requestAnimationFrame(this._animate);
  }

  _setupLighting() {
    // Soft warm sunlit sky + cozy walnut bounce fill
    const hemi = new THREE.HemisphereLight(0xfff9ee, 0x9b7c5c, 0.85);
    hemi.position.set(0, 16, 0);
    this.scene.add(hemi);

    // Primary afternoon sunlight casting crisp soft shadows across the board
    const sun = new THREE.DirectionalLight(0xfff3de, 1.55);
    sun.position.set(7.5, 14.5, 8.5);
    sun.castShadow = true;
    sun.shadow.mapSize.width = 2048;
    sun.shadow.mapSize.height = 2048;
    sun.shadow.camera.near = 2;
    sun.shadow.camera.far = 34;
    const d = 8.6;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.025;
    this.scene.add(sun);

    // Cool subtle parlor window rim light to sculpt the dark obsidian cats
    const rim = new THREE.DirectionalLight(0xd9e8ff, 0.62);
    rim.position.set(-9.5, 8.2, -9.0);
    this.scene.add(rim);

    // Warm low fill to highlight feline faces & eyes
    const warmFill = new THREE.PointLight(0xffdfba, 0.45, 26);
    warmFill.position.set(-5.5, 4.5, 7.2);
    this.scene.add(warmFill);
  }

  _bindEvents() {
    window.addEventListener('resize', () => this.resize());

    this.canvas.addEventListener('pointerdown', (e) => {
      this.pointerDownPos.x = e.clientX;
      this.pointerDownPos.y = e.clientY;
    });

    this.canvas.addEventListener('pointermove', (e) => {
      this._handlePointerMove(e);
    });

    this.canvas.addEventListener('pointerleave', () => {
      this._clearHover();
    });

    this.canvas.addEventListener('pointerup', (e) => {
      // Distinguish click from OrbitControls drag
      const moved = Math.hypot(
        e.clientX - this.pointerDownPos.x,
        e.clientY - this.pointerDownPos.y
      );
      if (moved < 6) {
        this._handleClick(e);
      }
    });
  }

  resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const width = parent.clientWidth || window.innerWidth;
    const height = parent.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height, false);
  }

  /**
   * Smoothly transitions the camera to a named preset ('white', 'black', 'side', 'top').
   */
  setCameraPreset(presetName) {
    const preset = CAMERA_PRESETS[presetName];
    if (!preset) return;
    this.cameraTween = {
      startPos: this.camera.position.clone(),
      endPos: preset.pos.clone(),
      startTarget: this.controls.target.clone(),
      endTarget: preset.target.clone(),
      elapsed: 0,
      duration: 0.72
    };
  }

  /**
   * Rebuilds every 3D cat piece directly from a chess.js board matrix.
   */
  syncBoardState(boardMatrix, capturedLists = { w: [], b: [] }) {
    // Clear existing pieces
    for (const p of this.allPieces) {
      this.piecesGroup.remove(p);
    }
    this.allPieces = [];
    this.squareToPiece.clear();
    this.capturedWhitePieces = [];
    this.capturedBlackPieces = [];
    this.selectedSquare = null;
    this.hoveredPiece = null;
    this.board.setSelectedSquare(null);
    this.board.setLegalMoves([]);
    this.board.setCheckSquare(null);

    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const cell = boardMatrix[r][f];
        if (!cell) continue;
        const square = `${files[f]}${8 - r}`;
        const piece = this._spawnPiece(cell.type, cell.color, square);
        const pos = squareToWorld(square, BOARD_TOP_Y);
        piece.position.copy(pos);
        this.squareToPiece.set(square, piece);
      }
    }

    // Re-populate captured sidelines neatly if syncing mid-game (e.g. after undo)
    for (const type of capturedLists.w || []) {
      const piece = this._spawnPiece(type, 'w', null);
      const pos = this._getSidelinePosition('w', this.capturedWhitePieces.length);
      piece.position.copy(pos);
      piece.userData.catRig.isCaptured = true;
      piece.userData.catRig.bodyGroup.scale.setScalar(0.72);
      piece.userData.catRig.visualGroup.rotation.y = piece.userData.catRig.baseYaw - 0.35;
      this.capturedWhitePieces.push(piece);
    }

    for (const type of capturedLists.b || []) {
      const piece = this._spawnPiece(type, 'b', null);
      const pos = this._getSidelinePosition('b', this.capturedBlackPieces.length);
      piece.position.copy(pos);
      piece.userData.catRig.isCaptured = true;
      piece.userData.catRig.bodyGroup.scale.setScalar(0.72);
      piece.userData.catRig.visualGroup.rotation.y = piece.userData.catRig.baseYaw + 0.35;
      this.capturedBlackPieces.push(piece);
    }
  }

  _spawnPiece(type, color, square) {
    this.pieceCounter += 1;
    const piece = createCatPiece(type, color, String(this.pieceCounter));
    this._setPieceSquareMeta(piece, square);
    this.piecesGroup.add(piece);
    this.allPieces.push(piece);
    return piece;
  }

  _setPieceSquareMeta(piece, square) {
    piece.userData.square = square;
    piece.traverse((obj) => {
      if (obj.isMesh && obj.userData?.type === 'piece') {
        obj.userData.square = square;
      }
    });
  }

  /**
   * Computes a neat resting perch on the parlor table beside the wooden frame
   * for captured cats to watch the rest of the match.
   */
  _getSidelinePosition(capturedColor, index) {
    const col = Math.floor(index / 8);
    const row = index % 8;
    const xBase = capturedColor === 'w' ? -6.15 : 6.15;
    const xOffset = capturedColor === 'w' ? -col * 0.92 : col * 0.92;
    const zPos = (row - 3.5) * 0.96;
    return new THREE.Vector3(xBase + xOffset, -0.14, zPos);
  }

  /**
   * Executes a chess.js move object with full 3D cat animations:
   * standard walk-hops, knight leaps, pounce captures, castling parades,
   * and golden pawn promotions.
   */
  async animateMove(move, callbacks = {}) {
    const movingPiece = this.squareToPiece.get(move.from);
    if (!movingPiece) return;

    // Clear selection visual immediately while cat moves
    this.setSelectedSquare(null, []);

    const targetPos = squareToWorld(move.to, BOARD_TOP_Y);
    const isKnight = move.piece === 'n';
    const isEnPassant = move.flags.includes('e');
    const isKingsideCastle = move.flags.includes('k');
    const isQueensideCastle = move.flags.includes('q');
    const isCapture = Boolean(move.captured) || isEnPassant;

    // Determine which square holds the captured piece
    let capturedPiece = null;
    if (isCapture) {
      const capSquare = isEnPassant
        ? `${move.to[0]}${move.from[1]}`
        : move.to;
      capturedPiece = this.squareToPiece.get(capSquare) || null;
      if (capturedPiece) {
        this.squareToPiece.delete(capSquare);
        this._setPieceSquareMeta(capturedPiece, null);
      }
    }

    // Update map immediately so lookups remain consistent
    this.squareToPiece.delete(move.from);
    this.squareToPiece.set(move.to, movingPiece);
    this._setPieceSquareMeta(movingPiece, move.to);

    const pendingPromises = [];

    // Move attacker cat
    const movePromise = this.animator.animatePieceMove(movingPiece, targetPos, {
      isKnight,
      isCapture,
      onImpact: () => {
        if (callbacks.onCaptureImpact) callbacks.onCaptureImpact();
        if (capturedPiece) {
          const capColor = capturedPiece.userData.color;
          const trayList = capColor === 'w' ? this.capturedWhitePieces : this.capturedBlackPieces;
          const sidelinePos = this._getSidelinePosition(capColor, trayList.length);
          trayList.push(capturedPiece);
          this.animator.animateCaptureExit(capturedPiece, sidelinePos);
        }
      }
    });
    pendingPromises.push(movePromise);

    // Handle Castling: Rook gracefully springs over the King in tandem!
    if (isKingsideCastle || isQueensideCastle) {
      const rank = move.color === 'w' ? '1' : '8';
      const rookFrom = isKingsideCastle ? `h${rank}` : `a${rank}`;
      const rookTo = isKingsideCastle ? `f${rank}` : `d${rank}`;
      const rookPiece = this.squareToPiece.get(rookFrom);
      if (rookPiece) {
        this.squareToPiece.delete(rookFrom);
        this.squareToPiece.set(rookTo, rookPiece);
        this._setPieceSquareMeta(rookPiece, rookTo);
        const rookTarget = squareToWorld(rookTo, BOARD_TOP_Y);
        pendingPromises.push(
          this.animator.animatePieceMove(rookPiece, rookTarget, {
            isKnight: true,
            duration: 0.62
          })
        );
      }
    }

    await Promise.all(pendingPromises);

    // Handle Pawn Promotion: transform kitten into crowned royal cat with golden sparkles!
    if (move.promotion) {
      const idx = this.allPieces.indexOf(movingPiece);
      if (idx >= 0) this.allPieces.splice(idx, 1);
      this.piecesGroup.remove(movingPiece);

      const promotedPiece = this._spawnPiece(move.promotion, move.color, move.to);
      promotedPiece.position.copy(targetPos);
      this.squareToPiece.set(move.to, promotedPiece);
      if (callbacks.onPromotion) callbacks.onPromotion();
      await this.animator.animatePromotion(promotedPiece);
    }

    this.board.setLastMove(move.from, move.to);
  }

  /**
   * Highlights the selected square, sets the cat's excited pose, and displays legal move markers.
   */
  setSelectedSquare(square, legalMoves = []) {
    if (this.selectedSquare) {
      const prev = this.squareToPiece.get(this.selectedSquare);
      if (prev?.userData?.catRig) {
        prev.userData.catRig.isSelected = false;
        prev.userData.catRig.lookTargetYaw = 0;
      }
    }

    this.selectedSquare = square;
    this.board.setSelectedSquare(square);
    this.board.setLegalMoves(legalMoves);

    if (square) {
      const piece = this.squareToPiece.get(square);
      if (piece?.userData?.catRig) {
        piece.userData.catRig.isSelected = true;
      }
    }
  }

  setLastMove(from, to) {
    this.board.setLastMove(from, to);
  }

  setCheckState(kingSquare) {
    for (const piece of this.allPieces) {
      if (piece.userData?.catRig) {
        piece.userData.catRig.isInCheck = false;
      }
    }
    this.board.setCheckSquare(kingSquare);
    if (kingSquare) {
      const king = this.squareToPiece.get(kingSquare);
      if (king?.userData?.catRig) {
        king.userData.catRig.isInCheck = true;
      }
    }
  }

  setVictoryCelebration(winningColor) {
    for (const piece of this.allPieces) {
      const rig = piece.userData?.catRig;
      if (!rig) continue;
      rig.isCelebrating = Boolean(
        winningColor && !rig.isCaptured && piece.userData.color === winningColor
      );
    }
    if (winningColor) {
      this.animator.spawnVictoryShower();
    }
  }

  _pickSquareFromPointer(event) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    this.raycaster.setFromCamera(this.pointer, this.camera);

    // Check active board pieces first so clicking tall cats feels effortless
    const activePieces = Array.from(this.squareToPiece.values());
    const pieceHits = this.raycaster.intersectObjects(activePieces, true);
    if (pieceHits.length > 0) {
      const sq = pieceHits[0].object.userData?.square;
      if (sq) return sq;
    }

    // Fall back to board tiles
    const squareHits = this.raycaster.intersectObjects(this.board.squareList, false);
    if (squareHits.length > 0) {
      return squareHits[0].object.userData?.square || null;
    }

    return null;
  }

  _handlePointerMove(event) {
    const square = this._pickSquareFromPointer(event);
    this.hoveredSquare = square;
    this.board.setHoverSquare(square);

    const piece = square ? this.squareToPiece.get(square) || null : null;

    if (this.hoveredPiece && this.hoveredPiece !== piece) {
      if (this.hoveredPiece.userData?.catRig) {
        this.hoveredPiece.userData.catRig.isHovered = false;
      }
    }
    this.hoveredPiece = piece;
    if (piece?.userData?.catRig) {
      piece.userData.catRig.isHovered = true;
    }

    // Make the selected cat curiously glance toward the hovered target square!
    if (this.selectedSquare && square && square !== this.selectedSquare) {
      const selectedPiece = this.squareToPiece.get(this.selectedSquare);
      if (selectedPiece?.userData?.catRig) {
        const fromPos = squareToWorld(this.selectedSquare);
        const toPos = squareToWorld(square);
        const worldAngle = Math.atan2(toPos.x - fromPos.x, toPos.z - fromPos.z);
        const rig = selectedPiece.userData.catRig;
        let rel = ((worldAngle - rig.baseYaw + Math.PI) % (Math.PI * 2)) - Math.PI;
        if (rel < -Math.PI) rel += Math.PI * 2;
        rig.lookTargetYaw = THREE.MathUtils.clamp(rel, -0.78, 0.78);
      }
    }

    this.canvas.classList.toggle('is-pointer', Boolean(square));

    if (this.callbacks.onHover) {
      if (piece) {
        const sideLabel = piece.userData.color === 'w' ? 'White' : 'Black';
        const title = PIECE_TITLES[piece.userData.pieceType] || 'Cat';
        this.callbacks.onHover({
          visible: true,
          x: event.clientX,
          y: event.clientY,
          name: `${sideLabel} ${title}`,
          square
        });
      } else {
        this.callbacks.onHover({ visible: false });
      }
    }
  }

  _clearHover() {
    this.hoveredSquare = null;
    this.board.setHoverSquare(null);
    if (this.hoveredPiece?.userData?.catRig) {
      this.hoveredPiece.userData.catRig.isHovered = false;
    }
    this.hoveredPiece = null;
    this.canvas.classList.remove('is-pointer');
    if (this.callbacks.onHover) {
      this.callbacks.onHover({ visible: false });
    }
  }

  _handleClick(event) {
    const square = this._pickSquareFromPointer(event);
    if (square && this.callbacks.onSquareClick) {
      this.callbacks.onSquareClick(square);
    }
  }

  _animate() {
    this._rafId = requestAnimationFrame(this._animate);
    const delta = this.clock.getDelta();
    const elapsed = this.clock.getElapsedTime();

    // Smooth camera preset interpolation
    if (this.cameraTween) {
      this.cameraTween.elapsed += Math.min(delta, 0.05);
      const t = Math.min(1, this.cameraTween.elapsed / this.cameraTween.duration);
      const ease = 1 - Math.pow(1 - t, 3);
      this.camera.position.lerpVectors(this.cameraTween.startPos, this.cameraTween.endPos, ease);
      this.controls.target.lerpVectors(
        this.cameraTween.startTarget,
        this.cameraTween.endTarget,
        ease
      );
      if (t >= 1) {
        this.cameraTween = null;
      }
    }

    this.controls.update();
    this.board.updateIndicators(elapsed);
    this.animator.update(delta, elapsed, this.allPieces);
    this.renderer.render(this.scene, this.camera);
  }
}
