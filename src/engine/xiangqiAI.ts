import {
  applyMoveMut,
  cloneBoard,
  COLS,
  generateLegalMoves,
  generatePseudoMovesForPiece,
  isSideInCheck,
  oppositeSide,
  ROWS,
  undoMoveMut,
} from './xiangqiRules';
import type { AIDifficulty, Board, Move, PieceType, Side } from './xiangqiTypes';

const PIECE_VALUES: Record<PieceType, number> = {
  K: 10000,
  R: 900,
  C: 450,
  H: 400,
  E: 200,
  A: 200,
  P: 100,
};

// Positional tables from Red's perspective (row 0 = top/enemy, row 9 = bottom/home)
// Black mirrors vertically (row -> 9 - row)
const PST_SOLDIER: number[][] = [
  [9, 9, 9, 11, 13, 11, 9, 9, 9],
  [19, 24, 34, 42, 44, 42, 34, 24, 19],
  [19, 24, 32, 37, 37, 37, 32, 24, 19],
  [19, 23, 27, 29, 30, 29, 27, 23, 19],
  [14, 18, 20, 27, 29, 27, 20, 18, 14],
  [7, 0, 13, 0, 16, 0, 13, 0, 7],
  [7, 0, 7, 0, 15, 0, 7, 0, 7],
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
  [0, 0, 0, 0, 0, 0, 0, 0, 0],
];

const PST_HORSE: number[][] = [
  [4, 8, 16, 12, 4, 12, 16, 8, 4],
  [4, 10, 28, 16, 8, 16, 28, 10, 4],
  [12, 14, 16, 20, 18, 20, 16, 14, 12],
  [8, 24, 18, 24, 20, 24, 18, 24, 8],
  [12, 16, 14, 26, 24, 26, 14, 16, 12],
  [8, 16, 18, 14, 18, 14, 18, 16, 8],
  [4, 12, 16, 14, 12, 14, 16, 12, 4],
  [4, 6, 14, 12, 16, 12, 14, 6, 4],
  [2, 6, 8, 6, 4, 6, 8, 6, 2],
  [0, -4, 0, 0, 0, 0, 0, -4, 0],
];

const PST_CHARIOT: number[][] = [
  [14, 14, 12, 18, 16, 18, 12, 14, 14],
  [16, 20, 18, 24, 26, 24, 18, 20, 16],
  [12, 12, 12, 18, 18, 18, 12, 12, 12],
  [12, 18, 16, 22, 22, 22, 16, 18, 12],
  [12, 14, 12, 18, 18, 18, 12, 14, 12],
  [12, 16, 14, 20, 20, 20, 14, 16, 12],
  [6, 10, 8, 14, 14, 14, 8, 10, 6],
  [4, 8, 6, 14, 12, 14, 6, 8, 4],
  [8, 4, 8, 16, 8, 16, 8, 4, 8],
  [-2, 10, 6, 14, 12, 14, 6, 10, -2],
];

const PST_CANNON: number[][] = [
  [6, 4, 0, -10, -12, -10, 0, 4, 6],
  [2, 2, 0, -4, -14, -4, 0, 2, 2],
  [2, 2, 0, -10, -8, -10, 0, 2, 2],
  [0, 0, -2, 4, 10, 4, -2, 0, 0],
  [0, 0, 0, 2, 8, 2, 0, 0, 0],
  [-2, 0, 4, 2, 6, 2, 4, 0, -2],
  [0, 0, 0, 2, 4, 2, 0, 0, 0],
  [4, 0, 8, 6, 10, 6, 8, 0, 4],
  [0, 2, 4, 6, 6, 6, 4, 2, 0],
  [0, 0, 2, 6, 6, 6, 2, 0, 0],
];

function getPositionalBonus(type: PieceType, r: number, c: number, side: Side): number {
  const rr = side === 'red' ? r : 9 - r;
  switch (type) {
    case 'P':
      return PST_SOLDIER[rr][c];
    case 'H':
      return PST_HORSE[rr][c];
    case 'R':
      return PST_CHARIOT[rr][c];
    case 'C':
      return PST_CANNON[rr][c];
    case 'A':
      return rr === 8 && c === 4 ? 12 : 4;
    case 'E':
      return rr === 7 && (c === 2 || c === 6) ? 10 : 4;
    case 'K':
      return rr === 9 && c === 4 ? 10 : 0;
  }
}

export function evaluateBoard(board: Board, perspective: Side): number {
  let score = 0;
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (!p) continue;
      const val = PIECE_VALUES[p.type] + getPositionalBonus(p.type, r, c, p.side);
      if (p.side === perspective) {
        score += val;
      } else {
        score -= val;
      }
    }
  }
  return score;
}

function scoreMoveForOrdering(board: Board, move: Move): number {
  let score = 0;
  const target = board[move.to.r][move.to.c];
  const mover = board[move.from.r][move.from.c];
  if (target && mover) {
    // MVV-LVA
    score += 10000 + PIECE_VALUES[target.type] * 10 - PIECE_VALUES[mover.type];
  } else if (mover) {
    score += getPositionalBonus(mover.type, move.to.r, move.to.c, mover.side);
  }
  return score;
}

function orderMoves(board: Board, moves: Move[]): Move[] {
  return moves.sort((a, b) => scoreMoveForOrdering(board, b) - scoreMoveForOrdering(board, a));
}

function generateCaptureMoves(board: Board, side: Side): Move[] {
  const captures: Move[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (!p || p.side !== side) continue;
      const pseudo = generatePseudoMovesForPiece(board, r, c);
      for (const m of pseudo) {
        if (!m.captured) continue;
        const cap = applyMoveMut(board, m);
        const inCheck = isSideInCheck(board, side);
        undoMoveMut(board, m, cap);
        if (!inCheck) {
          captures.push(m);
        }
      }
    }
  }
  return orderMoves(board, captures);
}

interface SearchContext {
  deadline: number;
  nodes: number;
  aborted: boolean;
}

function quiescence(
  board: Board,
  side: Side,
  alpha: number,
  beta: number,
  qDepth: number,
  ctx: SearchContext
): number {
  ctx.nodes++;
  if ((ctx.nodes & 1023) === 0 && Date.now() > ctx.deadline) {
    ctx.aborted = true;
    return alpha;
  }

  const standPat = evaluateBoard(board, side);
  if (qDepth <= 0) return standPat;
  if (standPat >= beta) return beta;
  let a = Math.max(alpha, standPat);

  const captures = generateCaptureMoves(board, side);
  for (const move of captures) {
    const cap = applyMoveMut(board, move);
    const score = -quiescence(board, oppositeSide(side), -beta, -a, qDepth - 1, ctx);
    undoMoveMut(board, move, cap);
    if (ctx.aborted) return a;
    if (score >= beta) return beta;
    if (score > a) a = score;
  }
  return a;
}

function alphaBeta(
  board: Board,
  side: Side,
  depth: number,
  alpha: number,
  beta: number,
  ply: number,
  ctx: SearchContext
): number {
  ctx.nodes++;
  if ((ctx.nodes & 1023) === 0 && Date.now() > ctx.deadline) {
    ctx.aborted = true;
    return alpha;
  }

  if (depth <= 0) {
    return quiescence(board, side, alpha, beta, 3, ctx);
  }

  const legalMoves = orderMoves(board, generateLegalMoves(board, side));
  if (legalMoves.length === 0) {
    // Checkmate or stalemate is a loss in Xiangqi
    return -50000 + ply;
  }

  let a = alpha;
  for (const move of legalMoves) {
    const cap = applyMoveMut(board, move);
    const score = -alphaBeta(board, oppositeSide(side), depth - 1, -beta, -a, ply + 1, ctx);
    undoMoveMut(board, move, cap);
    if (ctx.aborted) return a;
    if (score >= beta) return beta;
    if (score > a) a = score;
  }
  return a;
}

export function chooseAIMove(
  sourceBoard: Board,
  aiSide: Side,
  difficulty: AIDifficulty
): Move | null {
  const board = cloneBoard(sourceBoard);
  const legalMoves = orderMoves(board, generateLegalMoves(board, aiSide));
  if (legalMoves.length === 0) return null;
  if (legalMoves.length === 1) return legalMoves[0];

  // Difficulty settings tuned for low-power E-Ink tablets
  const maxDepth = difficulty === 1 ? 1 : difficulty === 2 ? 2 : difficulty === 3 ? 3 : 4;
  const timeBudgetMs = difficulty === 1 ? 150 : difficulty === 2 ? 300 : difficulty === 3 ? 650 : 1200;

  const ctx: SearchContext = {
    deadline: Date.now() + timeBudgetMs,
    nodes: 0,
    aborted: false,
  };

  let bestMove = legalMoves[0];
  let scoredMoves: { move: Move; score: number }[] = [];

  for (let depth = 1; depth <= maxDepth; depth++) {
    const currentScores: { move: Move; score: number }[] = [];
    let alpha = -100000;
    const beta = 100000;
    let iterationCompleted = true;

    // Put previous best move first for better pruning
    const ordered =
      depth === 1
        ? legalMoves
        : [bestMove, ...legalMoves.filter((m) => m !== bestMove)];

    for (const move of ordered) {
      const cap = applyMoveMut(board, move);
      const score = -alphaBeta(board, oppositeSide(aiSide), depth - 1, -beta, -alpha, 1, ctx);
      undoMoveMut(board, move, cap);

      if (ctx.aborted) {
        iterationCompleted = false;
        break;
      }

      currentScores.push({ move, score });
      if (score > alpha) {
        alpha = score;
      }
    }

    if (iterationCompleted && currentScores.length > 0) {
      currentScores.sort((a, b) => b.score - a.score);
      scoredMoves = currentScores;
      bestMove = currentScores[0].move;
      if (currentScores[0].score > 40000) {
        // Found forced mate
        break;
      }
    } else {
      break;
    }
  }

  // Novice (1) and Casual (2) introduce human-like imperfection among reasonable moves
  if (difficulty === 1 && scoredMoves.length > 1) {
    const topPool = scoredMoves.slice(0, Math.min(4, scoredMoves.length));
    const pick = topPool[Math.floor(Math.random() * topPool.length)];
    return pick.move;
  }
  if (difficulty === 2 && scoredMoves.length > 1 && Math.random() < 0.25) {
    const nearBest = scoredMoves.filter((m) => scoredMoves[0].score - m.score <= 60);
    if (nearBest.length > 1) {
      return nearBest[Math.floor(Math.random() * Math.min(3, nearBest.length))].move;
    }
  }

  return bestMove;
}
