import React from 'react';
import { PIECE_LABELS } from '../engine/xiangqiRules';
import type { BoardThemeConfig } from '../engine/themes';
import type { Piece, PieceThemeId } from '../engine/xiangqiTypes';

interface XiangqiPieceProps {
  piece: Piece;
  cx: number;
  cy: number;
  radius: number;
  pieceTheme: PieceThemeId;
  boardTheme: BoardThemeConfig;
  isSelected?: boolean;
  showSubLabel?: boolean;
  rotated?: boolean;
}

function octagonPoints(cx: number, cy: number, r: number): string {
  const pts: string[] = [];
  for (let i = 0; i < 8; i++) {
    const angle = ((i * 45 + 22.5) * Math.PI) / 180;
    pts.push(`${(cx + r * Math.cos(angle)).toFixed(2)},${(cy + r * Math.sin(angle)).toFixed(2)}`);
  }
  return pts.join(' ');
}

export const XiangqiPieceSVG: React.FC<XiangqiPieceProps> = ({
  piece,
  cx,
  cy,
  radius,
  pieceTheme,
  boardTheme,
  isSelected = false,
  showSubLabel = false,
  rotated = false,
}) => {
  const label = PIECE_LABELS[piece.side][piece.type];
  const isRed = piece.side === 'red';

  const ink = boardTheme.inkHex;
  const paper = boardTheme.boardBgHex;

  // Determine fill, stroke, and text color by pieceTheme & side
  // Every theme guarantees unmistakable contrast even on pure 1-bit/4-bit grayscale E-Ink.
  let fill = paper;
  let textColor = ink;
  let outerStroke = ink;
  let outerStrokeWidth = 3.5;
  let innerRing = true;
  let innerStroke = ink;
  let innerStrokeWidth = 1.6;
  let useOctagon = false;

  if (pieceTheme === 'solid-contrast') {
    if (isRed) {
      fill = paper;
      textColor = ink;
      outerStroke = ink;
      outerStrokeWidth = 3.8;
      innerRing = true;
      innerStroke = ink;
      innerStrokeWidth = 1.6;
    } else {
      fill = ink;
      textColor = paper;
      outerStroke = ink;
      outerStrokeWidth = 2.5;
      innerRing = true;
      innerStroke = paper;
      innerStrokeWidth = 1.6;
    }
  } else if (pieceTheme === 'traditional-ring') {
    if (isRed) {
      fill = paper;
      textColor = boardTheme.isDark ? '#FFFFFF' : '#991B1B';
      outerStroke = textColor;
      outerStrokeWidth = 3.4;
      innerRing = true;
      innerStroke = textColor;
      innerStrokeWidth = 1.5;
    } else {
      fill = paper;
      textColor = ink;
      outerStroke = ink;
      outerStrokeWidth = 4.6;
      innerRing = false;
    }
  } else if (pieceTheme === 'bold-seal') {
    if (isRed) {
      useOctagon = true;
      fill = paper;
      textColor = ink;
      outerStroke = ink;
      outerStrokeWidth = 3.8;
      innerRing = true;
      innerStroke = ink;
      innerStrokeWidth = 1.5;
    } else {
      useOctagon = false;
      fill = ink;
      textColor = paper;
      outerStroke = ink;
      outerStrokeWidth = 2.5;
      innerRing = true;
      innerStroke = paper;
      innerStrokeWidth = 1.5;
    }
  }

  const transform = rotated ? `rotate(180 ${cx} ${cy})` : undefined;
  const fontSize = showSubLabel ? radius * 0.92 : radius * 1.08;
  const textY = showSubLabel ? cy + fontSize * 0.22 : cy + fontSize * 0.35;

  return (
    <g transform={transform}>
      {/* Selection outer ring */}
      {isSelected && (
        <circle
          cx={cx}
          cy={cy}
          r={radius + 5}
          fill="none"
          stroke={ink}
          strokeWidth={3}
          strokeDasharray="6 4"
        />
      )}

      {/* Piece body */}
      {useOctagon ? (
        <polygon
          points={octagonPoints(cx, cy, radius)}
          fill={fill}
          stroke={outerStroke}
          strokeWidth={outerStrokeWidth}
        />
      ) : (
        <circle
          cx={cx}
          cy={cy}
          r={radius}
          fill={fill}
          stroke={outerStroke}
          strokeWidth={outerStrokeWidth}
        />
      )}

      {/* Inner decorative ring */}
      {innerRing &&
        (useOctagon ? (
          <polygon
            points={octagonPoints(cx, cy, radius * 0.8)}
            fill="none"
            stroke={innerStroke}
            strokeWidth={innerStrokeWidth}
          />
        ) : (
          <circle
            cx={cx}
            cy={cy}
            r={radius * 0.82}
            fill="none"
            stroke={innerStroke}
            strokeWidth={innerStrokeWidth}
          />
        ))}

      {/* Main Hanzi character */}
      <text
        x={cx}
        y={textY}
        textAnchor="middle"
        fill={textColor}
        fontSize={fontSize}
        fontWeight={700}
        className="hanzi-font"
      >
        {label.hanzi}
      </text>

      {/* Optional English abbreviation sub-label */}
      {showSubLabel && (
        <text
          x={cx}
          y={cy + radius * 0.68}
          textAnchor="middle"
          fill={textColor}
          fontSize={radius * 0.38}
          fontWeight={700}
        >
          {label.abbr}
        </text>
      )}
    </g>
  );
};

interface MiniPieceTokenProps {
  piece: Piece;
  pieceTheme: PieceThemeId;
  boardTheme: BoardThemeConfig;
  size?: number;
}

export const MiniPieceToken: React.FC<MiniPieceTokenProps> = ({
  piece,
  pieceTheme,
  boardTheme,
  size = 28,
}) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 60 60"
      aria-label={`${piece.side} ${PIECE_LABELS[piece.side][piece.type].name}`}
      className="shrink-0"
    >
      <XiangqiPieceSVG
        piece={piece}
        cx={30}
        cy={30}
        radius={26}
        pieceTheme={pieceTheme}
        boardTheme={boardTheme}
      />
    </svg>
  );
};
