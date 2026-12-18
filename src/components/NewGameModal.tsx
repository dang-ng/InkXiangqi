import React, { useState } from 'react';
import { X } from 'lucide-react';
import type { BoardThemeConfig } from '../engine/themes';
import type { AIDifficulty, GameMode, Side } from '../engine/xiangqiTypes';

interface NewGameModalProps {
  currentMode: GameMode;
  currentDifficulty: AIDifficulty;
  currentHumanSide: Side;
  boardTheme: BoardThemeConfig;
  onStartGame: (mode: GameMode, difficulty: AIDifficulty, humanSide: Side) => void;
  onClose: () => void;
}

const DIFFICULTIES: { level: AIDifficulty; title: string; subtitle: string }[] = [
  { level: 1, title: 'Level 1 · Novice', subtitle: 'Light search · instant reply' },
  { level: 2, title: 'Level 2 · Casual', subtitle: 'Tactical capture checks' },
  { level: 3, title: 'Level 3 · Club', subtitle: 'Balanced positional play' },
  { level: 4, title: 'Level 4 · Master', subtitle: 'Deep search · strongest offline AI' },
];

export const NewGameModal: React.FC<NewGameModalProps> = ({
  currentMode,
  currentDifficulty,
  currentHumanSide,
  boardTheme,
  onStartGame,
  onClose,
}) => {
  const [mode, setMode] = useState<GameMode>(currentMode);
  const [difficulty, setDifficulty] = useState<AIDifficulty>(currentDifficulty);
  const [humanSide, setHumanSide] = useState<Side>(currentHumanSide);

  const borderStyle = { borderColor: boardTheme.borderHex };
  const activeBtn = {
    backgroundColor: boardTheme.invertedBgHex,
    color: boardTheme.invertedTextHex,
    borderColor: boardTheme.borderHex,
  };
  const inactiveBtn = {
    backgroundColor: boardTheme.surfaceHex,
    color: boardTheme.inkHex,
    borderColor: boardTheme.borderHex,
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4"
      style={{ backgroundColor: boardTheme.bgHex }}
      role="dialog"
      aria-modal="true"
      aria-label="New Match Setup"
    >
      <div
        className="w-full max-w-lg border-2 flex flex-col"
        style={{
          backgroundColor: boardTheme.surfaceHex,
          color: boardTheme.inkHex,
          borderColor: boardTheme.borderHex,
        }}
      >
        <div
          className="flex items-center justify-between px-4 py-3 border-b-2"
          style={borderStyle}
        >
          <h2 className="text-lg font-bold tracking-tight">New Match</h2>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] min-w-[44px] flex items-center justify-center border cursor-pointer"
            style={borderStyle}
            aria-label="Cancel new match"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-4 space-y-5">
          {/* Mode */}
          <div className="space-y-2">
            <div className="text-sm font-bold">Opponent</div>
            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setMode('ai')}
                className="p-3 border-2 text-left cursor-pointer min-h-[60px]"
                style={mode === 'ai' ? activeBtn : inactiveBtn}
              >
                <div className="text-sm font-bold">vs Offline AI</div>
                <div className="text-xs opacity-80">Play solo without internet</div>
              </button>
              <button
                type="button"
                onClick={() => setMode('pvp')}
                className="p-3 border-2 text-left cursor-pointer min-h-[60px]"
                style={mode === 'pvp' ? activeBtn : inactiveBtn}
              >
                <div className="text-sm font-bold">2 Players (Local)</div>
                <div className="text-xs opacity-80">Pass & play on this device</div>
              </button>
            </div>
          </div>

          {mode === 'ai' && (
            <>
              {/* Difficulty */}
              <div className="space-y-2">
                <div className="text-sm font-bold">AI Difficulty</div>
                <div className="grid grid-cols-2 gap-2">
                  {DIFFICULTIES.map((d) => (
                    <button
                      key={d.level}
                      type="button"
                      onClick={() => setDifficulty(d.level)}
                      className="p-2.5 border-2 text-left cursor-pointer min-h-[54px]"
                      style={difficulty === d.level ? activeBtn : inactiveBtn}
                    >
                      <div className="text-sm font-bold">{d.title}</div>
                      <div className="text-xs opacity-80">{d.subtitle}</div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Side Selection */}
              <div className="space-y-2">
                <div className="text-sm font-bold">Your Side</div>
                <div className="grid grid-cols-2 gap-2.5">
                  <button
                    type="button"
                    onClick={() => setHumanSide('red')}
                    className="py-2.5 px-3 border-2 text-sm font-bold cursor-pointer min-h-[44px]"
                    style={humanSide === 'red' ? activeBtn : inactiveBtn}
                  >
                    Red (Moves First)
                  </button>
                  <button
                    type="button"
                    onClick={() => setHumanSide('black')}
                    className="py-2.5 px-3 border-2 text-sm font-bold cursor-pointer min-h-[44px]"
                    style={humanSide === 'black' ? activeBtn : inactiveBtn}
                  >
                    Black (Moves Second)
                  </button>
                </div>
              </div>
            </>
          )}
        </div>

        <div
          className="px-4 py-3 border-t-2 flex items-center justify-end gap-2.5"
          style={borderStyle}
        >
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2.5 text-sm font-bold border-2 cursor-pointer min-h-[44px]"
            style={inactiveBtn}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={() => onStartGame(mode, difficulty, humanSide)}
            className="px-5 py-2.5 text-sm font-bold border-2 cursor-pointer min-h-[44px]"
            style={activeBtn}
          >
            Start Match
          </button>
        </div>
      </div>
    </div>
  );
};
