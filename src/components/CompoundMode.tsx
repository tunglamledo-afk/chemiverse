import { useEffect, useRef, useState } from 'react';
import { COMPOUNDS, type CompoundItem } from '../data/chemistryData.ts';
import { checkCompoundRecipe, shuffleArray } from '../utils/gameLogic.ts';
import { playClickFx, playCorrectFx, playWrongFx } from '../utils/soundFx.ts';

interface CompoundModeProps {
  onComplete: (finalScore: number) => void;
}

interface ActiveCompoundRound {
  item: CompoundItem;
  shuffledPool: string[];
}

function buildCompoundRound(item: CompoundItem): ActiveCompoundRound {
  return {
    item,
    shuffledPool: shuffleArray(item.pool),
  };
}

export function CompoundMode({ onComplete }: CompoundModeProps) {
  const [timeLeft, setTimeLeft] = useState(60);
  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);

  const deckRef = useRef<CompoundItem[]>(shuffleArray(COMPOUNDS));
  const deckIdxRef = useRef<number>(0);

  const [activeRound, setActiveRound] = useState<ActiveCompoundRound>(() =>
    buildCompoundRound(deckRef.current[0])
  );
  const target = activeRound.item;

  const [selectedAtoms, setSelectedAtoms] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);
  const [isTransitioning, setIsTransitioning] = useState(false);

  const [shakeTick, setShakeTick] = useState(0);
  const [popTick, setPopTick] = useState(0);
  const [floatingDelta, setFloatingDelta] = useState<{ id: number; text: string } | null>(null);

  const scoreRef = useRef(0);
  const finishedRef = useRef(false);
  const transitionTimerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(intervalId);
          if (!finishedRef.current) {
            finishedRef.current = true;
            if (transitionTimerRef.current !== null) {
              window.clearTimeout(transitionTimerRef.current);
              transitionTimerRef.current = null;
            }
            window.setTimeout(() => onCompleteRef.current(scoreRef.current), 0);
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => {
      window.clearInterval(intervalId);
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
        transitionTimerRef.current = null;
      }
    };
  }, []);

  const advanceCompoundRound = (prevName: string) => {
    const nextIdx = deckIdxRef.current + 1;
    if (nextIdx < deckRef.current.length) {
      deckIdxRef.current = nextIdx;
      setActiveRound(buildCompoundRound(deckRef.current[nextIdx]));
      return;
    }

    // All 28 unique compounds solved in one run: reshuffle avoiding immediate repeat
    const reshuffled = shuffleArray(COMPOUNDS);
    if (reshuffled.length > 1 && reshuffled[0].name === prevName) {
      const swapIdx = 1 + Math.floor(Math.random() * (reshuffled.length - 1));
      [reshuffled[0], reshuffled[swapIdx]] = [reshuffled[swapIdx], reshuffled[0]];
    }
    deckRef.current = reshuffled;
    deckIdxRef.current = 0;
    setActiveRound(buildCompoundRound(reshuffled[0]));
  };

  const handleAddAtom = (sym: string) => {
    if (finishedRef.current || isTransitioning) return;
    if (selectedAtoms.length >= 10) return;
    playClickFx();
    setSelectedAtoms((prev) => [...prev, sym]);
  };

  const handleRemoveAtomAt = (index: number) => {
    if (finishedRef.current || isTransitioning) return;
    playClickFx();
    setSelectedAtoms((prev) => prev.filter((_, i) => i !== index));
  };

  const handleClear = () => {
    if (finishedRef.current || isTransitioning) return;
    playClickFx();
    setSelectedAtoms([]);
    setFeedback(null);
  };

  const handleSubmit = () => {
    if (finishedRef.current || isTransitioning || timeLeft <= 0) return;

    if (checkCompoundRecipe(target.atoms, selectedAtoms)) {
      const nextCombo = combo + 1;
      const bonus = Math.min(nextCombo * 5, 25);
      const gained = 25 + bonus;
      const nextScore = scoreRef.current + gained;
      scoreRef.current = nextScore;

      playCorrectFx(nextCombo);
      setCombo(nextCombo);
      setScore(nextScore);
      setPopTick((t) => t + 1);
      setFloatingDelta({ id: Date.now(), text: `+${gained}` });
      setFeedback({ text: `Chính xác! +${gained} điểm`, ok: true });
      setIsTransitioning(true);

      const currentName = target.name;
      transitionTimerRef.current = window.setTimeout(() => {
        transitionTimerRef.current = null;
        if (finishedRef.current) return;
        advanceCompoundRound(currentName);
        setSelectedAtoms([]);
        setFeedback(null);
        setIsTransitioning(false);
      }, 450);
    } else {
      playWrongFx();
      setCombo(0);
      setShakeTick((t) => t + 1);
      setFeedback({ text: 'Chưa đúng tỷ lệ nguyên tử, thử lại nhé!', ok: false });
    }
  };

  const isLowTime = timeLeft <= 10;

  return (
    <div key={shakeTick > 0 ? `shake-${shakeTick}` : 'steady'} className={shakeTick > 0 ? 'animate-shake' : ''}>
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#081320] border border-[#1e354f] rounded-xl px-3.5 py-2.5 mb-3.5 text-sm">
        <span
          className={`px-2.5 py-1 rounded-lg font-semibold font-mono-num transition-colors ${
            isLowTime
              ? 'bg-red-500/20 border border-red-400/50 text-red-300 animate-pulse'
              : 'bg-[#102236] text-slate-100'
          }`}
        >
          Thời gian: {timeLeft}s
        </span>

        <div className="relative">
          <span
            key={`score-${popTick}`}
            className={`inline-block px-2.5 py-1 rounded-lg bg-[#102236] font-semibold font-mono-num text-sky-300 ${
              popTick > 0 ? 'animate-pop' : ''
            }`}
          >
            Điểm lượt: {score}
          </span>
          {floatingDelta && (
            <span
              key={floatingDelta.id}
              aria-hidden="true"
              className="pointer-events-none absolute -top-4 right-1 font-mono-num font-extrabold text-sm text-emerald-300 animate-float-score"
            >
              {floatingDelta.text}
            </span>
          )}
        </div>

        <span
          key={`combo-${combo}`}
          className={`px-2.5 py-1 rounded-lg font-semibold font-mono-num ${
            combo >= 2
              ? 'bg-amber-400/20 border border-amber-400/50 text-amber-300 animate-pop'
              : 'bg-[#102236] text-emerald-300'
          }`}
        >
          Chuỗi đúng: {combo}
        </span>
      </div>

      <div
        className={`bg-[#102236] border rounded-2xl p-4 sm:p-5 transition-colors ${
          feedback?.ok === true
            ? 'border-emerald-400/75 shadow-[0_0_24px_rgba(52,211,153,0.18)]'
            : feedback?.ok === false
            ? 'border-red-400/75'
            : 'border-[#1e354f]'
        }`}
      >
        <div className="text-sm text-slate-400">Hợp chất cần tổng hợp:</div>
        <h3 className="text-xl font-bold text-slate-50 mt-1">{target.name}</h3>
        <p className="text-sm text-slate-400 mt-1">{target.hint}</p>

        <div className="min-h-[64px] bg-[#081320] border border-dashed border-[#1e354f] rounded-xl p-3 my-4 flex flex-wrap items-center justify-center gap-2">
          {selectedAtoms.length === 0 ? (
            <span className="text-base sm:text-lg font-bold text-sky-400/80">
              Chưa chọn nguyên tử nào
            </span>
          ) : (
            selectedAtoms.map((atom, i) => (
              <button
                key={`${atom}-${i}`}
                type="button"
                disabled={isTransitioning || timeLeft <= 0}
                onClick={() => handleRemoveAtomAt(i)}
                title="Nhấn để bỏ nguyên tử này"
                className="min-w-[44px] min-h-[40px] px-3 py-1 rounded-lg bg-sky-400/15 border border-sky-400/50 text-sky-300 font-bold text-base animate-pop hover:bg-red-500/20 hover:border-red-400/50 hover:text-red-200 transition-colors cursor-pointer"
              >
                {atom}
              </button>
            ))
          )}
        </div>

        <div className="flex flex-wrap justify-center gap-2.5 my-3" data-testid="compound-atom-pool">
          {activeRound.shuffledPool.map((sym) => (
            <button
              key={`${target.name}-${sym}`}
              type="button"
              disabled={isTransitioning || timeLeft <= 0}
              onClick={() => handleAddAtom(sym)}
              className="min-w-[54px] min-h-[46px] px-4 py-2.5 rounded-xl bg-[#081320] hover:bg-[#132942] border border-[#1e354f] hover:border-teal-400 active:scale-92 text-slate-50 font-bold text-base transition-all cursor-pointer disabled:opacity-50"
            >
              {sym}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap justify-center gap-3 mt-4">
          <button
            type="button"
            disabled={isTransitioning || timeLeft <= 0}
            onClick={handleClear}
            className="min-h-[46px] min-w-[116px] px-5 py-2.5 rounded-xl bg-[#16273d] hover:bg-[#1f3552] active:scale-95 text-slate-100 font-semibold text-sm sm:text-base transition-all cursor-pointer disabled:opacity-50"
          >
            Xóa chọn
          </button>
          <button
            type="button"
            disabled={isTransitioning || timeLeft <= 0}
            onClick={handleSubmit}
            className="min-h-[46px] min-w-[130px] px-5 py-2.5 rounded-xl bg-gradient-to-r from-[#34d399] via-[#2dd4bf] to-[#60a5fa] hover:brightness-105 active:scale-95 text-slate-950 font-bold text-sm sm:text-base transition-all cursor-pointer disabled:opacity-50"
          >
            Tổng hợp
          </button>
        </div>

        <p
          aria-live="polite"
          className={`text-center mt-3 text-sm font-semibold min-h-[22px] ${
            feedback ? (feedback.ok ? 'text-emerald-400' : 'text-red-400') : ''
          }`}
        >
          {feedback?.text ?? ''}
        </p>
      </div>
    </div>
  );
}
