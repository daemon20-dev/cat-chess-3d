import { Chess } from 'chess.js';
import { ChessScene } from './scene/ChessScene.js';
import { chooseCatAIMove } from './game/CatAI.js';
import { SoundFX } from './audio/SoundFX.js';

const GLYPHS = {
  w: { k: '♔', q: '♕', r: '♖', b: '♗', n: '♘', p: '♙' },
  b: { k: '♚', q: '♛', r: '♜', b: '♝', n: '♞', p: '♟' }
};

const MATERIAL_VALUE = { p: 1, n: 3, b: 3, r: 5, q: 9, k: 0 };

class CatChessApp {
  constructor() {
    this.chess = new Chess();
    this.sound = new SoundFX();

    this.gameMode = 'ai'; // 'ai' | 'local'
    this.aiDifficulty = 'medium';
    this.playerColor = 'w';
    this.selectedSquare = null;
    this.legalMovesForSelected = [];
    this.isAnimating = false;
    this.isAiThinking = false;
    this.pendingPromotion = null;
    this.aiTimer = null;

    this._cacheDOM();
    this.scene = new ChessScene(this.dom.canvas, {
      onSquareClick: (sq) => this._handleSquareClick(sq),
      onHover: (info) => this._updateTooltip(info)
    });

    this._bindUI();
    this.startNewGame();
  }

  _cacheDOM() {
    this.dom = {
      canvas: document.getElementById('chess-canvas'),
      turnBanner: document.getElementById('turn-banner'),
      turnSwatch: document.getElementById('turn-swatch'),
      turnLabel: document.getElementById('turn-label'),
      statusSubtext: document.getElementById('status-subtext'),
      btnSound: document.getElementById('btn-sound'),
      btnPanelToggle: document.getElementById('btn-panel-toggle'),
      matchPanel: document.getElementById('match-panel'),
      modeAi: document.getElementById('mode-ai'),
      modeLocal: document.getElementById('mode-local'),
      aiOptions: document.getElementById('ai-options'),
      aiDifficulty: document.getElementById('ai-difficulty'),
      playerColor: document.getElementById('player-color'),
      btnUndo: document.getElementById('btn-undo'),
      btnNewGame: document.getElementById('btn-new-game'),
      camButtons: {
        white: document.getElementById('cam-white'),
        black: document.getElementById('cam-black'),
        side: document.getElementById('cam-side'),
        top: document.getElementById('cam-top')
      },
      capturedByWhite: document.getElementById('captured-by-white'),
      capturedByBlack: document.getElementById('captured-by-black'),
      advWhite: document.getElementById('adv-white'),
      advBlack: document.getElementById('adv-black'),
      moveList: document.getElementById('move-list'),
      moveCount: document.getElementById('move-count'),
      tooltip: document.getElementById('piece-tooltip'),
      tooltipName: document.getElementById('tooltip-name'),
      tooltipSquare: document.getElementById('tooltip-square'),
      promotionModal: document.getElementById('promotion-modal'),
      gameoverModal: document.getElementById('gameover-modal'),
      gameoverKicker: document.getElementById('gameover-kicker'),
      gameoverTitle: document.getElementById('gameover-title'),
      gameoverCopy: document.getElementById('gameover-copy'),
      btnGameoverInspect: document.getElementById('btn-gameover-inspect'),
      btnGameoverRematch: document.getElementById('btn-gameover-rematch')
    };
  }

  _bindUI() {
    // Camera presets
    Object.entries(this.dom.camButtons).forEach(([preset, btn]) => {
      btn.addEventListener('click', () => {
        this._setActiveCameraButton(preset);
        this.scene.setCameraPreset(preset);
      });
    });

    // Sound toggle
    this.dom.btnSound.addEventListener('click', () => {
      const next = !this.sound.enabled;
      this.sound.setEnabled(next);
      this.dom.btnSound.setAttribute('aria-pressed', String(next));
      this.dom.btnSound.querySelector('.btn-text').textContent = next ? 'Sound On' : 'Muted';
      if (next) this.sound.playSelect();
    });

    // Collapsible Match Panel
    this.dom.btnPanelToggle.addEventListener('click', () => {
      const collapsed = this.dom.matchPanel.classList.toggle('is-collapsed');
      this.dom.btnPanelToggle.setAttribute('aria-expanded', String(!collapsed));
      setTimeout(() => this.scene.resize(), 280);
    });

    // Game mode selector
    this.dom.modeAi.addEventListener('click', () => {
      if (this.gameMode === 'ai') return;
      this.gameMode = 'ai';
      this.dom.modeAi.classList.add('is-active');
      this.dom.modeLocal.classList.remove('is-active');
      this.dom.aiOptions.hidden = false;
      this.startNewGame();
    });

    this.dom.modeLocal.addEventListener('click', () => {
      if (this.gameMode === 'local') return;
      this.gameMode = 'local';
      this.dom.modeLocal.classList.add('is-active');
      this.dom.modeAi.classList.remove('is-active');
      this.dom.aiOptions.hidden = true;
      this.startNewGame();
    });

    this.dom.aiDifficulty.addEventListener('change', (e) => {
      this.aiDifficulty = e.target.value;
    });

    this.dom.playerColor.addEventListener('change', (e) => {
      this.playerColor = e.target.value;
      this.startNewGame();
    });

    this.dom.btnUndo.addEventListener('click', () => this._handleUndo());
    this.dom.btnNewGame.addEventListener('click', () => this.startNewGame());

    // Promotion choice buttons
    this.dom.promotionModal.querySelectorAll('.promo-choice').forEach((btn) => {
      btn.addEventListener('click', () => {
        const piece = btn.dataset.piece;
        if (this.pendingPromotion) {
          const { from, to } = this.pendingPromotion;
          this.pendingPromotion = null;
          this.dom.promotionModal.hidden = true;
          this._commitMove({ from, to, promotion: piece });
        }
      });
    });

    // Game Over modal controls
    this.dom.btnGameoverInspect.addEventListener('click', () => {
      this.dom.gameoverModal.hidden = true;
    });

    this.dom.btnGameoverRematch.addEventListener('click', () => {
      this.dom.gameoverModal.hidden = true;
      this.startNewGame();
    });

    // Start collapsed on narrow viewports so the 3D chessboard leads cleanly
    if (window.innerWidth <= 960) {
      this.dom.matchPanel.classList.add('is-collapsed');
      this.dom.btnPanelToggle.setAttribute('aria-expanded', 'false');
    }
  }

  _setActiveCameraButton(preset) {
    Object.entries(this.dom.camButtons).forEach(([key, btn]) => {
      btn.classList.toggle('is-active', key === preset);
    });
  }

  startNewGame() {
    clearTimeout(this.aiTimer);
    this.chess.reset();
    this.selectedSquare = null;
    this.legalMovesForSelected = [];
    this.isAnimating = false;
    this.isAiThinking = false;
    this.pendingPromotion = null;
    this.dom.promotionModal.hidden = true;
    this.dom.gameoverModal.hidden = true;

    this.scene.setVictoryCelebration(null);
    this.scene.syncBoardState(this.chess.board(), { w: [], b: [] });
    this.scene.setLastMove(null, null);

    const camSide = this.gameMode === 'ai' && this.playerColor === 'b' ? 'black' : 'white';
    this._setActiveCameraButton(camSide);
    this.scene.setCameraPreset(camSide);

    this._refreshUI();
    this._maybeTriggerAI();
  }

  _isHumanTurn() {
    if (this.chess.isGameOver()) return false;
    if (this.gameMode === 'local') return true;
    return this.chess.turn() === this.playerColor;
  }

  _handleSquareClick(square) {
    if (this.isAnimating || this.isAiThinking || this.pendingPromotion) return;
    if (!this._isHumanTurn()) return;

    // 1. If clicking a legal destination square for the currently selected cat
    if (this.selectedSquare) {
      const matchingMoves = this.legalMovesForSelected.filter((m) => m.to === square);
      if (matchingMoves.length > 0) {
        const isPromotion = matchingMoves.some((m) => Boolean(m.promotion));
        if (isPromotion) {
          this.pendingPromotion = { from: this.selectedSquare, to: square };
          this.dom.promotionModal.hidden = false;
          return;
        }
        this._commitMove({ from: this.selectedSquare, to: square });
        return;
      }
    }

    // 2. Otherwise select a cat belonging to the active turn color
    const piece = this.chess.get(square);
    if (piece && piece.color === this.chess.turn()) {
      if (this.selectedSquare === square) {
        this._clearSelection();
      } else {
        this.selectedSquare = square;
        this.legalMovesForSelected = this.chess.moves({ square, verbose: true });
        this.scene.setSelectedSquare(square, this.legalMovesForSelected);
        this.sound.playSelect();
      }
    } else {
      this._clearSelection();
    }
  }

  _clearSelection() {
    this.selectedSquare = null;
    this.legalMovesForSelected = [];
    this.scene.setSelectedSquare(null, []);
  }

  async _commitMove(moveInput) {
    const move = this.chess.move(moveInput);
    if (!move) return;

    this.isAnimating = true;
    this.selectedSquare = null;
    this.legalMovesForSelected = [];

    const isCapture = Boolean(move.captured) || move.flags.includes('e');

    await this.scene.animateMove(move, {
      onCaptureImpact: () => this.sound.playCapture(),
      onPromotion: () => this.sound.playVictory()
    });

    if (!isCapture) {
      this.sound.playMove();
    }

    this.isAnimating = false;
    this._syncCheckIndicator();
    this._refreshUI();

    if (this.chess.isGameOver()) {
      this._handleGameOver();
      return;
    }

    if (this.chess.inCheck()) {
      this.sound.playCheck();
    }

    this._maybeTriggerAI();
  }

  _maybeTriggerAI() {
    if (this.gameMode !== 'ai') return;
    if (this.chess.isGameOver()) return;
    if (this.chess.turn() === this.playerColor) return;

    this.isAiThinking = true;
    this._refreshUI();

    this.aiTimer = setTimeout(() => {
      const aiMove = chooseCatAIMove(this.chess, this.aiDifficulty);
      this.isAiThinking = false;
      if (aiMove) {
        this._commitMove({
          from: aiMove.from,
          to: aiMove.to,
          promotion: aiMove.promotion || 'q'
        });
      }
    }, 460);
  }

  _handleUndo() {
    if (this.isAnimating || this.isAiThinking) return;
    const history = this.chess.history();
    if (history.length === 0) return;

    clearTimeout(this.aiTimer);
    this.dom.gameoverModal.hidden = true;
    this.scene.setVictoryCelebration(null);

    // Undo full player+AI turn pair when playing vs AI and it's the player's turn
    const pliesToUndo =
      this.gameMode === 'ai' && this.chess.turn() === this.playerColor && history.length >= 2
        ? 2
        : 1;

    for (let i = 0; i < pliesToUndo; i++) {
      this.chess.undo();
    }

    const captured = this._computeCapturedLists();
    this.scene.syncBoardState(this.chess.board(), captured);

    const remainingHistory = this.chess.history({ verbose: true });
    const last = remainingHistory[remainingHistory.length - 1];
    this.scene.setLastMove(last?.from || null, last?.to || null);
    this._syncCheckIndicator();
    this._refreshUI();
  }

  _findKingSquare(color) {
    const board = this.chess.board();
    const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
    for (let r = 0; r < 8; r++) {
      for (let f = 0; f < 8; f++) {
        const cell = board[r][f];
        if (cell && cell.type === 'k' && cell.color === color) {
          return `${files[f]}${8 - r}`;
        }
      }
    }
    return null;
  }

  _syncCheckIndicator() {
    if (this.chess.inCheck()) {
      const kingSq = this._findKingSquare(this.chess.turn());
      this.scene.setCheckState(kingSq);
    } else {
      this.scene.setCheckState(null);
    }
  }

  _computeCapturedLists() {
    const history = this.chess.history({ verbose: true });
    // w: white pieces captured by black, b: black pieces captured by white
    const capturedWhite = [];
    const capturedBlack = [];

    for (const move of history) {
      if (move.captured) {
        if (move.color === 'w') {
          capturedBlack.push(move.captured);
        } else {
          capturedWhite.push(move.captured);
        }
      }
    }

    const sortByValue = (a, b) => (MATERIAL_VALUE[b] || 0) - (MATERIAL_VALUE[a] || 0);
    capturedWhite.sort(sortByValue);
    capturedBlack.sort(sortByValue);

    return { w: capturedWhite, b: capturedBlack };
  }

  _refreshUI() {
    const turn = this.chess.turn();
    const inCheck = this.chess.inCheck();
    const history = this.chess.history();

    // 1. Turn Banner
    this.dom.turnSwatch.className = `turn-swatch ${turn === 'w' ? 'is-white' : 'is-black'}`;
    this.dom.turnBanner.classList.toggle('is-check', inCheck);
    this.dom.turnBanner.classList.toggle('is-thinking', this.isAiThinking);

    if (this.chess.isCheckmate()) {
      const winner = turn === 'w' ? 'Black' : 'White';
      this.dom.turnLabel.textContent = `${winner} Wins by Checkmate`;
      this.dom.statusSubtext.textContent = 'Royal victory on the parlor board';
    } else if (this.chess.isDraw()) {
      this.dom.turnLabel.textContent = 'Match Drawn';
      this.dom.statusSubtext.textContent = this.chess.isStalemate()
        ? 'Stalemate — peaceful catnap'
        : 'Draw by chess rules';
    } else {
      const sideName = turn === 'w' ? 'White' : 'Black';
      this.dom.turnLabel.textContent = `${sideName} to Move`;
      if (this.isAiThinking) {
        const names = {
          easy: 'Sleepy Kitten',
          medium: 'Clever Tabby',
          hard: 'Grandmaster Sphynx'
        };
        this.dom.statusSubtext.textContent = `${names[this.aiDifficulty]} is pondering...`;
      } else if (inCheck) {
        this.dom.statusSubtext.textContent = `${sideName} King is in Check!`;
      } else if (history.length === 0) {
        this.dom.statusSubtext.textContent = 'Click any cat to inspect legal moves';
      } else {
        this.dom.statusSubtext.textContent = `Last move: ${history[history.length - 1]}`;
      }
    }

    // 2. Undo button state
    this.dom.btnUndo.disabled = history.length === 0 || this.isAnimating || this.isAiThinking;

    // 3. Captured Cats Trays & Material Advantage
    const captured = this._computeCapturedLists();
    this._renderCapturedTray(this.dom.capturedByWhite, captured.b, 'b');
    this._renderCapturedTray(this.dom.capturedByBlack, captured.w, 'w');

    const whiteScore = captured.b.reduce((acc, t) => acc + (MATERIAL_VALUE[t] || 0), 0);
    const blackScore = captured.w.reduce((acc, t) => acc + (MATERIAL_VALUE[t] || 0), 0);
    const diff = whiteScore - blackScore;
    this.dom.advWhite.textContent = diff > 0 ? `+${diff}` : '';
    this.dom.advBlack.textContent = diff < 0 ? `+${Math.abs(diff)}` : '';

    // 4. Move History Ledger
    this.dom.moveCount.textContent = `${history.length} ${history.length === 1 ? 'ply' : 'plies'}`;
    if (history.length === 0) {
      this.dom.moveList.innerHTML = '<li class="move-list-empty">Waiting for the opening paw...</li>';
    } else {
      const rows = [];
      for (let i = 0; i < history.length; i += 2) {
        const moveNum = Math.floor(i / 2) + 1;
        const wSan = history[i] || '';
        const bSan = history[i + 1] || '';
        rows.push(
          `<li class="move-row"><span class="move-num">${moveNum}.</span><span class="move-san">${wSan}</span><span class="move-san">${bSan}</span></li>`
        );
      }
      this.dom.moveList.innerHTML = rows.join('');
      this.dom.moveList.scrollTop = this.dom.moveList.scrollHeight;
    }
  }

  _renderCapturedTray(container, list, capturedColor) {
    if (list.length === 0) {
      container.innerHTML = '<span class="tray-empty">None yet</span>';
      return;
    }
    const chipClass = capturedColor === 'b' ? 'captured-chip is-black-piece' : 'captured-chip';
    container.innerHTML = list
      .map((type) => `<span class="${chipClass}" title="${type.toUpperCase()}">${GLYPHS[capturedColor][type]}</span>`)
      .join('');
  }

  _handleGameOver() {
    this.sound.playVictory();
    if (this.chess.isCheckmate()) {
      const winnerColor = this.chess.turn() === 'w' ? 'b' : 'w';
      const winnerTitle = winnerColor === 'w' ? 'Siamese Ivory Triumphs' : 'Tuxedo Obsidian Triumphs';
      this.scene.setVictoryCelebration(winnerColor);
      this.dom.gameoverKicker.textContent = 'Checkmate';
      this.dom.gameoverTitle.textContent = winnerTitle;
      this.dom.gameoverCopy.textContent =
        'The victorious feline court celebrates with purrs, spins, and royal leaps!';
    } else {
      this.dom.gameoverKicker.textContent = this.chess.isStalemate() ? 'Stalemate' : 'Draw';
      this.dom.gameoverTitle.textContent = 'A Peaceful Truce';
      this.dom.gameoverCopy.textContent =
        'Both feline courts curl up for a well-earned afternoon nap.';
    }

    setTimeout(() => {
      this.dom.gameoverModal.hidden = false;
    }, 650);
  }

  _updateTooltip(info) {
    if (!info || !info.visible) {
      this.dom.tooltip.hidden = true;
      return;
    }
    const stageRect = this.dom.canvas.getBoundingClientRect();
    this.dom.tooltipName.textContent = info.name;
    this.dom.tooltipSquare.textContent = info.square;
    this.dom.tooltip.style.left = `${info.x - stageRect.left}px`;
    this.dom.tooltip.style.top = `${info.y - stageRect.top}px`;
    this.dom.tooltip.hidden = false;
  }
}

window.addEventListener('DOMContentLoaded', () => {
  window.__catChess = new CatChessApp();
});
