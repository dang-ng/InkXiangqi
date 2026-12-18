import type { Board, Move, Piece, PieceType, Position, Side } from './xiangqiTypes';

export const ROWS = 10;
export const COLS = 9;

export const PIECE_LABELS: Record<Side, Record<PieceType, { hanzi: string; abbr: string; name: string }>> = {
  red: {
    K: { hanzi: '帥', abbr: 'G', name: 'General' },
    A: { hanzi: '仕', abbr: 'A', name: 'Advisor' },
    E: { hanzi: '相', abbr: 'E', name: 'Elephant' },
    H: { hanzi: '傌', abbr: 'H', name: 'Horse' },
    R: { hanzi: '俥', abbr: 'R', name: 'Chariot' },
    C: { hanzi: '炮', abbr: 'C', name: 'Cannon' },
    P: { hanzi: '兵', abbr: 'S', name: 'Soldier' },
  },
  black: {
    K: { hanzi: '將', abbr: 'G', name: 'General' },
    A: { hanzi: '士', abbr: 'A', name: 'Advisor' },
    E: { hanzi: '象', abbr: 'E', name: 'Elephant' },
    H: { hanzi: '馬', abbr: 'H', name: 'Horse' },
    R: { hanzi: '車', abbr: 'R', name: 'Chariot' },
    C: { hanzi: '包', abbr: 'C', name: 'Cannon' },
    P: { hanzi: '卒', abbr: 'S', name: 'Soldier' },
  },
};

export const PIECE_ORDER: PieceType[] = ['R', 'H', 'C', 'E', 'A', 'P', 'K'];

export function oppositeSide(side: Side): Side {
  return side === 'red' ? 'black' : 'red';
}

export function createInitialBoard(): Board {
  const board: Board = Array.from({ length: ROWS }, () => Array<Piece | null>(COLS).fill(null));
  let idCounter = 1;
  const put = (r: number, c: number, side: Side, type: PieceType) => {
    board[r][c] = { side, type, id: `${side}-${type}-${idCounter++}` };
  };

  // Black (top, rows 0..4)
  const backRow: PieceType[] = ['R', 'H', 'E', 'A', 'K', 'A', 'E', 'H', 'R'];
  backRow.forEach((t, c) => put(0, c, 'black', t));
  put(2, 1, 'black', 'C');
  put(2, 7, 'black', 'C');
  [0, 2, 4, 6, 8].forEach((c) => put(3, c, 'black', 'P'));

  // Red (bottom, rows 5..9)
  backRow.forEach((t, c) => put(9, c, 'red', t));
  put(7, 1, 'red', 'C');
  put(7, 7, 'red', 'C');
  [0, 2, 4, 6, 8].forEach((c) => put(6, c, 'red', 'P'));

  return board;
}

export function cloneBoard(board: Board): Board {
  return board.map((row) => row.slice());
}

export function serializeBoard(board: Board, turn: Side): string {
  let key = turn === 'red' ? 'r:' : 'b:';
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (!p) {
        key += '.';
      } else {
        key += p.side === 'red' ? p.type : p.type.toLowerCase();
      }
    }
  }
  return key;
}

export function inBounds(r: number, c: number): boolean {
  return r >= 0 && r < ROWS && c >= 0 && c < COLS;
}

export function inPalace(r: number, c: number, side: Side): boolean {
  if (c < 3 || c > 5) return false;
  return side === 'black' ? r >= 0 && r <= 2 : r >= 7 && r <= 9;
}

export function findGeneral(board: Board, side: Side): Position | null {
  const rStart = side === 'black' ? 0 : 7;
  const rEnd = side === 'black' ? 2 : 9;
  for (let r = rStart; r <= rEnd; r++) {
    for (let c = 3; c <= 5; c++) {
      const p = board[r][c];
      if (p && p.side === side && p.type === 'K') {
        return { r, c };
      }
    }
  }
  return null;
}

export function generalsFacing(board: Board): boolean {
  const redK = findGeneral(board, 'red');
  const blackK = findGeneral(board, 'black');
  if (!redK || !blackK) return false;
  if (redK.c !== blackK.c) return false;
  const c = redK.c;
  for (let r = blackK.r + 1; r < redK.r; r++) {
    if (board[r][c] !== null) return false;
  }
  return true;
}

export function generatePseudoMovesForPiece(board: Board, r: number, c: number): Move[] {
  const piece = board[r][c];
  if (!piece) return [];
  const moves: Move[] = [];
  const { side, type } = piece;

  const tryAdd = (nr: number, nc: number) => {
    if (!inBounds(nr, nc)) return;
    const target = board[nr][nc];
    if (!target || target.side !== side) {
      moves.push({ from: { r, c }, to: { r: nr, c: nc }, captured: target });
    }
  };

  switch (type) {
    case 'K': {
      const dirs = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (inPalace(nr, nc, side)) tryAdd(nr, nc);
      }
      break;
    }

    case 'A': {
      const dirs = [
        [-1, -1],
        [-1, 1],
        [1, -1],
        [1, 1],
      ];
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (inPalace(nr, nc, side)) tryAdd(nr, nc);
      }
      break;
    }

    case 'E': {
      const dirs = [
        [-2, -2],
        [-2, 2],
        [2, -2],
        [2, 2],
      ];
      for (const [dr, dc] of dirs) {
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        // Cannot cross river
        if (side === 'black' && nr > 4) continue;
        if (side === 'red' && nr < 5) continue;
        // Check elephant eye
        const er = r + dr / 2;
        const ec = c + dc / 2;
        if (board[er][ec] === null) {
          tryAdd(nr, nc);
        }
      }
      break;
    }

    case 'H': {
      const steps: [number, number, number, number][] = [
        [-2, -1, -1, 0],
        [-2, 1, -1, 0],
        [2, -1, 1, 0],
        [2, 1, 1, 0],
        [-1, -2, 0, -1],
        [1, -2, 0, -1],
        [-1, 2, 0, 1],
        [1, 2, 0, 1],
      ];
      for (const [dr, dc, br, bc] of steps) {
        const nr = r + dr;
        const nc = c + dc;
        if (!inBounds(nr, nc)) continue;
        if (board[r + br][c + bc] === null) {
          tryAdd(nr, nc);
        }
      }
      break;
    }

    case 'R': {
      const dirs = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];
      for (const [dr, dc] of dirs) {
        let nr = r + dr;
        let nc = c + dc;
        while (inBounds(nr, nc)) {
          const target = board[nr][nc];
          if (!target) {
            moves.push({ from: { r, c }, to: { r: nr, c: nc }, captured: null });
          } else {
            if (target.side !== side) {
              moves.push({ from: { r, c }, to: { r: nr, c: nc }, captured: target });
            }
            break;
          }
          nr += dr;
          nc += dc;
        }
      }
      break;
    }

    case 'C': {
      const dirs = [
        [-1, 0],
        [1, 0],
        [0, -1],
        [0, 1],
      ];
      for (const [dr, dc] of dirs) {
        let nr = r + dr;
        let nc = c + dc;
        let jumped = false;
        while (inBounds(nr, nc)) {
          const target = board[nr][nc];
          if (!jumped) {
            if (!target) {
              moves.push({ from: { r, c }, to: { r: nr, c: nc }, captured: null });
            } else {
              jumped = true;
            }
          } else {
            if (target) {
              if (target.side !== side) {
                moves.push({ from: { r, c }, to: { r: nr, c: nc }, captured: target });
              }
              break;
            }
          }
          nr += dr;
          nc += dc;
        }
      }
      break;
    }

    case 'P': {
      const forward = side === 'red' ? -1 : 1;
      tryAdd(r + forward, c);
      const crossedRiver = side === 'red' ? r <= 4 : r >= 5;
      if (crossedRiver) {
        tryAdd(r, c - 1);
        tryAdd(r, c + 1);
      }
      break;
    }
  }

  return moves;
}

export function applyMoveMut(board: Board, move: Move): Piece | null {
  const piece = board[move.from.r][move.from.c];
  const captured = board[move.to.r][move.to.c];
  board[move.to.r][move.to.c] = piece;
  board[move.from.r][move.from.c] = null;
  return captured;
}

export function undoMoveMut(board: Board, move: Move, captured: Piece | null): void {
  const piece = board[move.to.r][move.to.c];
  board[move.from.r][move.from.c] = piece;
  board[move.to.r][move.to.c] = captured;
}

export function isSideInCheck(board: Board, side: Side): boolean {
  const king = findGeneral(board, side);
  if (!king) return true;
  if (generalsFacing(board)) return true;

  const enemy = oppositeSide(side);
  const kr = king.r;
  const kc = king.c;

  // Check orthogonal rays for Rook (R) and Cannon (C)
  const ortho = [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ];
  for (const [dr, dc] of ortho) {
    let nr = kr + dr;
    let nc = kc + dc;
    let screenCount = 0;
    while (inBounds(nr, nc)) {
      const p = board[nr][nc];
      if (p) {
        if (screenCount === 0) {
          if (p.side === enemy && p.type === 'R') return true;
          screenCount = 1;
        } else {
          if (p.side === enemy && p.type === 'C') return true;
          break;
        }
      }
      nr += dr;
      nc += dc;
    }
  }

  // Check Soldier (P)
  const enemyForward = enemy === 'red' ? -1 : 1;
  // An enemy soldier at (kr - enemyForward, kc) can step onto (kr, kc)
  const pr = kr - enemyForward;
  if (inBounds(pr, kc)) {
    const p = board[pr][kc];
    if (p && p.side === enemy && p.type === 'P') return true;
  }
  // Sideways enemy soldier (must be crossed river — king is always across river from enemy)
  for (const dc of [-1, 1]) {
    if (inBounds(kr, kc + dc)) {
      const p = board[kr][kc + dc];
      if (p && p.side === enemy && p.type === 'P') return true;
    }
  }

  // Check Horse (H): reverse horse jumps from king position
  // Horse moves (dr, dc) from (hr, hc) to (kr, kc), leg block is (hr + br, hc + bc)
  const horseChecks: [number, number, number, number][] = [
    [-2, -1, -1, -1],
    [-2, 1, -1, 1],
    [2, -1, 1, -1],
    [2, 1, 1, 1],
    [-1, -2, -1, -1],
    [1, -2, 1, -1],
    [-1, 2, -1, 1],
    [1, 2, 1, 1],
  ];
  // Wait: if horse is at (kr + dr, kc + dc), its orthogonal leg from (hr, hc) toward (kr, kc) is:
  // If |dr|===2, leg from horse is (hr - sign(dr), hc) = (kr + sign(dr), kc) -> wait!
  // Let's verify exact horse geometry!
  // Suppose horse is at (hr, hc) = (kr - 2, kc - 1). It wants to reach (kr, kc), so dr_move = +2, dc_move = +1.
  // Its leg is at (hr + 1, hc) = (kr - 1, kc - 1)!
  // Let's verify all 8:
  // horse at (kr + dr, kc + dc), leg is at (kr + sign(dr)*(abs(dr)===2?1:1), kc + sign(dc)*(abs(dc)===2?1:1)) -> ALWAYS (kr + sign(dr), kc + sign(dc))!
  // Wait: let's double check!
  // Case A: horse at (5, 4), king at (3, 5). hr = 3 + 2 = 5, hc = 5 - 1 = 4. Move is (-2, +1). Horse leg is (5 - 1, 4) = (4, 4).
  // Formula (kr + sign(dr), kc + sign(dc)): dr = +2 -> +1, dc = -1 -> -1 => (3+1, 5-1) = (4, 4)! Exact match!
  // Case B: horse at (4, 3), king at (3, 5). hr = 3 + 1 = 4, hc = 5 - 2 = 3. Move is (-1, +2). Horse leg is (4, 3 + 1) = (4, 4).
  // Formula (kr + sign(dr), kc + sign(dc)): dr = +1 -> +1, dc = -2 -> -1 => (3+1, 5-1) = (4, 4)! Exact match!
  for (const [dr, dc, lr, lc] of horseChecks) {
    const hr = kr + dr;
    const hc = kc + dc;
    if (!inBounds(hr, hc)) continue;
    const p = board[hr][hc];
    if (p && p.side === enemy && p.type === 'H') {
      if (board[kr + lr][kc + lc] === null) return true;
    }
  }

  return false;
}

export function generateLegalMoves(board: Board, side: Side): Move[] {
  const legal: Move[] = [];
  for (let r = 0; r < ROWS; r++) {
    for (let c = 0; c < COLS; c++) {
      const p = board[r][c];
      if (!p || p.side !== side) continue;
      const pseudo = generatePseudoMovesForPiece(board, r, c);
      for (const m of pseudo) {
        const cap = applyMoveMut(board, m);
        const inCheck = isSideInCheck(board, side);
        undoMoveMut(board, m, cap);
        if (!inCheck) {
          legal.push(m);
        }
      }
    }
  }
  return legal;
}

export function getLegalMovesForSquare(board: Board, r: number, c: number): Move[] {
  const piece = board[r][c];
  if (!piece) return [];
  const pseudo = generatePseudoMovesForPiece(board, r, c);
  const legal: Move[] = [];
  for (const m of pseudo) {
    const cap = applyMoveMut(board, m);
    const inCheck = isSideInCheck(board, piece.side);
    undoMoveMut(board, m, cap);
    if (!inCheck) {
      legal.push(m);
    }
  }
  return legal;
}

export function formatMoveNotation(piece: Piece, move: Move, captured: Piece | null): string {
  const colLabel = (col: number) => String.fromCharCode(65 + col); // A..I
  const rowLabel = (row: number) => String(10 - row); // 10..1
  const info = PIECE_LABELS[piece.side][piece.type];
  const sep = captured ? '×' : '→';
  return `${info.hanzi} ${colLabel(move.from.c)}${rowLabel(move.from.r)}${sep}${colLabel(move.to.c)}${rowLabel(move.to.r)}`;
}
