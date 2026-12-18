export type Side = 'red' | 'black';

export type PieceType = 'K' | 'A' | 'E' | 'H' | 'R' | 'C' | 'P';

export interface Piece {
  side: Side;
  type: PieceType;
  id: string;
}

export type Board = (Piece | null)[][]; // 10 rows x 9 cols

export interface Position {
  r: number;
  c: number;
}

export interface Move {
  from: Position;
  to: Position;
  captured?: Piece | null;
}

export interface MoveHistoryEntry {
  move: Move;
  movedPiece: Piece;
  capturedPiece: Piece | null;
  notation: string;
  boardKey: string;
}

export type GameMode = 'pvp' | 'ai';

export type AIDifficulty = 1 | 2 | 3 | 4;

export type GameOutcome =
  | { status: 'playing' }
  | { status: 'checkmate'; winner: Side }
  | { status: 'stalemate'; winner: Side }
  | { status: 'draw'; reason: 'repetition' | 'agreement' | 'fifty_move' };

export type BoardThemeId = 'pure-ink' | 'paper-contrast' | 'inverted-ink' | 'classic-print';

export type PieceThemeId = 'solid-contrast' | 'traditional-ring' | 'bold-seal';

export interface GameSettings {
  boardTheme: BoardThemeId;
  pieceTheme: PieceThemeId;
  showLegalMoves: boolean;
  showLastMove: boolean;
  showCoordinates: boolean;
  showSubLabels: boolean;
  faceToFaceRotate: boolean;
  autoFullRefreshInterval: 0 | 5 | 10; // 0 = manual only, 5 or 10 moves auto e-ink flash
  einkTapFeedback: boolean;
}
