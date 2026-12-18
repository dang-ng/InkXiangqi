import React from 'react';
import type { BoardThemeConfig } from '../engine/themes';
import { PIECE_ORDER } from '../engine/xiangqiRules';
import type { Piece, PieceThemeId, PieceType } from '../engine/xiangqiTypes';
import { MiniPieceToken } from './XiangqiPiece';

interface CapturedStripProps {
  lostPieces: Piece[];
  boardTheme: BoardThemeConfig;
  pieceTheme: PieceThemeId;
  compact?: boolean;
}

export const CapturedStrip: React.FC<CapturedStripProps> = ({
  lostPieces,
  boardTheme,
  pieceTheme,
  compact = false,
}) => {
  // Group lost pieces by type in canonical order (R, H, C, E, A, P)
  const grouped = new Map<PieceType, { piece: Piece; count: number }>();
  for (const p of lostPieces) {
    const existing = grouped.get(p.type);
    if (existing) {
      existing.count += 1;
    } else {
      grouped.set(p.type, { piece: p, count: 1 });
    }
  }

  const orderedGroups = PIECE_ORDER.filter((t) => t !== 'K' && grouped.has(t)).map(
    (t) => grouped.get(t)!
  );

  if (orderedGroups.length === 0) {
    return (
      <span
        className="text-xs font-medium whitespace-nowrap"
        style={{ color: boardTheme.mutedInkHex }}
      >
        No pieces lost
      </span>
    );
  }

  const tokenSize = compact ? 22 : 26;

  return (
    <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
      {orderedGroups.map(({ piece, count }) => (
        <div
          key={piece.type}
          className="flex items-center gap-0.5 shrink-0"
        >
          <MiniPieceToken
            piece={piece}
            pieceTheme={pieceTheme}
            boardTheme={boardTheme}
            size={tokenSize}
          />
          {count > 1 && (
            <span
              className="text-xs font-bold tabular-nums"
              style={{ color: boardTheme.inkHex }}
            >
              ×{count}
            </span>
          )}
        </div>
      ))}
    </div>
  );
};
