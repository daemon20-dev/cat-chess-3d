/**
 * Cat Chess AI Opponent using Negamax + Alpha-Beta Pruning + Piece-Square Tables.
 * Supports three personalities:
 *  - easy   (Sleepy Kitten): playful, occasional suboptimal paws
 *  - medium (Clever Tabby): solid 2-ply tactical play
 *  - hard   (Grandmaster Sphynx): sharp 3-ply alpha-beta search with move ordering
 */

const PIECE_VALUES = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 20000
};

// Piece-square tables from White's perspective (rank 8 at index 0 -> rank 1 at index 7)
const PST = {
  p: [
    0, 0, 0, 0, 0, 0, 0, 0,
    50, 50, 50, 50, 50, 50, 50, 50,
    10, 10, 20, 30, 30, 20, 10, 10,
    5, 5, 10, 27, 27, 10, 5, 5,
    0, 0, 0, 24, 24, 0, 0, 0,
    5, -5, -10, 0, 0, -10, -5, 5,
    5, 10, 10, -20, -20, 10, 10, 5,
    0, 0, 0, 0, 0, 0, 0, 0
  ],
  n: [
    -50, -40, -30, -30, -30, -30, -40, -50,
    -40, -20, 0, 0, 0, 0, -20, -40,
    -30, 0, 12, 16, 16, 12, 0, -30,
    -30, 5, 16, 22, 22, 16, 5, -30,
    -30, 0, 16, 22, 22, 16, 0, -30,
    -30, 5, 12, 16, 16, 12, 5, -30,
    -40, -20, 0, 5, 5, 0, -20, -40,
    -50, -40, -30, -30, -30, -30, -40, -50
  ],
  b: [
    -20, -10, -10, -10, -10, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 6, 12, 12, 6, 0, -10,
    -10, 6, 6, 12, 12, 6, 6, -10,
    -10, 0, 12, 12, 12, 12, 0, -10,
    -10, 10, 10, 10, 10, 10, 10, -10,
    -10, 6, 0, 0, 0, 0, 6, -10,
    -20, -10, -10, -10, -10, -10, -10, -20
  ],
  r: [
    0, 0, 0, 0, 0, 0, 0, 0,
    5, 10, 10, 10, 10, 10, 10, 5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    -5, 0, 0, 0, 0, 0, 0, -5,
    0, 0, 0, 6, 6, 0, 0, 0
  ],
  q: [
    -20, -10, -10, -5, -5, -10, -10, -20,
    -10, 0, 0, 0, 0, 0, 0, -10,
    -10, 0, 5, 5, 5, 5, 0, -10,
    -5, 0, 5, 5, 5, 5, 0, -5,
    0, 0, 5, 5, 5, 5, 0, -5,
    -10, 5, 5, 5, 5, 5, 0, -10,
    -10, 0, 5, 0, 0, 0, 0, -10,
    -20, -10, -10, -5, -5, -10, -10, -20
  ],
  k: [
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -30, -40, -40, -50, -50, -40, -40, -30,
    -20, -30, -30, -40, -40, -30, -30, -20,
    -10, -20, -20, -20, -20, -20, -20, -10,
    20, 20, 0, 0, 0, 0, 20, 20,
    20, 30, 10, 0, 0, 10, 30, 20
  ]
};

function evaluateBoard(chess) {
  if (chess.isCheckmate()) {
    return chess.turn() === 'w' ? -99999 : 99999;
  }
  if (chess.isDraw()) {
    return 0;
  }

  const board = chess.board();
  let score = 0;

  for (let r = 0; r < 8; r++) {
    for (let f = 0; f < 8; f++) {
      const piece = board[r][f];
      if (!piece) continue;
      const base = PIECE_VALUES[piece.type] || 0;
      const table = PST[piece.type];
      const idx = piece.color === 'w' ? r * 8 + f : (7 - r) * 8 + f;
      const posBonus = table ? table[idx] : 0;
      if (piece.color === 'w') {
        score += base + posBonus;
      } else {
        score -= base + posBonus;
      }
    }
  }
  return score;
}

function scoreMoveOrdering(move) {
  let score = 0;
  if (move.captured) {
    score += 10 * (PIECE_VALUES[move.captured] || 0) - (PIECE_VALUES[move.piece] || 0);
  }
  if (move.promotion) {
    score += PIECE_VALUES[move.promotion] || 800;
  }
  if (move.san.includes('+')) {
    score += 65;
  }
  return score;
}

function alphaBeta(chess, depth, alpha, beta, maximizingWhite) {
  if (depth === 0 || chess.isGameOver()) {
    return evaluateBoard(chess);
  }

  const moves = chess.moves({ verbose: true });
  moves.sort((a, b) => scoreMoveOrdering(b) - scoreMoveOrdering(a));

  if (maximizingWhite) {
    let maxEval = -Infinity;
    for (const move of moves) {
      chess.move(move);
      const evalScore = alphaBeta(chess, depth - 1, alpha, beta, false);
      chess.undo();
      if (evalScore > maxEval) maxEval = evalScore;
      if (evalScore > alpha) alpha = evalScore;
      if (beta <= alpha) break;
    }
    return maxEval;
  } else {
    let minEval = Infinity;
    for (const move of moves) {
      chess.move(move);
      const evalScore = alphaBeta(chess, depth - 1, alpha, beta, true);
      chess.undo();
      if (evalScore < minEval) minEval = evalScore;
      if (evalScore < beta) beta = evalScore;
      if (beta <= alpha) break;
    }
    return minEval;
  }
}

/**
 * Selects the next move for the Cat AI given a Chess instance and difficulty.
 */
export function chooseCatAIMove(chess, difficulty = 'medium') {
  const moves = chess.moves({ verbose: true });
  if (moves.length === 0) return null;

  const isWhite = chess.turn() === 'w';

  if (difficulty === 'easy') {
    // Sleepy Kitten: 42% playful random move, otherwise shallow 1-ply lookahead
    if (Math.random() < 0.42) {
      return moves[Math.floor(Math.random() * moves.length)];
    }
  }

  const depth = difficulty === 'hard' ? 3 : difficulty === 'medium' ? 2 : 1;
  const jitter = difficulty === 'hard' ? 6 : difficulty === 'medium' ? 18 : 45;

  moves.sort((a, b) => scoreMoveOrdering(b) - scoreMoveOrdering(a));

  let bestMove = moves[0];
  let bestScore = isWhite ? -Infinity : Infinity;

  for (const move of moves) {
    chess.move(move);
    const rawScore = alphaBeta(chess, depth - 1, -Infinity, Infinity, !isWhite);
    chess.undo();

    const noisyScore = rawScore + (Math.random() - 0.5) * jitter;

    if (isWhite ? noisyScore > bestScore : noisyScore < bestScore) {
      bestScore = noisyScore;
      bestMove = move;
    }
  }

  return bestMove;
}
