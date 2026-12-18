import React from 'react';
import type { BoardThemeConfig } from '../engine/themes';
import { COLS, ROWS } from '../engine/xiangqiRules';
import type { Board, Move, PieceThemeId, Position, Side } from '../engine/xiangqiTypes';
import { XiangqiPieceSVG } from './XiangqiPiece';

interface XiangqiBoardProps {
  board: Board;
  boardTheme: BoardThemeConfig;
  pieceTheme: PieceThemeId;
  flipped: boolean;
  faceToFaceRotate: boolean;
  selected: Position | null;
  legalMovesForSelected: Move[];
  lastMove: Move | null;
  checkedSide: Side | null;
  showLegalMoves: boolean;
  showLastMove: boolean;
  showCoordinates: boolean;
  showSubLabels: boolean;
  disabled: boolean;
  onSquarePress: (r: number, c: number) => void;
}

const CELL = 100;
const MARGIN = 68;
const PIECE_RADIUS = 42;
const VIEW_W = MARGIN * 2 + (COLS - 1) * CELL; // 936
const VIEW_H = MARGIN * 2 + (ROWS - 1) * CELL; // 1036

function renderCornerBrackets(
  cx: number,
  cy: number,
  halfSize: number,
  arm: number,
  stroke: string,
  strokeWidth: number,
  dashed = false
) {
  const x1 = cx - halfSize;
  const x2 = cx + halfSize;
  const y1 = cy - halfSize;
  const y2 = cy + halfSize;
  const dash = dashed ? '5 4' : undefined;

  return (
    <g fill="none" stroke={stroke} strokeWidth={strokeWidth} strokeDasharray={dash}>
      <path d={`M ${x1} ${y1 + arm} L ${x1} ${y1} L ${x1 + arm} ${y1}`} />
      <path d={`M ${x2 - arm} ${y1} L ${x2} ${y1} L ${x2} ${y1 + arm}`} />
      <path d={`M ${x1} ${y2 - arm} L ${x1} ${y2} L ${x1 + arm} ${y2}`} />
      <path d={`M ${x2 - arm} ${y2} L ${x2} ${y2} L ${x2} ${y2 - arm}`} />
    </g>
  );
}

function renderCrosshair(cx: number, cy: number, col: number, ink: string) {
  const d = 7;
  const arm = 14;
  const segments: string[] = [];

  if (col > 0) {
    // Top-left & bottom-left L markers
    segments.push(`M ${cx - d - arm} ${cy - d} L ${cx - d} ${cy - d} L ${cx - d} ${cy - d - arm}`);
    segments.push(`M ${cx - d - arm} ${cy + d} L ${cx - d} ${cy + d} L ${cx - d} ${cy + d + arm}`);
  }
  if (col < COLS - 1) {
    // Top-right & bottom-right L markers
    segments.push(`M ${cx + d + arm} ${cy - d} L ${cx + d} ${cy - d} L ${cx + d} ${cy - d - arm}`);
    segments.push(`M ${cx + d + arm} ${cy + d} L ${cx + d} ${cy + d} L ${cx + d} ${cy + d + arm}`);
  }

  return <path d={segments.join(' ')} fill="none" stroke={ink} strokeWidth={2.2} />;
}

export const XiangqiBoard: React.FC<XiangqiBoardProps> = ({
  board,
  boardTheme,
  pieceTheme,
  flipped,
  faceToFaceRotate,
  selected,
  legalMovesForSelected,
  lastMove,
  checkedSide,
  showLegalMoves,
  showLastMove,
  showCoordinates,
  showSubLabels,
  disabled,
  onSquarePress,
}) => {
  const ink = boardTheme.inkHex;
  const paper = boardTheme.boardBgHex;

  const toVisual = (r: number, c: number) => {
    const vr = flipped ? ROWS - 1 - r : r;
    const vc = flipped ? COLS - 1 - c : c;
    return {
      x: MARGIN + vc * CELL,
      y: MARGIN + vr * CELL,
    };
  };

  const legalSet = new Map<string, Move>();
  if (showLegalMoves) {
    for (const m of legalMovesForSelected) {
      legalSet.set(`${m.to.r},${m.to.c}`, m);
    }
  }

  const crosshairCoords: [number, number][] = [
    [2, 1],
    [2, 7],
    [7, 1],
    [7, 7],
    [3, 0],
    [3, 2],
    [3, 4],
    [3, 6],
    [3, 8],
    [6, 0],
    [6, 2],
    [6, 4],
    [6, 6],
    [6, 8],
  ];

  // Top side is Black normally, Red when flipped
  const topSide: Side = flipped ? 'red' : 'black';

  return (
    <div
      className="w-full h-full flex items-center justify-center overflow-hidden"
      style={{ backgroundColor: boardTheme.bgHex }}
    >
      <svg
        viewBox={`0 0 ${VIEW_W} ${VIEW_H}`}
        preserveAspectRatio="xMidYMid meet"
        className="w-full h-full max-w-full max-h-full block"
        role="grid"
        aria-label="Chinese Chess Board"
      >
        {/* Board Canvas */}
        <rect x={0} y={0} width={VIEW_W} height={VIEW_H} fill={paper} />

        {/* Outer Double Frame */}
        <rect
          x={12}
          y={12}
          width={VIEW_W - 24}
          height={VIEW_H - 24}
          fill={paper}
          stroke={ink}
          strokeWidth={4}
        />
        <rect
          x={MARGIN}
          y={MARGIN}
          width={(COLS - 1) * CELL}
          height={(ROWS - 1) * CELL}
          fill="none"
          stroke={ink}
          strokeWidth={3}
        />

        {/* Horizontal Grid Lines (rows 1..8; 0 and 9 are drawn by inner border) */}
        {Array.from({ length: ROWS - 2 }, (_, idx) => {
          const r = idx + 1;
          const y = MARGIN + r * CELL;
          return (
            <line
              key={`h-${r}`}
              x1={MARGIN}
              y1={y}
              x2={MARGIN + (COLS - 1) * CELL}
              y2={y}
              stroke={ink}
              strokeWidth={2.2}
            />
          );
        })}

        {/* Vertical Grid Lines (split across the River for cols 1..7) */}
        {Array.from({ length: COLS - 2 }, (_, idx) => {
          const c = idx + 1;
          const x = MARGIN + c * CELL;
          return (
            <g key={`v-${c}`}>
              <line
                x1={x}
                y1={MARGIN}
                x2={x}
                y2={MARGIN + 4 * CELL}
                stroke={ink}
                strokeWidth={2.2}
              />
              <line
                x1={x}
                y1={MARGIN + 5 * CELL}
                x2={x}
                y2={MARGIN + 9 * CELL}
                stroke={ink}
                strokeWidth={2.2}
              />
            </g>
          );
        })}

        {/* Palace Diagonals (Top & Bottom) */}
        <g stroke={ink} strokeWidth={2.2}>
          <line
            x1={MARGIN + 3 * CELL}
            y1={MARGIN}
            x2={MARGIN + 5 * CELL}
            y2={MARGIN + 2 * CELL}
          />
          <line
            x1={MARGIN + 5 * CELL}
            y1={MARGIN}
            x2={MARGIN + 3 * CELL}
            y2={MARGIN + 2 * CELL}
          />
          <line
            x1={MARGIN + 3 * CELL}
            y1={MARGIN + 7 * CELL}
            x2={MARGIN + 5 * CELL}
            y2={MARGIN + 9 * CELL}
          />
          <line
            x1={MARGIN + 5 * CELL}
            y1={MARGIN + 7 * CELL}
            x2={MARGIN + 3 * CELL}
            y2={MARGIN + 9 * CELL}
          />
        </g>

        {/* River Calligraphy */}
        <g fill={ink} className="hanzi-font" fontSize={44} fontWeight={700}>
          <text
            x={MARGIN + 2 * CELL}
            y={MARGIN + 4.5 * CELL + 15}
            textAnchor="middle"
            letterSpacing="0.25em"
          >
            楚河
          </text>
          <text
            x={MARGIN + 6 * CELL}
            y={MARGIN + 4.5 * CELL + 15}
            textAnchor="middle"
            letterSpacing="0.25em"
          >
            漢界
          </text>
        </g>

        {/* Crosshair Starting Markers */}
        {crosshairCoords.map(([r, c]) => {
          const { x, y } = toVisual(r, c);
          return <g key={`ch-${r}-${c}`}>{renderCrosshair(x, y, flipped ? COLS - 1 - c : c, ink)}</g>;
        })}

        {/* Optional Coordinates along outer rim */}
        {showCoordinates && (
          <g fill={boardTheme.mutedInkHex} fontSize={18} fontWeight={700}>
            {Array.from({ length: COLS }, (_, vc) => {
              const actualCol = flipped ? COLS - 1 - vc : vc;
              const letter = String.fromCharCode(65 + actualCol);
              const x = MARGIN + vc * CELL;
              return (
                <g key={`coord-c-${vc}`}>
                  <text x={x} y={40} textAnchor="middle">
                    {letter}
                  </text>
                  <text x={x} y={VIEW_H - 24} textAnchor="middle">
                    {letter}
                  </text>
                </g>
              );
            })}
            {Array.from({ length: ROWS }, (_, vr) => {
              const actualRow = flipped ? ROWS - 1 - vr : vr;
              const num = String(10 - actualRow);
              const y = MARGIN + vr * CELL + 6;
              return (
                <g key={`coord-r-${vr}`}>
                  <text x={34} y={y} textAnchor="middle">
                    {num}
                  </text>
                  <text x={VIEW_W - 34} y={y} textAnchor="middle">
                    {num}
                  </text>
                </g>
              );
            })}
          </g>
        )}

        {/* Last Move Indicators */}
        {showLastMove && lastMove && (
          <g>
            {(() => {
              const fromPt = toVisual(lastMove.from.r, lastMove.from.c);
              const toPt = toVisual(lastMove.to.r, lastMove.to.c);
              return (
                <>
                  {renderCornerBrackets(fromPt.x, fromPt.y, 26, 10, ink, 3, true)}
                  {renderCornerBrackets(toPt.x, toPt.y, 46, 14, ink, 3.5, false)}
                </>
              );
            })()}
          </g>
        )}

        {/* Check Alert Highlight on General */}
        {checkedSide &&
          (() => {
            for (let r = 0; r < ROWS; r++) {
              for (let c = 0; c < COLS; c++) {
                const p = board[r][c];
                if (p && p.side === checkedSide && p.type === 'K') {
                  const pt = toVisual(r, c);
                  return (
                    <g key="check-highlight">
                      <rect
                        x={pt.x - 48}
                        y={pt.y - 48}
                        width={96}
                        height={96}
                        fill="none"
                        stroke={ink}
                        strokeWidth={4.5}
                      />
                    </g>
                  );
                }
              }
            }
            return null;
          })()}

        {/* Pieces */}
        {board.map((row, r) =>
          row.map((piece, c) => {
            if (!piece) return null;
            const { x, y } = toVisual(r, c);
            const isSelected = selected?.r === r && selected?.c === c;
            const isRotated = faceToFaceRotate && piece.side === topSide;
            return (
              <XiangqiPieceSVG
                key={piece.id}
                piece={piece}
                cx={x}
                cy={y}
                radius={PIECE_RADIUS}
                pieceTheme={pieceTheme}
                boardTheme={boardTheme}
                isSelected={isSelected}
                showSubLabel={showSubLabels}
                rotated={isRotated}
              />
            );
          })
        )}

        {/* Selected Square Corner Brackets */}
        {selected &&
          (() => {
            const pt = toVisual(selected.r, selected.c);
            return renderCornerBrackets(pt.x, pt.y, 48, 16, ink, 4, false);
          })()}

        {/* Legal Move Dots / Capture Targets */}
        {showLegalMoves &&
          Array.from(legalSet.values()).map((move) => {
            const { x, y } = toVisual(move.to.r, move.to.c);
            const target = board[move.to.r][move.to.c];
            if (target) {
              return (
                <g key={`cap-${move.to.r}-${move.to.c}`}>
                  <circle
                    cx={x}
                    cy={y}
                    r={PIECE_RADIUS + 5}
                    fill="none"
                    stroke={ink}
                    strokeWidth={3.5}
                    strokeDasharray="7 4"
                  />
                </g>
              );
            }
            return (
              <g key={`dot-${move.to.r}-${move.to.c}`}>
                <circle
                  cx={x}
                  cy={y}
                  r={13}
                  fill={ink}
                  stroke={paper}
                  strokeWidth={3}
                />
              </g>
            );
          })}

        {/* Interactive Hitboxes for All 90 Intersections */}
        {Array.from({ length: ROWS }, (_, r) =>
          Array.from({ length: COLS }, (_, c) => {
            const { x, y } = toVisual(r, c);
            return (
              <rect
                key={`hit-${r}-${c}`}
                x={x - CELL / 2}
                y={y - CELL / 2}
                width={CELL}
                height={CELL}
                fill="transparent"
                className={disabled ? 'cursor-default' : 'cursor-pointer'}
                onClick={() => {
                  if (!disabled) onSquarePress(r, c);
                }}
              />
            );
          })
        )}
      </svg>
    </div>
  );
};
