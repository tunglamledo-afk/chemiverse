import { useEffect, useRef, useState } from 'react';
import { MINE_ROUNDS, type MineRoundItem } from '../data/chemistryData.ts';
import { shuffleArray } from '../utils/gameLogic.ts';
import { playCorrectFx, playWrongFx } from '../utils/soundFx.ts';

interface MineModeProps {
  onComplete: (finalScore: number) => void;
}

interface MineTile {
  id: string;
  sym: string;
  valid: boolean;
  dug: 'none' | 'good' | 'bad';
}

const MINE_ROUNDS_PER_RUN = Math.min(6, MINE_ROUNDS.length);

function createTilesForRound(round: MineRoundItem, roundIndex: number): MineTile[] {
  return shuffleArray([
    ...round.targets.map((sym, i) => ({ id: `${roundIndex}-t-${i}-${sym}`, sym, valid: true, dug: 'none' as const })),
    ...round.decoys.map((sym, i) => ({ id: `${roundIndex}-d-${i}-${sym}`, sym, valid: false, dug: 'none' as const })),
  ]);
}

export function MineMode({ onComplete }: MineModeProps) {
  const [roundDeck] = useState<MineRoundItem[]>(() =>
    shuffleArray(MINE_ROUNDS).slice(0, MINE_ROUNDS_PER_RUN)
  );
  const [roundIdx, setRoundIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [livesLeft, setLivesLeft] = useState(3);
  const [foundCount, setFoundCount] = useState(0);
  const [tiles, setTiles] = useState<MineTile[]>(() => createTilesForRound(roundDeck[0], 0));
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
    return () => {
      if (transitionTimerRef.current !== null) {
        window.clearTimeout(transitionTimerRef.current);
        transitionTimerRef.current = null;
      }
    };
  }, []);

  const round = roundDeck[roundIdx];

  const handleDig = (tileId: string) => {
    if (finishedRef.current || isTransitioning) return;
    const targetTile = tiles.find((t) => t.id === tileId);
    if (!targetTile || targetTile.dug !== 'none') return;

    if (targetTile.valid) {
      const nextFound = foundCount + 1;
      const gained = 20;
      const bonus = nextFound === round.targets.length ? 20 : 0;
      const totalGained = gained + bonus;
      const nextScore = scoreRef.current + totalGained;
      scoreRef.current = nextScore;

      playCorrectFx(nextFound);
      setTiles((prev) => prev.map((t) => (t.id === tileId ? { ...t, dug: 'good' } : t)));
      setScore(nextScore);
      setPopTick((t) => t + 1);
      setFloatingDelta({ id: Date.now(), text: `+${totalGained}` });
      setFoundCount(nextFound);
      setFeedback({
        text:
          bonus > 0
            ? `Tuyệt vời! Tìm đủ ${round.targets.length} quặng (+20đ thưởng vòng)!`
            : `Khai thác trúng ${targetTile.sym}! (${nextFound}/${round.targets.length})`,
        ok: true,
      });

      if (nextFound === round.targets.length) {
        setIsTransitioning(true);
        transitionTimerRef.current = window.setTimeout(() => {
          transitionTimerRef.current = null;
          if (finishedRef.current) return;
          const nextRound = roundIdx + 1;
          if (nextRound >= roundDeck.length) {
            finishedRef.current = true;
            onCompleteRef.current(scoreRef.current);
          } else {
            setRoundIdx(nextRound);
            setFoundCount(0);
            setTiles(createTilesForRound(roundDeck[nextRound], nextRound));
            setFeedback(null);
            setIsTransitioning(false);
          }
        }, 700);
      }
    } else {
      const nextLives = livesLeft - 1;
      playWrongFx();
      setShakeTick((t) => t + 1);
      setTiles((prev) => prev.map((t) => (t.id === tileId ? { ...t, dug: 'bad' } : t)));
      setLivesLeft(nextLives);
      setFeedback({
        text: `Đào nhầm ${targetTile.sym}! Mất 1 lượt sai.`,
        ok: false,
      });

      if (nextLives <= 0) {
        setIsTransitioning(true);
        transitionTimerRef.current = window.setTimeout(() => {
          transitionTimerRef.current = null;
          if (finishedRef.current) return;
          finishedRef.current = true;
          onCompleteRef.current(scoreRef.current);
        }, 700);
      }
    }
  };

  return (
    <div key={shakeTick > 0 ? `shake-${shakeTick}` : 'steady'} className={shakeTick > 0 ? 'animate-shake' : ''}>
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#081320] border border-[#1e354f] rounded-xl px-3.5 py-2.5 mb-3.5 text-sm">
        <span className="px-2.5 py-1 rounded-lg bg-[#102236] font-semibold font-mono-num text-slate-100">
          Vòng: {roundIdx + 1} / {roundDeck.length}
        </span>

        <div className="relative">
          <span
            key={`mine-score-${popTick}`}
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
          className={`px-2.5 py-1 rounded-lg font-semibold font-mono-num ${
            livesLeft <= 1
              ? 'bg-red-500/20 border border-red-400/50 text-red-300 animate-pulse'
              : 'bg-[#102236] text-amber-300'
          }`}
        >
          Lượt đào sai còn: {livesLeft}
        </span>
      </div>

      <div
        className={`bg-[#102236] border rounded-2xl p-4 sm:p-5 transition-colors ${
          feedback?.ok === true
            ? 'border-emerald-400/65'
            : feedback?.ok === false
            ? 'border-red-400/75'
            : 'border-[#1e354f]'
        }`}
      >
        <div className="text-sm text-slate-400">Nhiệm vụ khai thác:</div>
        <h3 className="text-base sm:text-lg font-bold text-slate-50 mt-1">{round.title}</h3>
        <p className="text-sm text-[#34d399] mt-1">
          Cần tìm đủ {round.targets.length} quặng nguyên tố đúng trong 12 ô
        </p>

        <div className="grid grid-cols-3 min-[360px]:grid-cols-4 gap-2.5 mt-4">
          {tiles.map((tile) => {
            const dugGood = tile.dug === 'good';
            const dugBad = tile.dug === 'bad';
            return (
              <button
                key={tile.id}
                type="button"
                disabled={tile.dug !== 'none' || isTransitioning}
                onClick={() => handleDig(tile.id)}
                className={`min-h-[58px] sm:min-h-[68px] rounded-xl border font-bold flex flex-col items-center justify-center gap-0.5 p-2 transition-all cursor-pointer disabled:cursor-default ${
                  dugGood
                    ? 'bg-emerald-500/20 border-emerald-400/70 text-emerald-300 animate-pop shadow-[0_0_16px_rgba(52,211,153,0.2)]'
                    : dugBad
                    ? 'bg-red-500/20 border-red-400/60 text-red-300 animate-shake'
                    : 'bg-[#081320] border-[#1e354f] hover:border-teal-400 hover:bg-[#132942] active:scale-92 text-slate-100'
                }`}
              >
                <span className="text-base sm:text-lg leading-tight">{tile.sym}</span>
                <span className="text-xs font-normal opacity-85">
                  {dugGood ? '+20đ' : dugBad ? 'Sai nhóm' : 'Quặng'}
                </span>
              </button>
            );
          })}
        </div>

        <p
          aria-live="polite"
          className={`text-center mt-3.5 text-sm font-semibold min-h-[22px] ${
            feedback ? (feedback.ok ? 'text-emerald-400' : 'text-red-400') : ''
          }`}
        >
          {feedback?.text ?? ''}
        </p>
      </div>
    </div>
  );
}
