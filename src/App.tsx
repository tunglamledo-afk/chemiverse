import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, Volume2, VolumeX } from 'lucide-react';
import { AmbientChemBackdrop, ChemHeroShowcase } from './components/ChemDecoration.tsx';
import { CompoundMode } from './components/CompoundMode.tsx';
import { EntryCard } from './components/EntryCard.tsx';
import { LeaderboardCard } from './components/LeaderboardCard.tsx';
import { LobbyView } from './components/LobbyView.tsx';
import { MineMode } from './components/MineMode.tsx';
import { PasscodeModal } from './components/Modals.tsx';
import { OverallRatingCard } from './components/OverallRatingCard.tsx';
import { ReflexMode } from './components/ReflexMode.tsx';
import { ResultModal } from './components/ResultModal.tsx';
import { ALLOWED_CLASSES } from './data/chemistryData.ts';
import type {
  GameMode,
  LeaderboardTab,
  PersistedState,
  RunResultSummary,
  SessionUser,
} from './types/game.ts';
import {
  applyReviewUpdate,
  applyScoreUpdate,
  createEmptyState,
  getLeaderboardEntries,
  getPlayerModeBest,
  getPlayerReview,
  getPlayerTotalScore,
  hasPlayerReviewed,
  isPlayerBanned,
  isTenTinClass,
  makePlayerKey,
} from './utils/gameLogic.ts';
import {
  mergeLegacyReviewsToFirestore,
  resetArenaInFirestore,
  savePlayerScoreToFirestore,
  saveReviewToFirestore,
  subscribeChemiverseState,
} from './utils/firebaseStore.ts';
import { isSoundMuted, playClickFx, playWrongFx, setSoundMuted } from './utils/soundFx.ts';
import {
  checkLocalStorageWritable,
  clearLastPlayer,
  getInitialFallbackState,
  getTenTinLocalReviewRating,
  loadLastPlayer,
  loadLocalStateBackup,
  loadTenTinBest,
  markLegacyReviewsCleared,
  readLegacyReviewsIfPending,
  saveLastPlayer,
  saveLocalStateBackup,
  saveTenTinBest,
  saveTenTinLocalReviewRating,
} from './utils/storage.ts';

type ActivePage = 'play' | 'leaderboard' | 'rating';
type GameScreen = 'lobby' | GameMode;

export default function App() {
  const [appState, setAppState] = useState<PersistedState>(() => getInitialFallbackState());
  const [activePage, setActivePage] = useState<ActivePage>('play');
  const [activeTab, setActiveTab] = useState<LeaderboardTab>('total');
  const [storageBlocked, setStorageBlocked] = useState<boolean>(() => !checkLocalStorageWritable());
  const [muted, setMuted] = useState<boolean>(() => isSoundMuted());

  const initialLastPlayer = useMemo(() => loadLastPlayer(), []);
  const [prefillName, setPrefillName] = useState(initialLastPlayer?.name ?? '');
  const [prefillClass, setPrefillClass] = useState(initialLastPlayer?.className ?? '');

  const [sessionUser, setSessionUser] = useState<SessionUser | null>(() => {
    if (typeof window !== 'undefined' && new URLSearchParams(window.location.search).get('autostart') === '1') {
      return { name: 'Học Sinh Demo', className: '10 Hóa' };
    }
    return null;
  });
  const [entryError, setEntryError] = useState<string | null>(null);

  const [gameScreen, setGameScreen] = useState<GameScreen>('lobby');
  const [runCounter, setRunCounter] = useState(0);
  const [resultSummary, setResultSummary] = useState<RunResultSummary | null>(null);
  const [showResetModal, setShowResetModal] = useState(false);
  const [tenTinVersion, setTenTinVersion] = useState(0);

  const nameInputRef = useRef<HTMLInputElement | null>(null);

  const stateRef = useRef(appState);
  stateRef.current = appState;
  const epochRef = useRef(1);
  const legacyMergedRef = useRef(false);
  const [fatalError, setFatalError] = useState<Error | null>(null);

  if (fatalError) {
    throw fatalError;
  }

  const commitState = useCallback((next: PersistedState) => {
    stateRef.current = next;
    setAppState(next);
    const savedOk = saveLocalStateBackup(next);
    if (!savedOk) {
      setStorageBlocked(true);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = subscribeChemiverseState(
      (firestoreState, nextEpoch) => {
        epochRef.current = nextEpoch;
        commitState(firestoreState);

        if (!legacyMergedRef.current) {
          legacyMergedRef.current = true;
          const legacyReviews = readLegacyReviewsIfPending();
          if (legacyReviews.length > 0 && nextEpoch === 1) {
            void mergeLegacyReviewsToFirestore(nextEpoch, legacyReviews)
              .then(() => markLegacyReviewsCleared())
              .catch(() => {
                // Keep pending if offline
              });
          } else if (legacyReviews.length > 0) {
            markLegacyReviewsCleared();
          }
        }
      },
      (syncErr) => {
        const msg = syncErr instanceof Error ? syncErr.message : String(syncErr);
        if (msg.includes('Missing or insufficient permissions')) {
          setFatalError(syncErr instanceof Error ? syncErr : new Error(msg));
        }
      }
    );

    const handleStorageSync = () => {
      const local = loadLocalStateBackup();
      if (local) {
        stateRef.current = local;
        setAppState(local);
      }
    };

    window.addEventListener('storage', handleStorageSync);
    return () => {
      unsubscribe();
      window.removeEventListener('storage', handleStorageSync);
    };
  }, [commitState]);

  const currentPlayerKey = useMemo(() => {
    if (!sessionUser) return null;
    if (isTenTinClass(sessionUser.className)) return null;
    return makePlayerKey(sessionUser.name, sessionUser.className);
  }, [sessionUser]);

  const currentPlayerRecord = useMemo(() => {
    if (!currentPlayerKey) return undefined;
    return appState.players[currentPlayerKey];
  }, [appState.players, currentPlayerKey]);

  const isTenTin = useMemo(() => {
    if (!sessionUser) return false;
    return isTenTinClass(sessionUser.className);
  }, [sessionUser]);

  const modeBests = useMemo(() => {
    if (!sessionUser) {
      return { compound: 0, mine: 0, reflex: 0 };
    }
    if (isTenTin) {
      const localBest = loadTenTinBest(sessionUser.name, sessionUser.className);
      return {
        compound: localBest.compound ?? 0,
        mine: localBest.mine ?? 0,
        reflex: localBest.reflex ?? 0,
      };
    }
    return {
      compound: getPlayerModeBest(currentPlayerRecord, 'compound'),
      mine: getPlayerModeBest(currentPlayerRecord, 'mine'),
      reflex: getPlayerModeBest(currentPlayerRecord, 'reflex'),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [sessionUser, isTenTin, currentPlayerRecord, tenTinVersion]);

  const totalPersonalScore = useMemo(() => {
    if (!sessionUser) return 0;
    if (isTenTin) {
      return modeBests.compound + modeBests.mine + modeBests.reflex;
    }
    return getPlayerTotalScore(currentPlayerRecord);
  }, [sessionUser, isTenTin, modeBests, currentPlayerRecord]);

  const handleToggleSound = () => {
    const next = !muted;
    setSoundMuted(next);
    setMuted(next);
    if (!next) playClickFx();
  };

  const handleEnter = (rawName: string, rawClass: string) => {
    setEntryError(null);
    const trimmedName = rawName.trim();
    const trimmedClass = rawClass.trim();

    if (!trimmedName || !trimmedClass) {
      playWrongFx();
      setEntryError('Vui lòng nhập đầy đủ Tên và chọn Lớp.');
      return;
    }

    if (!ALLOWED_CLASSES.includes(trimmedClass as (typeof ALLOWED_CLASSES)[number])) {
      playWrongFx();
      setEntryError('Vui lòng chọn lớp hợp lệ trong danh sách.');
      return;
    }

    if (isPlayerBanned(trimmedName, appState.banned)) {
      playWrongFx();
      setEntryError('Tài khoản/tên này hiện đang bị hạn chế tham gia.');
      return;
    }

    const existingRec = !isTenTinClass(trimmedClass)
      ? appState.players[makePlayerKey(trimmedName, trimmedClass)]
      : undefined;
    const displayName = existingRec?.name ?? trimmedName;
    const displayClass = existingRec?.className ?? trimmedClass;

    const saved = saveLastPlayer({ name: displayName, className: displayClass });
    if (!saved) setStorageBlocked(true);

    playClickFx();
    setPrefillName(displayName);
    setPrefillClass(displayClass);
    setSessionUser({ name: displayName, className: displayClass });
    setGameScreen('lobby');
    setActivePage('play');
    setResultSummary(null);
  };

  const handleChangePlayer = () => {
    playClickFx();
    clearLastPlayer();
    setPrefillName('');
    setPrefillClass('');
    setSessionUser(null);
    setGameScreen('lobby');
    setActivePage('play');
    setResultSummary(null);
    setEntryError(null);
    window.setTimeout(() => {
      nameInputRef.current?.focus();
    }, 40);
  };

  const handleSwitchPage = (page: ActivePage) => {
    playClickFx();
    setResultSummary(null);
    if (page === 'play') {
      if (sessionUser) {
        setGameScreen('lobby');
      } else {
        window.setTimeout(() => {
          nameInputRef.current?.focus();
        }, 40);
      }
    } else if (gameScreen !== 'lobby') {
      setGameScreen('lobby');
    }
    setActivePage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleStartMode = (mode: GameMode) => {
    if (!sessionUser) return;
    setResultSummary(null);
    setRunCounter((c) => c + 1);
    setActivePage('play');
    setGameScreen(mode);
  };

  const handleBackToLobby = () => {
    playClickFx();
    setResultSummary(null);
    setActivePage('play');
    setGameScreen('lobby');
  };

  const handleModeComplete = useCallback(
    async (mode: GameMode, runScore: number) => {
      if (!sessionUser) return;
      if (isPlayerBanned(sessionUser.name, stateRef.current.banned)) return;

      const excluded = isTenTinClass(sessionUser.className);
      if (excluded) {
        const localRes = saveTenTinBest(sessionUser.name, sessionUser.className, mode, runScore);
        if (!localRes.saved) setStorageBlocked(true);
        setTenTinVersion((v) => v + 1);
        setResultSummary({
          mode,
          runScore,
          previousBest: localRes.previousBest,
          bestScore: localRes.bestScore,
          isNewRecord: localRes.isNewRecord,
          rank: null,
          totalPlayersInMode: 0,
          isTenTin: true,
          storageFailed: !localRes.saved || storageBlocked,
        });
        return;
      }

      let nextState = stateRef.current;
      let previousBest = getPlayerModeBest(
        nextState.players[makePlayerKey(sessionUser.name, sessionUser.className)],
        mode
      );
      let bestScore = Math.max(previousBest, runScore);
      let isNewRecord = runScore > 0 && runScore > previousBest;
      let saveFailed = !checkLocalStorageWritable();

      try {
        const remoteResult = await savePlayerScoreToFirestore(epochRef.current, {
          name: sessionUser.name,
          className: sessionUser.className,
          mode,
          score: runScore,
        });
        isNewRecord = remoteResult.isNewRecord;
        previousBest = remoteResult.previousBest;
        bestScore = remoteResult.bestScore;

        const localOptimistic = applyScoreUpdate(stateRef.current, {
          name: sessionUser.name,
          className: sessionUser.className,
          mode,
          score: runScore,
          now: Date.now(),
        });
        nextState = localOptimistic.nextState;
        commitState(nextState);
      } catch (err) {
        const msg = err instanceof Error ? err.message : String(err);
        if (msg.includes('Missing or insufficient permissions')) {
          setFatalError(err instanceof Error ? err : new Error(msg));
          return;
        }
        const latestLocal = loadLocalStateBackup() ?? stateRef.current;
        const localResult = applyScoreUpdate(latestLocal, {
          name: sessionUser.name,
          className: sessionUser.className,
          mode,
          score: runScore,
          now: Date.now(),
        });
        nextState = localResult.nextState;
        isNewRecord = localResult.isNewRecord;
        previousBest = localResult.previousBest;
        bestScore = localResult.bestScore;
        const localSaved = saveLocalStateBackup(nextState);
        if (!localSaved) saveFailed = true;
        stateRef.current = nextState;
        setAppState(nextState);
      }

      if (saveFailed) setStorageBlocked(true);

      const modeBoard = getLeaderboardEntries(nextState, mode);
      const key = makePlayerKey(sessionUser.name, sessionUser.className);
      const found = modeBoard.find((entry) => entry.key === key);

      setResultSummary({
        mode,
        runScore,
        previousBest,
        bestScore,
        isNewRecord,
        rank: found ? found.rank : null,
        totalPlayersInMode: modeBoard.length,
        isTenTin: false,
        storageFailed: saveFailed,
      });
    },
    [commitState, sessionUser, storageBlocked]
  );

  const existingPlayerRating = useMemo(() => {
    void tenTinVersion;
    if (!sessionUser) return null;
    if (isTenTinClass(sessionUser.className)) {
      return getTenTinLocalReviewRating(sessionUser.name, sessionUser.className);
    }
    return getPlayerReview(appState, sessionUser.name, sessionUser.className)?.rating ?? null;
  }, [appState, sessionUser, tenTinVersion]);

  const handleSubmitReview = async (mode: GameMode, rating: number, comment: string) => {
    if (!sessionUser) return;
    if (isTenTinClass(sessionUser.className)) {
      if (getTenTinLocalReviewRating(sessionUser.name, sessionUser.className) !== null) {
        return;
      }
      saveTenTinLocalReviewRating(sessionUser.name, sessionUser.className, rating);
      setTenTinVersion((v) => v + 1);
      return;
    }

    if (hasPlayerReviewed(stateRef.current, sessionUser.name, sessionUser.className)) {
      return;
    }

    try {
      const remoteRes = await saveReviewToFirestore(epochRef.current, {
        name: sessionUser.name,
        className: sessionUser.className,
        mode,
        rating,
        comment,
      });
      if (remoteRes.alreadyReviewed) {
        return;
      }
      const localRes = applyReviewUpdate(stateRef.current, {
        name: sessionUser.name,
        className: sessionUser.className,
        mode,
        rating,
        comment,
        now: Date.now(),
      });
      commitState(localRes.nextState);
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('Missing or insufficient permissions')) {
        setFatalError(err instanceof Error ? err : new Error(msg));
        return;
      }
      const latest = loadLocalStateBackup() ?? stateRef.current;
      const localRes = applyReviewUpdate(latest, {
        name: sessionUser.name,
        className: sessionUser.className,
        mode,
        rating,
        comment,
        now: Date.now(),
      });
      commitState(localRes.nextState);
    }
  };

  const handleResetAll = async (passcode: string): Promise<{ ok: boolean; error?: string }> => {
    try {
      const res = await resetArenaInFirestore(epochRef.current, passcode);
      if (!res.ok) {
        return { ok: false, error: res.error ?? 'Mật mã không đúng.' };
      }
      if (res.nextEpoch) {
        epochRef.current = res.nextEpoch;
      }
      markLegacyReviewsCleared();
      commitState(createEmptyState());
      setResultSummary(null);
      return { ok: true };
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('Missing or insufficient permissions')) {
        return { ok: false, error: 'Mật mã không đúng hoặc bị từ chối quyền.' };
      }
      return { ok: false, error: 'Không thể kết nối Firebase để reset.' };
    }
  };

  return (
    <div className="relative min-h-screen flex flex-col px-3 sm:px-6 py-4 sm:py-5">
      <AmbientChemBackdrop />

      <div className="relative z-10 w-full max-w-[1200px] mx-auto flex-1 flex flex-col">
        {/* Top Navigation Bar matching reference layout */}
        <header className="flex flex-col md:flex-row md:items-center md:justify-between gap-2.5 pb-4 mb-6 sm:mb-7 border-b border-slate-800/80">
          <div className="flex items-center justify-between gap-3 min-w-0">
            <button
              type="button"
              onClick={() => handleSwitchPage('play')}
              className="flex items-center gap-2.5 min-w-0 text-left cursor-pointer group"
            >
              <div
                aria-hidden="true"
                className="w-8 h-8 rounded-lg bg-gradient-to-br from-[#2dd4bf] via-[#38bdf8] to-[#6366f1] flex items-center justify-center shrink-0 shadow-sm group-hover:scale-105 transition-transform"
              >
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="#04101a" strokeWidth="1.9">
                  <ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(45 12 12)" />
                  <ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-45 12 12)" />
                  <circle cx="12" cy="12" r="1.6" fill="#04101a" stroke="none" />
                </svg>
              </div>
              <div className="flex items-center gap-1.5 text-sm sm:text-base font-bold truncate">
                <span className="text-white">Chemiverse</span>
                <span className="text-[#34d399] font-semibold truncate">/ Đấu trường Hóa học</span>
              </div>
            </button>

            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={muted ? 'Bật âm thanh hiệu ứng' : 'Tắt âm thanh hiệu ứng'}
              title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              className="md:hidden min-w-[42px] min-h-[42px] rounded-xl bg-[#0d1c2e] border border-[#1e334d] text-slate-300 hover:text-teal-300 flex items-center justify-center shrink-0 cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </div>

          <nav aria-label="Điều hướng chính" className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleSwitchPage('play')}
              aria-current={activePage === 'play' ? 'page' : undefined}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activePage === 'play'
                  ? 'bg-teal-400/15 border-teal-400/70 text-teal-200'
                  : 'bg-[#0d1c2e] hover:bg-[#132840] border-[#1e334d] hover:border-teal-400/50 text-slate-200'
              }`}
            >
              Chọn chế độ
            </button>
            <button
              type="button"
              onClick={() => handleSwitchPage('leaderboard')}
              aria-current={activePage === 'leaderboard' ? 'page' : undefined}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activePage === 'leaderboard'
                  ? 'bg-teal-400/15 border-teal-400/70 text-teal-200'
                  : 'bg-[#0d1c2e] hover:bg-[#132840] border-[#1e334d] hover:border-teal-400/50 text-slate-200'
              }`}
            >
              Bảng xếp hạng
            </button>
            <button
              type="button"
              onClick={() => handleSwitchPage('rating')}
              aria-current={activePage === 'rating' ? 'page' : undefined}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-medium whitespace-nowrap transition-colors cursor-pointer ${
                activePage === 'rating'
                  ? 'bg-teal-400/15 border-teal-400/70 text-teal-200'
                  : 'bg-[#0d1c2e] hover:bg-[#132840] border-[#1e334d] hover:border-teal-400/50 text-slate-200'
              }`}
            >
              Đánh giá
            </button>
            <button
              type="button"
              onClick={handleChangePlayer}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0d1c2e] hover:bg-[#132840] border border-[#1e334d] hover:border-teal-400/50 text-xs sm:text-sm font-medium text-slate-200 whitespace-nowrap transition-colors cursor-pointer"
            >
              Đổi người chơi
            </button>
            <button
              type="button"
              onClick={handleToggleSound}
              aria-label={muted ? 'Bật âm thanh hiệu ứng' : 'Tắt âm thanh hiệu ứng'}
              title={muted ? 'Bật âm thanh' : 'Tắt âm thanh'}
              className="hidden md:flex min-w-[42px] min-h-[42px] rounded-xl bg-[#0d1c2e] hover:bg-[#132840] border border-[#1e334d] hover:border-teal-400/50 text-slate-300 hover:text-teal-300 items-center justify-center shrink-0 transition-colors cursor-pointer"
            >
              {muted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
            </button>
          </nav>
        </header>

        {storageBlocked && (
          <div className="mb-4 rounded-xl bg-amber-500/12 border border-amber-400/35 px-4 py-2 text-xs sm:text-sm text-amber-200">
            Không thể lưu điểm trên thiết bị này
          </div>
        )}

        <main className="flex-1">
          {/* PAGE 1: PLAY (Entry Portal or Game Arena) */}
          {activePage === 'play' && (
            <div className="animate-row-in">
              {!sessionUser ? (
                <div className="grid grid-cols-1 lg:grid-cols-[1.02fr_0.98fr] gap-6 sm:gap-8 items-center">
                  <EntryCard
                    initialName={prefillName}
                    initialClass={prefillClass}
                    errorMessage={entryError}
                    nameInputRef={nameInputRef}
                    onEnter={handleEnter}
                  />
                  <ChemHeroShowcase />
                </div>
              ) : (
                <section className="max-w-[920px] mx-auto bg-[#0c1a2a]/90 border border-[#1d324a] rounded-2xl p-4 sm:p-6 shadow-[0_16px_40px_rgba(0,0,0,0.35)]">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
                    <h2 className="text-base sm:text-xl font-bold text-slate-50 truncate max-w-full">
                      {sessionUser.name} ({sessionUser.className})
                    </h2>
                    <div className="flex flex-wrap items-center gap-2">
                      {gameScreen !== 'lobby' && (
                        <button
                          type="button"
                          onClick={handleBackToLobby}
                          className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#16273d] hover:bg-[#1f3552] border border-[#1e354f] text-slate-100 text-xs sm:text-sm font-semibold cursor-pointer"
                        >
                          Chọn chế độ
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={handleChangePlayer}
                        className="min-h-[40px] px-3 py-1.5 rounded-xl bg-[#16273d] hover:bg-[#1f3552] border border-[#1e354f] text-slate-100 text-xs sm:text-sm font-semibold cursor-pointer"
                      >
                        Đổi người chơi
                      </button>
                    </div>
                  </div>

                  {gameScreen === 'lobby' ? (
                    <LobbyView
                      totalScore={totalPersonalScore}
                      modeBests={modeBests}
                      isTenTin={isTenTin}
                      onStartMode={handleStartMode}
                    />
                  ) : gameScreen === 'compound' ? (
                    <CompoundMode
                      key={`compound-${runCounter}`}
                      onComplete={(score) => {
                        void handleModeComplete('compound', score);
                      }}
                    />
                  ) : gameScreen === 'mine' ? (
                    <MineMode
                      key={`mine-${runCounter}`}
                      onComplete={(score) => {
                        void handleModeComplete('mine', score);
                      }}
                    />
                  ) : (
                    <ReflexMode
                      key={`reflex-${runCounter}`}
                      onComplete={(score) => {
                        void handleModeComplete('reflex', score);
                      }}
                    />
                  )}
                </section>
              )}
            </div>
          )}

          {/* PAGE 2: DEDICATED LEADERBOARD PAGE */}
          {activePage === 'leaderboard' && (
            <div className="max-w-[820px] mx-auto animate-row-in">
              <div className="mb-3.5">
                <button
                  type="button"
                  onClick={() => handleSwitchPage('play')}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0d1c2e] hover:bg-[#132840] border border-[#1e334d] text-xs sm:text-sm font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{sessionUser ? 'Quay lại chọn chế độ' : 'Quay lại cổng vào'}</span>
                </button>
              </div>

              <LeaderboardCard
                state={appState}
                activeTab={activeTab}
                onTabChange={(tab) => {
                  playClickFx();
                  setActiveTab(tab);
                }}
                currentPlayerKey={currentPlayerKey}
                onOpenReset={() => {
                  playClickFx();
                  setShowResetModal(true);
                }}
              />
            </div>
          )}

          {/* PAGE 3: DEDICATED OVERALL RATING PAGE */}
          {activePage === 'rating' && (
            <div className="max-w-[680px] mx-auto animate-row-in">
              <div className="mb-3.5">
                <button
                  type="button"
                  onClick={() => handleSwitchPage('play')}
                  className="min-h-[42px] px-3.5 py-2 rounded-xl bg-[#0d1c2e] hover:bg-[#132840] border border-[#1e334d] text-xs sm:text-sm font-semibold text-slate-200 inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <ArrowLeft className="w-4 h-4" />
                  <span>{sessionUser ? 'Quay lại chọn chế độ' : 'Quay lại cổng vào'}</span>
                </button>
              </div>

              <OverallRatingCard
                state={appState}
                onOpenReset={() => {
                  playClickFx();
                  setShowResetModal(true);
                }}
              />
            </div>
          )}
        </main>

        <footer className="mt-10 pt-4 border-t border-slate-800/60 text-center text-xs sm:text-sm text-slate-400">
          Chemiverse · Học hóa qua từng thử thách
        </footer>
      </div>

      {resultSummary && (
        <ResultModal
          summary={resultSummary}
          existingRating={existingPlayerRating}
          onSubmitReview={handleSubmitReview}
          onReplay={() => handleStartMode(resultSummary.mode)}
          onBackToLobby={handleBackToLobby}
        />
      )}

      {showResetModal && (
        <PasscodeModal
          title="Reset Bảng xếp hạng & Đánh giá"
          description="Nhập mật mã để xóa toàn bộ bảng xếp hạng và dữ liệu đánh giá."
          submitLabel="Xác nhận Reset"
          confirmTone="danger"
          onSubmit={handleResetAll}
          onClose={() => setShowResetModal(false)}
        />
      )}
    </div>
  );
}
