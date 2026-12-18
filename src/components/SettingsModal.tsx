import React from 'react';
import { X } from 'lucide-react';
import { BOARD_THEMES, PIECE_THEMES, type BoardThemeConfig } from '../engine/themes';
import type { BoardThemeId, GameSettings, Piece, PieceThemeId } from '../engine/xiangqiTypes';
import { MiniPieceToken } from './XiangqiPiece';

interface SettingsModalProps {
  settings: GameSettings;
  boardTheme: BoardThemeConfig;
  isInstallable: boolean;
  isIOS: boolean;
  isInstalled: boolean;
  onInstallApp: () => void;
  onUpdateSettings: (patch: Partial<GameSettings>) => void;
  onClose: () => void;
}

const SAMPLE_RED: Piece = { side: 'red', type: 'K', id: 'preview-red' };
const SAMPLE_BLACK: Piece = { side: 'black', type: 'K', id: 'preview-black' };

export const SettingsModal: React.FC<SettingsModalProps> = ({
  settings,
  boardTheme,
  isInstallable,
  isIOS,
  isInstalled,
  onInstallApp,
  onUpdateSettings,
  onClose,
}) => {
  const borderStyle = { borderColor: boardTheme.borderHex };
  const surfaceStyle = {
    backgroundColor: boardTheme.surfaceHex,
    color: boardTheme.inkHex,
    borderColor: boardTheme.borderHex,
  };

  const ToggleRow: React.FC<{
    label: string;
    description: string;
    checked: boolean;
    onChange: (val: boolean) => void;
  }> = ({ label, description, checked, onChange }) => (
    <button
      type="button"
      onClick={() => onChange(!checked)}
      className="w-full flex items-center justify-between gap-4 py-3 px-3 border text-left cursor-pointer min-h-[52px]"
      style={borderStyle}
      role="switch"
      aria-checked={checked}
    >
      <div>
        <div className="text-sm font-bold">{label}</div>
        <div className="text-xs" style={{ color: boardTheme.mutedInkHex }}>
          {description}
        </div>
      </div>
      <div
        className="px-3 py-1.5 text-xs font-bold border shrink-0 whitespace-nowrap"
        style={
          checked
            ? {
                backgroundColor: boardTheme.invertedBgHex,
                color: boardTheme.invertedTextHex,
                borderColor: boardTheme.borderHex,
              }
            : {
                backgroundColor: boardTheme.surfaceHex,
                color: boardTheme.inkHex,
                borderColor: boardTheme.borderHex,
              }
        }
      >
        {checked ? 'ON' : 'OFF'}
      </div>
    </button>
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6"
      style={{ backgroundColor: boardTheme.bgHex }}
      role="dialog"
      aria-modal="true"
      aria-label="Board and E-Ink Settings"
    >
      <div
        className="w-full max-w-2xl max-h-[94dvh] flex flex-col border-2"
        style={surfaceStyle}
      >
        {/* Header */}
        <div
          className="flex items-center justify-between px-4 py-3 border-b-2"
          style={borderStyle}
        >
          <h2 className="text-lg font-bold tracking-tight">Settings & Themes</h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center border cursor-pointer"
            style={borderStyle}
            aria-label="Close settings"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* Board Themes */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-bold">Board Theme</h3>
            <div className="grid grid-cols-2 gap-2.5">
              {(Object.keys(BOARD_THEMES) as BoardThemeId[]).map((id) => {
                const t = BOARD_THEMES[id];
                const active = settings.boardTheme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onUpdateSettings({ boardTheme: id })}
                    className="p-3 border-2 text-left flex items-start gap-3 cursor-pointer min-h-[64px]"
                    style={{
                      backgroundColor: active ? boardTheme.invertedBgHex : boardTheme.surfaceHex,
                      color: active ? boardTheme.invertedTextHex : boardTheme.inkHex,
                      borderColor: boardTheme.borderHex,
                    }}
                  >
                    <span
                      className="w-8 h-8 shrink-0 border-2 mt-0.5"
                      style={{
                        backgroundColor: t.boardBgHex,
                        borderColor: t.inkHex,
                      }}
                    />
                    <div className="min-w-0">
                      <div className="text-sm font-bold truncate">{t.name}</div>
                      <div className="text-xs opacity-80 leading-snug">{t.description}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Piece Themes */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-bold">Piece Style</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {(Object.keys(PIECE_THEMES) as PieceThemeId[]).map((id) => {
                const pt = PIECE_THEMES[id];
                const active = settings.pieceTheme === id;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => onUpdateSettings({ pieceTheme: id })}
                    className="p-3 border-2 text-left flex flex-col gap-2 cursor-pointer"
                    style={{
                      backgroundColor: active ? boardTheme.invertedBgHex : boardTheme.surfaceHex,
                      color: active ? boardTheme.invertedTextHex : boardTheme.inkHex,
                      borderColor: boardTheme.borderHex,
                    }}
                  >
                    <div className="flex items-center gap-2">
                      <div
                        className="p-1 border flex items-center gap-1"
                        style={{
                          backgroundColor: boardTheme.boardBgHex,
                          borderColor: boardTheme.borderHex,
                        }}
                      >
                        <MiniPieceToken
                          piece={SAMPLE_RED}
                          pieceTheme={id}
                          boardTheme={boardTheme}
                          size={30}
                        />
                        <MiniPieceToken
                          piece={SAMPLE_BLACK}
                          pieceTheme={id}
                          boardTheme={boardTheme}
                          size={30}
                        />
                      </div>
                      <span className="text-sm font-bold">{pt.name}</span>
                    </div>
                    <div className="text-xs opacity-80 leading-snug">{pt.description}</div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* E-Ink Refresh Interval */}
          <section className="space-y-2.5">
            <h3 className="text-sm font-bold">E-Ink Anti-Ghosting Auto Refresh</h3>
            <p className="text-xs" style={{ color: boardTheme.mutedInkHex }}>
              Performs a brief full-screen black/white flash automatically to clear residual E-Ink ghosting.
            </p>
            <div className="grid grid-cols-3 gap-2">
              {([0, 5, 10] as const).map((interval) => {
                const active = settings.autoFullRefreshInterval === interval;
                return (
                  <button
                    key={interval}
                    type="button"
                    onClick={() => onUpdateSettings({ autoFullRefreshInterval: interval })}
                    className="py-2.5 px-3 border-2 text-sm font-bold cursor-pointer min-h-[44px] whitespace-nowrap"
                    style={
                      active
                        ? {
                            backgroundColor: boardTheme.invertedBgHex,
                            color: boardTheme.invertedTextHex,
                            borderColor: boardTheme.borderHex,
                          }
                        : {
                            backgroundColor: boardTheme.surfaceHex,
                            color: boardTheme.inkHex,
                            borderColor: boardTheme.borderHex,
                          }
                    }
                  >
                    {interval === 0 ? 'Manual Only' : `Every ${interval} Moves`}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Display Toggles */}
          <section className="space-y-2">
            <h3 className="text-sm font-bold">Board Assistance & Tabletop</h3>
            <ToggleRow
              label="Legal Move Guides"
              description="Show crisp target dots and capture rings when a piece is selected"
              checked={settings.showLegalMoves}
              onChange={(val) => onUpdateSettings({ showLegalMoves: val })}
            />
            <ToggleRow
              label="Last Move Brackets"
              description="Highlight origin and destination squares of the previous move"
              checked={settings.showLastMove}
              onChange={(val) => onUpdateSettings({ showLastMove: val })}
            />
            <ToggleRow
              label="Board Coordinates (A–I, 1–10)"
              description="Show file and rank indices along the board frame"
              checked={settings.showCoordinates}
              onChange={(val) => onUpdateSettings({ showCoordinates: val })}
            />
            <ToggleRow
              label="English Piece Letters"
              description="Display small G/A/E/H/R/C/S labels beneath Chinese characters"
              checked={settings.showSubLabels}
              onChange={(val) => onUpdateSettings({ showSubLabels: val })}
            />
            <ToggleRow
              label="Face-to-Face Tabletop Rotation"
              description="Rotate top player's pieces 180° for flat 2-player tablet play"
              checked={settings.faceToFaceRotate}
              onChange={(val) => onUpdateSettings({ faceToFaceRotate: val })}
            />
          </section>

          {/* Offline App Install */}
          {!isInstalled && (isInstallable || isIOS) && (
            <section className="p-3 border-2 space-y-2" style={borderStyle}>
              <h3 className="text-sm font-bold">Install Offline App</h3>
              <p className="text-xs" style={{ color: boardTheme.mutedInkHex }}>
                {isInstallable
                  ? 'Install InkXiangqi to your Boox / Android home screen for full-screen offline play without browser toolbars.'
                  : 'Tap Share in Safari and select "Add to Home Screen" for full-screen offline play.'}
              </p>
              {isInstallable && (
                <button
                  type="button"
                  onClick={onInstallApp}
                  className="px-4 py-2.5 text-sm font-bold border-2 cursor-pointer min-h-[44px]"
                  style={{
                    backgroundColor: boardTheme.invertedBgHex,
                    color: boardTheme.invertedTextHex,
                    borderColor: boardTheme.borderHex,
                  }}
                >
                  Install to Home Screen
                </button>
              )}
            </section>
          )}
        </div>

        {/* Footer */}
        <div className="px-4 py-3 border-t-2 flex justify-end" style={borderStyle}>
          <button
            type="button"
            onClick={onClose}
            className="px-6 py-2.5 text-sm font-bold border-2 cursor-pointer min-h-[44px]"
            style={{
              backgroundColor: boardTheme.invertedBgHex,
              color: boardTheme.invertedTextHex,
              borderColor: boardTheme.borderHex,
            }}
          >
            Done
          </button>
        </div>
      </div>
    </div>
  );
};
