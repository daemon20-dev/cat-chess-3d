import * as THREE from 'three';

export const SQUARE_SIZE = 1.15;
export const BOARD_TOP_Y = 0.22;

const FILES = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];

/**
 * Converts a chess square like "e4" to 3D world coordinates centered on the board.
 * File a..h -> -X..+X, Rank 1..8 -> +Z..-Z (White sits at +Z, Black sits at -Z).
 */
export function squareToWorld(square, y = BOARD_TOP_Y) {
  const fileIdx = square.charCodeAt(0) - 97;
  const rankIdx = parseInt(square[1], 10) - 1;
  const x = (fileIdx - 3.5) * SQUARE_SIZE;
  const z = (3.5 - rankIdx) * SQUARE_SIZE;
  return new THREE.Vector3(x, y, z);
}

/**
 * Converts file (0..7) and rank (0..7) indices to algebraic square notation.
 */
export function indicesToSquare(fileIdx, rankIdx) {
  return `${FILES[fileIdx]}${rankIdx + 1}`;
}

/**
 * Generates a subtle procedural wood-grain CanvasTexture.
 */
function createWoodTexture(baseHex, grainHex, highlightHex, seed = 1) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  // Subtle horizontal wood fibers
  let rng = seed * 9301 + 49297;
  const nextRand = () => {
    rng = (rng * 16807) % 2147483647;
    return (rng - 1) / 2147483646;
  };

  for (let i = 0; i < 68; i++) {
    const y = nextRand() * size;
    const thickness = 0.7 + nextRand() * 2.4;
    ctx.strokeStyle = i % 3 === 0 ? highlightHex : grainHex;
    ctx.globalAlpha = 0.08 + nextRand() * 0.14;
    ctx.lineWidth = thickness;
    ctx.beginPath();
    ctx.moveTo(0, y);
    const wave = (nextRand() - 0.5) * 10;
    ctx.bezierCurveTo(
      size * 0.33,
      y + wave,
      size * 0.66,
      y - wave * 0.7,
      size,
      y + (nextRand() - 0.5) * 4
    );
    ctx.stroke();
  }

  // Fine organic pores
  ctx.globalAlpha = 0.05;
  ctx.fillStyle = grainHex;
  for (let i = 0; i < 240; i++) {
    const x = nextRand() * size;
    const y = nextRand() * size;
    ctx.fillRect(x, y, 4 + nextRand() * 14, 1);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  return texture;
}

/**
 * Generates a crisp engraved coordinate plaque texture for board borders.
 */
function createLabelTexture(char) {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, size, size);
  ctx.fillStyle = '#e7cfa5';
  ctx.font = '600 66px "Plus Jakarta Sans", Georgia, sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(char, size / 2, size / 2 + 2);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/**
 * Creates a soft cozy yarn ball prop resting on the parlor table beside the board.
 */
function createYarnBall(colorHex, radius = 0.42) {
  const group = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    roughness: 0.92,
    metalness: 0.0
  });

  const core = new THREE.Mesh(new THREE.SphereGeometry(radius, 24, 20), baseMat);
  core.castShadow = true;
  core.receiveShadow = true;
  group.add(core);

  // Wrapped yarn strand rings for tactile detail
  const strandMat = new THREE.MeshStandardMaterial({
    color: new THREE.Color(colorHex).offsetHSL(0, 0.04, -0.06),
    roughness: 0.95
  });
  const torusGeo = new THREE.TorusGeometry(radius * 0.98, radius * 0.075, 8, 32);
  for (let i = 0; i < 6; i++) {
    const strand = new THREE.Mesh(torusGeo, strandMat);
    strand.rotation.set(i * 0.55, i * 0.9, i * 0.35);
    strand.castShadow = true;
    group.add(strand);
  }

  // Trailing yarn tail on the table
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(radius * 0.7, -radius * 0.75, 0.1),
    new THREE.Vector3(radius * 1.35, -radius * 0.94, 0.45),
    new THREE.Vector3(radius * 1.9, -radius * 0.95, 0.15),
    new THREE.Vector3(radius * 2.35, -radius * 0.95, 0.55)
  ]);
  const tail = new THREE.Mesh(
    new THREE.TubeGeometry(curve, 18, radius * 0.055, 7, false),
    strandMat
  );
  tail.castShadow = true;
  group.add(tail);

  return group;
}

/**
 * Builds the entire 3D parlor table, handcrafted wooden chessboard, coordinates,
 * and interactive highlight indicators.
 */
export function buildChessBoard() {
  const boardGroup = new THREE.Group();
  boardGroup.name = 'ChessBoardGroup';

  const lightTex = createWoodTexture('#efe0c6', '#c9ae85', '#fbf3e4', 11);
  const darkTex = createWoodTexture('#8a5c3b', '#5d3a22', '#a8744e', 29);
  const frameTex = createWoodTexture('#4a2f1e', '#2c190e', '#69442c', 47);
  const tableTex = createWoodTexture('#cbb495', '#a98e6d', '#dfd0b8', 73);
  tableTex.repeat.set(4, 4);

  const lightMat = new THREE.MeshStandardMaterial({
    map: lightTex,
    roughness: 0.42,
    metalness: 0.04
  });
  const darkMat = new THREE.MeshStandardMaterial({
    map: darkTex,
    roughness: 0.48,
    metalness: 0.04
  });
  const frameMat = new THREE.MeshStandardMaterial({
    map: frameTex,
    roughness: 0.36,
    metalness: 0.08
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a44f,
    roughness: 0.28,
    metalness: 0.78
  });

  // 1. Parlor Table Surface beneath the board
  const tableGeo = new THREE.CylinderGeometry(11.8, 12.1, 0.42, 64);
  const tableMat = new THREE.MeshStandardMaterial({
    map: tableTex,
    roughness: 0.65,
    metalness: 0.02
  });
  const table = new THREE.Mesh(tableGeo, tableMat);
  table.position.y = -0.36;
  table.receiveShadow = true;
  boardGroup.add(table);

  // Subtle brass table rim
  const tableRim = new THREE.Mesh(new THREE.TorusGeometry(11.85, 0.06, 10, 72), brassMat);
  tableRim.rotation.x = Math.PI / 2;
  tableRim.position.y = -0.17;
  boardGroup.add(tableRim);

  // Soft forest-felt mat beneath the board frame
  const boardSpan = SQUARE_SIZE * 8;
  const frameOuter = boardSpan + 1.15;
  const feltMat = new THREE.MeshStandardMaterial({
    color: 0x3f5b48,
    roughness: 0.96,
    metalness: 0
  });
  const feltPad = new THREE.Mesh(
    new THREE.BoxGeometry(frameOuter + 0.34, 0.04, frameOuter + 0.34),
    feltMat
  );
  feltPad.position.y = -0.13;
  feltPad.receiveShadow = true;
  boardGroup.add(feltPad);

  // 2. Main Solid Walnut Board Frame
  const frameBase = new THREE.Mesh(
    new THREE.BoxGeometry(frameOuter, 0.32, frameOuter),
    frameMat
  );
  frameBase.position.y = 0.04;
  frameBase.castShadow = true;
  frameBase.receiveShadow = true;
  boardGroup.add(frameBase);

  // Thin brass inlay border hugging the 8x8 playing field
  const inlayGeo = new THREE.BoxGeometry(boardSpan + 0.14, 0.04, boardSpan + 0.14);
  const inlay = new THREE.Mesh(inlayGeo, brassMat);
  inlay.position.y = 0.195;
  boardGroup.add(inlay);

  // Decorative brass corner medallions on the wooden frame
  const cornerOffset = frameOuter * 0.5 - 0.28;
  const cornerGeo = new THREE.CylinderGeometry(0.11, 0.12, 0.04, 16);
  [
    [-cornerOffset, -cornerOffset],
    [cornerOffset, -cornerOffset],
    [-cornerOffset, cornerOffset],
    [cornerOffset, cornerOffset]
  ].forEach(([cx, cz]) => {
    const stud = new THREE.Mesh(cornerGeo, brassMat);
    stud.position.set(cx, 0.21, cz);
    stud.receiveShadow = true;
    boardGroup.add(stud);
  });

  // 3. 64 Individual Wooden Squares (for crisp seams & exact raycasting)
  const squareMeshes = new Map();
  const squareList = [];
  const tileGeo = new THREE.BoxGeometry(SQUARE_SIZE - 0.014, 0.05, SQUARE_SIZE - 0.014);

  for (let rank = 0; rank < 8; rank++) {
    for (let file = 0; file < 8; file++) {
      const square = indicesToSquare(file, rank);
      const isLight = (file + rank) % 2 === 1;
      const tile = new THREE.Mesh(tileGeo, isLight ? lightMat : darkMat);
      const pos = squareToWorld(square, BOARD_TOP_Y - 0.025);
      tile.position.copy(pos);
      tile.receiveShadow = true;
      tile.userData = {
        type: 'square',
        square,
        isLight
      };
      boardGroup.add(tile);
      squareMeshes.set(square, tile);
      squareList.push(tile);
    }
  }

  // 4. Coordinate Labels (a-h, 1-8) along the walnut borders
  const labelGeo = new THREE.PlaneGeometry(0.34, 0.34);
  const labelBorderOffset = boardSpan * 0.5 + 0.31;

  for (let i = 0; i < 8; i++) {
    const fileTex = createLabelTexture(FILES[i].toUpperCase());
    const fileMat = new THREE.MeshBasicMaterial({
      map: fileTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false
    });
    const xPos = (i - 3.5) * SQUARE_SIZE;

    const southLabel = new THREE.Mesh(labelGeo, fileMat);
    southLabel.rotation.x = -Math.PI / 2;
    southLabel.position.set(xPos, 0.205, labelBorderOffset);
    boardGroup.add(southLabel);

    const northLabel = new THREE.Mesh(labelGeo, fileMat);
    northLabel.rotation.x = -Math.PI / 2;
    northLabel.rotation.z = Math.PI;
    northLabel.position.set(xPos, 0.205, -labelBorderOffset);
    boardGroup.add(northLabel);

    const rankTex = createLabelTexture(String(i + 1));
    const rankMat = new THREE.MeshBasicMaterial({
      map: rankTex,
      transparent: true,
      opacity: 0.85,
      depthWrite: false
    });
    const zPos = (3.5 - i) * SQUARE_SIZE;

    const westLabel = new THREE.Mesh(labelGeo, rankMat);
    westLabel.rotation.x = -Math.PI / 2;
    westLabel.position.set(-labelBorderOffset, 0.205, zPos);
    boardGroup.add(westLabel);

    const eastLabel = new THREE.Mesh(labelGeo, rankMat);
    eastLabel.rotation.x = -Math.PI / 2;
    eastLabel.rotation.z = Math.PI;
    eastLabel.position.set(labelBorderOffset, 0.205, zPos);
    boardGroup.add(eastLabel);
  }

  // 5. Cozy Parlor Props (two soft yarn balls resting far outside the playing area)
  const terracottaYarn = createYarnBall(0xc86b49, 0.42);
  terracottaYarn.position.set(-7.6, 0.26, 4.9);
  terracottaYarn.rotation.y = 0.5;
  boardGroup.add(terracottaYarn);

  const sageYarn = createYarnBall(0x6d8c76, 0.34);
  sageYarn.position.set(7.8, 0.18, -5.2);
  sageYarn.rotation.y = -2.1;
  boardGroup.add(sageYarn);

  // 6. Highlight & Move Indicator Layer
  const indicatorsGroup = new THREE.Group();
  indicatorsGroup.name = 'IndicatorsGroup';
  boardGroup.add(indicatorsGroup);

  // Selected square luminous golden plate
  const selectedMat = new THREE.MeshBasicMaterial({
    color: 0xe3a845,
    transparent: true,
    opacity: 0.46,
    depthWrite: false
  });
  const selectedPlate = new THREE.Mesh(
    new THREE.PlaneGeometry(SQUARE_SIZE * 0.92, SQUARE_SIZE * 0.92),
    selectedMat
  );
  selectedPlate.rotation.x = -Math.PI / 2;
  selectedPlate.position.y = BOARD_TOP_Y + 0.006;
  selectedPlate.visible = false;
  indicatorsGroup.add(selectedPlate);

  // Last move from & to warm honey plates
  const lastMoveMat = new THREE.MeshBasicMaterial({
    color: 0xdca74c,
    transparent: true,
    opacity: 0.3,
    depthWrite: false
  });
  const lastMoveFrom = new THREE.Mesh(
    new THREE.PlaneGeometry(SQUARE_SIZE * 0.94, SQUARE_SIZE * 0.94),
    lastMoveMat
  );
  lastMoveFrom.rotation.x = -Math.PI / 2;
  lastMoveFrom.position.y = BOARD_TOP_Y + 0.004;
  lastMoveFrom.visible = false;
  indicatorsGroup.add(lastMoveFrom);

  const lastMoveTo = lastMoveFrom.clone();
  indicatorsGroup.add(lastMoveTo);

  // King-in-check pulsing crimson ring
  const checkRingMat = new THREE.MeshBasicMaterial({
    color: 0xd93b2e,
    transparent: true,
    opacity: 0.85,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const checkRing = new THREE.Mesh(
    new THREE.RingGeometry(SQUARE_SIZE * 0.36, SQUARE_SIZE * 0.48, 36),
    checkRingMat
  );
  checkRing.rotation.x = -Math.PI / 2;
  checkRing.position.y = BOARD_TOP_Y + 0.012;
  checkRing.visible = false;
  indicatorsGroup.add(checkRing);

  // Hover square subtle outline
  const hoverRingMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.45,
    side: THREE.DoubleSide,
    depthWrite: false
  });
  const hoverRing = new THREE.Mesh(
    new THREE.RingGeometry(SQUARE_SIZE * 0.41, SQUARE_SIZE * 0.47, 4),
    hoverRingMat
  );
  hoverRing.rotation.x = -Math.PI / 2;
  hoverRing.rotation.z = Math.PI / 4;
  hoverRing.position.y = BOARD_TOP_Y + 0.009;
  hoverRing.visible = false;
  indicatorsGroup.add(hoverRing);

  // Dynamic container for legal move dots and capture rings
  const legalMarkersGroup = new THREE.Group();
  indicatorsGroup.add(legalMarkersGroup);

  const quietDotGeo = new THREE.CylinderGeometry(0.18, 0.18, 0.025, 24);
  const quietDotMat = new THREE.MeshStandardMaterial({
    color: 0x4e7a5a,
    emissive: 0x223d2a,
    emissiveIntensity: 0.35,
    roughness: 0.3,
    transparent: true,
    opacity: 0.88
  });

  const captureRingGeo = new THREE.TorusGeometry(SQUARE_SIZE * 0.41, 0.048, 12, 36);
  const captureRingMat = new THREE.MeshStandardMaterial({
    color: 0xc95234,
    emissive: 0x6b2010,
    emissiveIntensity: 0.4,
    roughness: 0.32,
    transparent: true,
    opacity: 0.92
  });

  function setLegalMoves(moves = []) {
    while (legalMarkersGroup.children.length > 0) {
      legalMarkersGroup.remove(legalMarkersGroup.children[0]);
    }
    for (const move of moves) {
      const pos = squareToWorld(move.to, BOARD_TOP_Y + 0.022);
      const isCapture = Boolean(move.captured) || move.flags?.includes('e');
      if (isCapture) {
        const ring = new THREE.Mesh(captureRingGeo, captureRingMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(pos.x, BOARD_TOP_Y + 0.04, pos.z);
        ring.userData = { markerType: 'capture', targetSquare: move.to };
        legalMarkersGroup.add(ring);
      } else {
        const dot = new THREE.Mesh(quietDotGeo, quietDotMat);
        dot.position.set(pos.x, BOARD_TOP_Y + 0.02, pos.z);
        dot.userData = { markerType: 'quiet', targetSquare: move.to };
        legalMarkersGroup.add(dot);
      }
    }
  }

  function setSelectedSquare(square) {
    if (!square) {
      selectedPlate.visible = false;
      return;
    }
    const pos = squareToWorld(square, BOARD_TOP_Y + 0.008);
    selectedPlate.position.set(pos.x, BOARD_TOP_Y + 0.008, pos.z);
    selectedPlate.visible = true;
  }

  function setLastMove(from, to) {
    if (!from || !to) {
      lastMoveFrom.visible = false;
      lastMoveTo.visible = false;
      return;
    }
    const pFrom = squareToWorld(from, BOARD_TOP_Y + 0.005);
    const pTo = squareToWorld(to, BOARD_TOP_Y + 0.005);
    lastMoveFrom.position.set(pFrom.x, BOARD_TOP_Y + 0.005, pFrom.z);
    lastMoveTo.position.set(pTo.x, BOARD_TOP_Y + 0.005, pTo.z);
    lastMoveFrom.visible = true;
    lastMoveTo.visible = true;
  }

  function setCheckSquare(square) {
    if (!square) {
      checkRing.visible = false;
      return;
    }
    const pos = squareToWorld(square, BOARD_TOP_Y + 0.014);
    checkRing.position.set(pos.x, BOARD_TOP_Y + 0.014, pos.z);
    checkRing.visible = true;
  }

  function setHoverSquare(square) {
    if (!square) {
      hoverRing.visible = false;
      return;
    }
    const pos = squareToWorld(square, BOARD_TOP_Y + 0.01);
    hoverRing.position.set(pos.x, BOARD_TOP_Y + 0.01, pos.z);
    hoverRing.visible = true;
  }

  function updateIndicators(elapsedTime) {
    if (checkRing.visible) {
      const pulse = 1 + Math.sin(elapsedTime * 6.5) * 0.08;
      checkRing.scale.set(pulse, pulse, 1);
      checkRingMat.opacity = 0.62 + Math.sin(elapsedTime * 6.5) * 0.25;
    }
    for (let i = 0; i < legalMarkersGroup.children.length; i++) {
      const marker = legalMarkersGroup.children[i];
      if (marker.userData.markerType === 'capture') {
        const s = 1 + Math.sin(elapsedTime * 4.2 + i) * 0.05;
        marker.scale.set(s, s, 1);
      } else {
        marker.position.y = BOARD_TOP_Y + 0.025 + Math.sin(elapsedTime * 3.5 + i * 0.6) * 0.012;
      }
    }
  }

  return {
    boardGroup,
    squareMeshes,
    squareList,
    setLegalMoves,
    setSelectedSquare,
    setLastMove,
    setCheckSquare,
    setHoverSquare,
    updateIndicators
  };
}
