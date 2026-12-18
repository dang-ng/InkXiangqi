import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowUpDown,
  Download,
  RefreshCw,
  RotateCcw,
  Settings as SettingsIcon,
  SquarePlus,
} from 'lucide-react';
import { CapturedStrip } from './components/CapturedStrip';
import { NewGameModal } from './components/NewGameModal';
import { SettingsModal } from './components/SettingsModal';
import { XiangqiBoard } from './components/XiangqiBoard';
import { BOARD_THEMES } from './engine/themes';
import { chooseAIMove } from './engine/xiangqiAI';
import {
  applyMoveMut,
  cloneBoard,
  createInitialBoard,
  formatMoveNotation,
  generateLegalMoves,
  getLegalMovesForSquare,
  isSideInCheck,
  oppositeSide,
  serializeBoard,
} from './engine/xiangqiRules';
import type {
  AIDifficulty,
  Board,
  GameMode,
  GameOutcome,
  GameSettings,
  Move,
  MoveHistoryEntry,
  Piece,
  Position,
  Side,
} from './engine/xiangqiTypes';
import { usePWAInstall } from './hooks/usePWAInstall';

const STORAGE_KEY_SETTINGS = 'inkxiangqi_settings_v1';
const STORAGE_KEY_MATCH = 'inkxiangqi_match_v1';

const DEFAULT_SETTINGS: GameSettings = {
  boardTheme: 'pure-ink',
  pieceTheme: 'solid-contrast',
  showLegalMoves: true,
  showLastMove: true,
  showCoordinates: false,
  showSubLabels: false,
  faceToFaceRotate: false,
  autoFullRefreshInterval: 0,
  einkTapFeedback: true,
};

interface SavedMatchState {
  board: Board;
  turn: Side;
  mode: GameMode;
  difficulty: AIDifficulty;
  humanSide: Side;
  flipped: boolean;
  history: MoveHistoryEntry[];
  lostByRed: Piece[];
  lostByBlack: Piece[];
}

function loadSettings(): GameSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_SETTINGS);
    if (!raw) return DEFAULT_SETTINGS;
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

function loadSavedMatch(): SavedMatchState | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY_MATCH);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as SavedMatchState;
    if (!parsed || !Array.isArray(parsed.board) || parsed.board.length !== 10) return null;
    return parsed;
  } catch {
    return null;
  }
}

export default function App() {
  const initialMatch = useMemo(() => loadSavedMatch(), []);

  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());
  const [board, setBoard] = useState<Board>(() => initialMatch?.board ?? createInitialBoard());
  const [turn, setTurn] = useState<Side>(() => initialMatch?.turn ?? 'red');
  const [mode, setMode] = useState<GameMode>(() => initialMatch?.mode ?? 'ai');
  const [difficulty, setDifficulty] = useState<AIDifficulty>(() => initialMatch?.difficulty ?? 2);
  const [humanSide, setHumanSide] = useState<Side>(() => initialMatch?.humanSide ?? 'red');
  const [flipped, setFlipped] = useState<boolean>(() => initialMatch?.flipped ?? false);
  const [history, setHistory] = useState<MoveHistoryEntry[]>(() => initialMatch?.history ?? []);
  const [lostByRed, setLostByRed] = useState<Piece[]>(() => initialMatch?.lostByRed ?? []);
  const [lostByBlack, setLostByBlack] = useState<Piece[]>(() => initialMatch?.lostByBlack ?? []);

  const [selected, setSelected] = useState<Position | null>(null);
  const [isAIThinking, setIsAIThinking] = useState(false);
  const [showSettings, setShowSettings] = useState(false);
  const [showNewGame, setShowNewGame] = useState(false);
  const [dismissedOutcomeBanner, setDismissedOutcomeBanner] = useState(false);

  // E-Ink anti-ghosting full-screen refresh flash state ('none' | 'black' | 'white')
  const [refreshFlash, setRefreshFlash] = useState<'none' | 'black' | 'white'>('none');
  const flashTimersRef = useRef<number[]>([]);

  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const boardTheme = BOARD_THEMES[settings.boardTheme];

  const triggerInkRefresh = useCallback(() => {
    for (const id of flashTimersRef.current) {
      window.clearTimeout(id);
    }
    flashTimersRef.current = [];
    setRefreshFlash('black');
    const t1 = window.setTimeout(() => setRefreshFlash('white'), 75);
    const t2 = window.setTimeout(() => setRefreshFlash('none'), 150);
    flashTimersRef.current = [t1, t2];
  }, []);

  useEffect(() => {
    return () => {
      for (const id of flashTimersRef.current) {
        window.clearTimeout(id);
      }
    };
  }, []);

  // Persist settings locally
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY_SETTINGS, JSON.stringify(settings));
    } catch {
      // Ignore quota errors
    }
  }, [settings]);

  // Persist match state locally
  useEffect(() => {
    try {
      const state: SavedMatchState = {
        board,
        turn,
        mode,
        difficulty,
        humanSide,
        flipped,
        history,
        lostByRed,
        lostByBlack,
      };
      localStorage.setItem(STORAGE_KEY_MATCH, JSON.stringify(state));
    } catch {
      // Ignore quota errors
    }
  }, [board, turn, mode, difficulty, humanSide, flipped, history, lostByRed, lostByBlack]);

  // Evaluate check and game outcome
  const { checkedSide, outcome } = useMemo<{
    checkedSide: Side | null;
    outcome: GameOutcome;
  }>(() => {
    const inCheck = isSideInCheck(board, turn);
    const legal = generateLegalMoves(board, turn);
    if (legal.length === 0) {
      const winner = oppositeSide(turn);
      return {
        checkedSide: inCheck ? turn : null,
        outcome: inCheck
          ? { status: 'checkmate', winner }
          : { status: 'stalemate', winner },
      };
    }

    // Check 3-fold repetition
    const currentKey = serializeBoard(board, turn);
    let repeats = 0;
    for (const h of history) {
      if (h.boardKey === currentKey) repeats++;
    }
    if (repeats >= 2) {
      return {
        checkedSide: inCheck ? turn : null,
        outcome: { status: 'draw', reason: 'repetition' },
      };
    }

    return {
      checkedSide: inCheck ? turn : null,
      outcome: { status: 'playing' },
    };
  }, [board, turn, history]);

  const legalMovesForSelected = useMemo<Move[]>(() => {
    if (!selected) return [];
    return getLegalMovesForSquare(board, selected.r, selected.c);
  }, [board, selected]);

  const lastMove = history.length > 0 ? history[history.length - 1].move : null;

  const commitMove = useCallback(
    (move: Move) => {
      const nextBoard = cloneBoard(board);
      const movedPiece = nextBoard[move.from.r][move.from.c];
      if (!movedPiece) return;

      const capturedPiece = applyMoveMut(nextBoard, move);
      const nextTurn = oppositeSide(turn);
      const notation = formatMoveNotation(movedPiece, move, capturedPiece);
      const boardKey = serializeBoard(nextBoard, nextTurn);

      const newHistoryLength = history.length + 1;

      setBoard(nextBoard);
      setTurn(nextTurn);
      setSelected(null);
      setDismissedOutcomeBanner(false);
      setHistory((prev) => [
        ...prev,
        {
          move,
          movedPiece,
          capturedPiece,
          notation,
          boardKey,
        },
      ]);

      if (capturedPiece) {
        if (capturedPiece.side === 'red') {
          setLostByRed((prev) => [...prev, capturedPiece]);
        } else {
          setLostByBlack((prev) => [...prev, capturedPiece]);
        }
      }

      if (
        settings.autoFullRefreshInterval > 0 &&
        newHistoryLength % settings.autoFullRefreshInterval === 0
      ) {
        triggerInkRefresh();
      }
    },
    [board, turn, history.length, settings.autoFullRefreshInterval, triggerInkRefresh]
  );

  // AI Turn Execution (local, zero internet, chunked off main render frame)
  const isAITurn =
    mode === 'ai' && outcome.status === 'playing' && turn !== humanSide;

  useEffect(() => {
    if (!isAITurn) {
      setIsAIThinking(false);
      return;
    }

    setIsAIThinking(true);
    const timer = window.setTimeout(() => {
      const aiMove = chooseAIMove(board, turn, difficulty);
      setIsAIThinking(false);
      if (aiMove) {
        commitMove(aiMove);
      }
    }, 60);

    return () => {
      window.clearTimeout(timer);
    };
  }, [isAITurn, board, turn, difficulty, commitMove]);

  const handleSquarePress = useCallback(
    (r: number, c: number) => {
      if (outcome.status !== 'playing' || isAIThinking || isAITurn) return;

      const clickedPiece = board[r][c];

      // If a piece is currently selected, check if tapping a legal destination
      if (selected) {
        if (selected.r === r && selected.c === c) {
          setSelected(null);
          return;
        }
        const legalMove = legalMovesForSelected.find((m) => m.to.r === r && m.to.c === c);
        if (legalMove) {
          commitMove(legalMove);
          return;
        }
      }

      // Otherwise select own piece
      if (clickedPiece && clickedPiece.side === turn) {
        setSelected({ r, c });
      } else {
        setSelected(null);
      }
    },
    [outcome.status, isAIThinking, isAITurn, board, selected, legalMovesForSelected, turn, commitMove]
  );

  const handleUndo = useCallback(() => {
    if (history.length === 0 || isAIThinking) return;

    // In AI mode, undo back to the human player's previous turn (2 plies if AI just moved, 1 if human just moved)
    let stepsToUndo = 1;
    if (mode === 'ai') {
      if (turn === humanSide && history.length >= 2) {
        stepsToUndo = 2;
      } else if (turn !== humanSide) {
        stepsToUndo = 1;
      } else if (history.length === 1 && humanSide === 'black') {
        // Cannot undo AI's opening move when human is Black without resetting
        return;
      }
    }

    const nextHistory = history.slice(0, history.length - stepsToUndo);
    const rebuiltBoard = createInitialBoard();
    const rebuiltLostRed: Piece[] = [];
    const rebuiltLostBlack: Piece[] = [];

    for (const entry of nextHistory) {
      const cap = applyMoveMut(rebuiltBoard, entry.move);
      if (cap) {
        if (cap.side === 'red') rebuiltLostRed.push(cap);
        else rebuiltLostBlack.push(cap);
      }
    }

    const nextTurn: Side = nextHistory.length % 2 === 0 ? 'red' : 'black';

    setBoard(rebuiltBoard);
    setTurn(nextTurn);
    setHistory(nextHistory);
    setLostByRed(rebuiltLostRed);
    setLostByBlack(rebuiltLostBlack);
    setSelected(null);
    setDismissedOutcomeBanner(false);
  }, [history, isAIThinking, mode, turn, humanSide]);

  const handleStartNewGame = useCallback(
    (nextMode: GameMode, nextDiff: AIDifficulty, nextHumanSide: Side) => {
      setBoard(createInitialBoard());
      setTurn('red');
      setMode(nextMode);
      setDifficulty(nextDiff);
      setHumanSide(nextHumanSide);
      setFlipped(nextMode === 'ai' && nextHumanSide === 'black');
      setHistory([]);
      setLostByRed([]);
      setLostByBlack([]);
      setSelected(null);
      setDismissedOutcomeBanner(false);
      setShowNewGame(false);
      triggerInkRefresh();
    },
    [triggerInkRefresh]
  );

  const handleUpdateSettings = useCallback((patch: Partial<GameSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const topSide: Side = flipped ? 'red' : 'black';
  const bottomSide: Side = flipped ? 'black' : 'red';

  const getPlayerLabel = (side: Side) => {
    const base = side === 'red' ? 'Red' : 'Black';
    if (mode === 'pvp') return base;
    return side === humanSide ? `${base} (You)` : `${base} (AI Lv.${difficulty})`;
  };

  const getLostPieces = (side: Side) => (side === 'red' ? lostByRed : lostByBlack);

  const canUndo =
    !isAIThinking &&
    (mode === 'pvp'
      ? history.length > 0
      : !(humanSide === 'black' && history.length <= 1) && history.length > 0);

  const renderPlayerBar = (side: Side, compact = false) => {
    const isTurn = outcome.status === 'playing' && turn === side;
    const inCheck = checkedSide === side;
    const thinkingHere = isAIThinking && turn === side;
    const lost = getLostPieces(side);

    return (
      <div
        className={`flex items-center justify-between gap-2 px-3 ${
          compact ? 'py-1.5 min-h-[42px]' : 'py-2.5 min-h-[52px]'
        } border`}
        style={{
          backgroundColor: boardTheme.surfaceHex,
          borderColor: boardTheme.borderHex,
          color: boardTheme.inkHex,
        }}
      >
        <div className="flex items-center gap-2 shrink-0">
          <span
            className="px-2 py-0.5 text-xs font-bold border whitespace-nowrap"
            style={
              isTurn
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
            {getPlayerLabel(side)}
          </span>
          {isTurn && (
            <span className="text-xs font-bold whitespace-nowrap">
              {thinkingHere ? 'Thinking...' : 'Turn'}
            </span>
          )}
          {inCheck && outcome.status === 'playing' && (
            <span
              className="px-1.5 py-0.5 text-xs font-bold border-2 whitespace-nowrap"
              style={{
                backgroundColor: boardTheme.invertedBgHex,
                color: boardTheme.invertedTextHex,
                borderColor: boardTheme.borderHex,
              }}
            >
              CHECK
            </span>
          )}
        </div>

        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className="text-xs font-bold shrink-0 whitespace-nowrap"
            style={{ color: boardTheme.mutedInkHex }}
          >
            Lost:
          </span>
          <CapturedStrip
            lostPieces={lost}
            boardTheme={boardTheme}
            pieceTheme={settings.pieceTheme}
            compact={compact}
          />
        </div>
      </div>
    );
  };

  const outcomeTitle = useMemo(() => {
    if (outcome.status === 'checkmate') {
      return `Checkmate · ${outcome.winner === 'red' ? 'Red' : 'Black'} Wins`;
    }
    if (outcome.status === 'stalemate') {
      return `Stalemate · ${outcome.winner === 'red' ? 'Red' : 'Black'} Wins`;
    }
    if (outcome.status === 'draw') {
      return 'Draw · Threefold Repetition';
    }
    return '';
  }, [outcome]);

  const btnStyle = {
    backgroundColor: boardTheme.surfaceHex,
    color: boardTheme.inkHex,
    borderColor: boardTheme.borderHex,
  };

  return (
    <div
      className="h-dvh w-screen overflow-hidden flex flex-col lg:flex-row"
      style={{
        backgroundColor: boardTheme.bgHex,
        color: boardTheme.inkHex,
      }}
    >
      {/* Portrait / Tablet Top Action Bar (hidden on lg desktop where side rail holds actions) */}
      <header
        className="lg:hidden flex items-center justify-between gap-2 px-2.5 py-1.5 border-b-2 shrink-0"
        style={{
          backgroundColor: boardTheme.surfaceHex,
          borderColor: boardTheme.borderHex,
        }}
      >
        <div className="flex items-center gap-2 min-w-0">
          <span className="text-sm font-bold tracking-tight whitespace-nowrap shrink-0">
            InkXiangqi
          </span>
          <span
            className="text-xs font-medium whitespace-nowrap truncate"
            style={{ color: boardTheme.mutedInkHex }}
          >
            · {mode === 'pvp' ? '2P Local' : `AI Lv.${difficulty}`}
          </span>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={install}
              className="min-h-[40px] px-2.5 border flex items-center gap-1 text-xs font-bold cursor-pointer whitespace-nowrap"
              style={btnStyle}
              title="Install Offline App"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">Install</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setShowNewGame(true)}
            className="min-h-[40px] px-2.5 border flex items-center gap-1 text-xs font-bold cursor-pointer whitespace-nowrap"
            style={btnStyle}
            title="New Match"
          >
            <SquarePlus className="w-4 h-4" />
            <span>New</span>
          </button>
          <button
            type="button"
            onClick={handleUndo}
            disabled={!canUndo}
            className="min-h-[40px] px-2.5 border flex items-center gap-1 text-xs font-bold cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed whitespace-nowrap"
            style={btnStyle}
            title="Undo Move"
          >
            <RotateCcw className="w-4 h-4" />
            <span className="hidden sm:inline">Undo</span>
          </button>
          <button
            type="button"
            onClick={() => setFlipped((f) => !f)}
            className="min-h-[40px] px-2.5 border flex items-center gap-1 text-xs font-bold cursor-pointer whitespace-nowrap"
            style={btnStyle}
            title="Flip Board"
          >
            <ArrowUpDown className="w-4 h-4" />
            <span className="hidden sm:inline">Flip</span>
          </button>
          <button
            type="button"
            onClick={triggerInkRefresh}
            className="min-h-[40px] px-2.5 border flex items-center gap-1 text-xs font-bold cursor-pointer whitespace-nowrap"
            style={btnStyle}
            title="Full E-Ink Screen Refresh (Clears Ghosting)"
          >
            <RefreshCw className="w-4 h-4" />
            <span className="hidden sm:inline">Refresh</span>
          </button>
          <button
            type="button"
            onClick={() => setShowSettings(true)}
            className="min-h-[40px] min-w-[40px] px-2 border flex items-center justify-center text-xs font-bold cursor-pointer"
            style={btnStyle}
            aria-label="Settings"
            title="Board & Piece Themes"
          >
            <SettingsIcon className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Main Board Column (fills screen on Portrait tablets like Boox Note 10.3) */}
      <main className="flex-1 min-h-0 flex flex-col justify-between">
        {/* Top Player Lost-Pieces Bar (Portrait / Tablet) */}
        <div className="lg:hidden px-2 pt-1.5 shrink-0">{renderPlayerBar(topSide, true)}</div>

        {/* Full-Screen Xiangqi Board */}
        <div className="relative flex-1 min-h-0 p-1 sm:p-2 lg:p-3 flex items-center justify-center">
          <XiangqiBoard
            board={board}
            boardTheme={boardTheme}
            pieceTheme={settings.pieceTheme}
            flipped={flipped}
            faceToFaceRotate={settings.faceToFaceRotate}
            selected={selected}
            legalMovesForSelected={legalMovesForSelected}
            lastMove={lastMove}
            checkedSide={checkedSide}
            showLegalMoves={settings.showLegalMoves}
            showLastMove={settings.showLastMove}
            showCoordinates={settings.showCoordinates}
            showSubLabels={settings.showSubLabels}
            disabled={outcome.status !== 'playing' || isAIThinking || isAITurn}
            onSquarePress={handleSquarePress}
          />

          {/* Game Over Crisp E-Ink Overlay */}
          {outcome.status !== 'playing' && !dismissedOutcomeBanner && (
            <div
              className="absolute inset-x-4 sm:inset-x-auto sm:min-w-[340px] top-1/2 -translate-y-1/2 p-5 border-4 flex flex-col items-center gap-4 text-center z-20"
              style={{
                backgroundColor: boardTheme.surfaceHex,
                borderColor: boardTheme.borderHex,
                color: boardTheme.inkHex,
              }}
              role="alertdialog"
              aria-label="Game Over"
            >
              <div className="space-y-1">
                <div className="text-xl font-bold tracking-tight">{outcomeTitle}</div>
                <div className="text-xs font-medium" style={{ color: boardTheme.mutedInkHex }}>
                  {history.length} total moves · Red lost {lostByRed.length} · Black lost{' '}
                  {lostByBlack.length}
                </div>
              </div>
              <div className="flex flex-wrap items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => handleStartNewGame(mode, difficulty, humanSide)}
                  className="px-4 py-2.5 text-sm font-bold border-2 cursor-pointer min-h-[44px]"
                  style={{
                    backgroundColor: boardTheme.invertedBgHex,
                    color: boardTheme.invertedTextHex,
                    borderColor: boardTheme.borderHex,
                  }}
                >
                  Play Again
                </button>
                {canUndo && (
                  <button
                    type="button"
                    onClick={handleUndo}
                    className="px-4 py-2.5 text-sm font-bold border-2 cursor-pointer min-h-[44px]"
                    style={btnStyle}
                  >
                    Undo Move
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => setDismissedOutcomeBanner(true)}
                  className="px-4 py-2.5 text-sm font-bold border-2 cursor-pointer min-h-[44px]"
                  style={btnStyle}
                >
                  View Board
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Bottom Player Lost-Pieces Bar (Portrait / Tablet) */}
        <div className="lg:hidden px-2 pb-1.5 shrink-0">{renderPlayerBar(bottomSide, true)}</div>
      </main>

      {/* Desktop / Wide Landscape Side Rail */}
      <aside
        className="hidden lg:flex lg:w-88 xl:w-96 border-l-2 flex-col justify-between p-4 gap-4 shrink-0"
        style={{
          backgroundColor: boardTheme.surfaceHex,
          borderColor: boardTheme.borderHex,
        }}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between border-b-2 pb-3" style={{ borderColor: boardTheme.borderHex }}>
            <div>
              <h1 className="text-xl font-bold tracking-tight">InkXiangqi</h1>
              <div className="text-xs font-medium" style={{ color: boardTheme.mutedInkHex }}>
                {mode === 'pvp' ? '2 Players · Local Device' : `Offline AI · Level ${difficulty}`}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setShowSettings(true)}
              className="min-h-[44px] min-w-[44px] border-2 flex items-center justify-center cursor-pointer"
              style={btnStyle}
              aria-label="Settings"
              title="Board & Piece Themes"
            >
              <SettingsIcon className="w-5 h-5" />
            </button>
          </div>

          {/* Top Player Status & Lost Pieces */}
          {renderPlayerBar(topSide, false)}

          {/* Match Outcome or Move Log */}
          <div
            className="border p-3 space-y-2"
            style={{ borderColor: boardTheme.borderHex }}
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold">
                {outcome.status !== 'playing' ? outcomeTitle : `Match Log · Move ${history.length}`}
              </span>
              {lastMove && (
                <span className="text-xs font-bold tabular-nums">
                  {history[history.length - 1].notation}
                </span>
              )}
            </div>
            <div
              className="max-h-44 overflow-y-auto grid grid-cols-2 gap-x-3 gap-y-1 text-xs tabular-nums pt-1 border-t"
              style={{ borderColor: boardTheme.borderHex }}
            >
              {history.length === 0 ? (
                <span className="col-span-2 py-2" style={{ color: boardTheme.mutedInkHex }}>
                  Red moves first. Tap any Red piece to begin.
                </span>
              ) : (
                history.slice(-16).map((entry, idx) => {
                  const moveNumber = Math.max(1, history.length - 15) + idx;
                  return (
                    <div key={`${moveNumber}-${entry.notation}`} className="truncate">
                      <span style={{ color: boardTheme.mutedInkHex }}>{moveNumber}.</span>{' '}
                      <span className="font-bold">{entry.notation}</span>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Bottom Player Status & Lost Pieces */}
          {renderPlayerBar(bottomSide, false)}
        </div>

        {/* Action Controls */}
        <div className="space-y-2">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setShowNewGame(true)}
              className="min-h-[46px] px-3 border-2 flex items-center justify-center gap-2 text-sm font-bold cursor-pointer"
              style={{
                backgroundColor: boardTheme.invertedBgHex,
                color: boardTheme.invertedTextHex,
                borderColor: boardTheme.borderHex,
              }}
            >
              <SquarePlus className="w-4 h-4" />
              New Match
            </button>
            <button
              type="button"
              onClick={handleUndo}
              disabled={!canUndo}
              className="min-h-[46px] px-3 border-2 flex items-center justify-center gap-2 text-sm font-bold cursor-pointer disabled:opacity-35 disabled:cursor-not-allowed"
              style={btnStyle}
            >
              <RotateCcw className="w-4 h-4" />
              Undo
            </button>
            <button
              type="button"
              onClick={() => setFlipped((f) => !f)}
              className="min-h-[46px] px-3 border-2 flex items-center justify-center gap-2 text-sm font-bold cursor-pointer"
              style={btnStyle}
            >
              <ArrowUpDown className="w-4 h-4" />
              Flip Board
            </button>
            <button
              type="button"
              onClick={triggerInkRefresh}
              className="min-h-[46px] px-3 border-2 flex items-center justify-center gap-2 text-sm font-bold cursor-pointer"
              style={btnStyle}
              title="Clear E-Ink ghosting with a full screen flash"
            >
              <RefreshCw className="w-4 h-4" />
              Refresh Ink
            </button>
          </div>

          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={install}
              className="w-full min-h-[44px] px-3 border-2 flex items-center justify-center gap-2 text-sm font-bold cursor-pointer"
              style={btnStyle}
            >
              <Download className="w-4 h-4" />
              Install Offline App
            </button>
          )}
        </div>
      </aside>

      {/* Modals */}
      {showSettings && (
        <SettingsModal
          settings={settings}
          boardTheme={boardTheme}
          isInstallable={isInstallable}
          isIOS={isIOS}
          isInstalled={isInstalled}
          onInstallApp={install}
          onUpdateSettings={handleUpdateSettings}
          onClose={() => setShowSettings(false)}
        />
      )}

      {showNewGame && (
        <NewGameModal
          currentMode={mode}
          currentDifficulty={difficulty}
          currentHumanSide={humanSide}
          boardTheme={boardTheme}
          onStartGame={handleStartNewGame}
          onClose={() => setShowNewGame(false)}
        />
      )}

      {/* E-Ink Full-Screen Anti-Ghosting Refresh Overlay */}
      {refreshFlash !== 'none' && (
        <div
          className="fixed inset-0 z-[100] pointer-events-none"
          style={{
            backgroundColor: refreshFlash === 'black' ? '#000000' : '#FFFFFF',
          }}
          aria-hidden="true"
        />
      )}
    </div>
  );
}
