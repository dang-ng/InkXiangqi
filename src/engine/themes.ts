import type { BoardThemeId, PieceThemeId } from './xiangqiTypes';

export interface BoardThemeConfig {
  id: BoardThemeId;
  name: string;
  description: string;
  bgHex: string;
  surfaceHex: string;
  boardBgHex: string;
  inkHex: string;
  mutedInkHex: string;
  borderHex: string;
  invertedBgHex: string;
  invertedTextHex: string;
  isDark: boolean;
}

export const BOARD_THEMES: Record<BoardThemeId, BoardThemeConfig> = {
  'pure-ink': {
    id: 'pure-ink',
    name: 'Pure Ink',
    description: 'Pure white & pure black for maximum E-Ink crispness',
    bgHex: '#FFFFFF',
    surfaceHex: '#FFFFFF',
    boardBgHex: '#FFFFFF',
    inkHex: '#000000',
    mutedInkHex: '#333333',
    borderHex: '#000000',
    invertedBgHex: '#000000',
    invertedTextHex: '#FFFFFF',
    isDark: false,
  },
  'paper-contrast': {
    id: 'paper-contrast',
    name: 'Warm Paper',
    description: 'Soft e-paper tint with deep charcoal lines',
    bgHex: '#F4F2EC',
    surfaceHex: '#F4F2EC',
    boardBgHex: '#F4F2EC',
    inkHex: '#111111',
    mutedInkHex: '#3F3F3B',
    borderHex: '#111111',
    invertedBgHex: '#111111',
    invertedTextHex: '#F4F2EC',
    isDark: false,
  },
  'classic-print': {
    id: 'classic-print',
    name: 'Book Print',
    description: 'Traditional Xiangqi manual parchment & dense ink',
    bgHex: '#E8E4D8',
    surfaceHex: '#EFECE2',
    boardBgHex: '#E8E4D8',
    inkHex: '#0A0A0A',
    mutedInkHex: '#3A3832',
    borderHex: '#0A0A0A',
    invertedBgHex: '#0A0A0A',
    invertedTextHex: '#EFECE2',
    isDark: false,
  },
  'inverted-ink': {
    id: 'inverted-ink',
    name: 'Inverted Night',
    description: 'Pure black canvas with crisp white ink lines',
    bgHex: '#000000',
    surfaceHex: '#000000',
    boardBgHex: '#000000',
    inkHex: '#FFFFFF',
    mutedInkHex: '#CCCCCC',
    borderHex: '#FFFFFF',
    invertedBgHex: '#FFFFFF',
    invertedTextHex: '#000000',
    isDark: true,
  },
};

export interface PieceThemeConfig {
  id: PieceThemeId;
  name: string;
  description: string;
}

export const PIECE_THEMES: Record<PieceThemeId, PieceThemeConfig> = {
  'solid-contrast': {
    id: 'solid-contrast',
    name: 'Solid vs Outline',
    description: 'White double-ring (Red) vs Solid Ink (Black) — best on E-Ink',
  },
  'traditional-ring': {
    id: 'traditional-ring',
    name: 'Classic Ink Ring',
    description: 'Double-ring outline (Red) vs Heavy single-ring (Black)',
  },
  'bold-seal': {
    id: 'bold-seal',
    name: 'Octagon Seal',
    description: 'Octagon outline (Red) vs Solid Circle (Black) dual-shape',
  },
};
