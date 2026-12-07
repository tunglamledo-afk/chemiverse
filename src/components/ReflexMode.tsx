import { useEffect, useRef, useState } from 'react';
import { REFLEX_QUESTIONS, type ReflexQuestionItem } from '../data/chemistryData.ts';
import { playCorrectFx, playWrongFx } from '../utils/soundFx.ts';

interface ReflexModeProps {
  onComplete: (finalScore: number) => void;
}

function shuffleQuestions(list: ReflexQuestionItem[]): ReflexQuestionItem[] {
  const arr = [...list];
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export function ReflexMode({ onComplete }: ReflexModeProps) {
  const [deck] = useState<ReflexQuestionItem[]>(() => shuffleQuestions(REFLEX_QUESTIONS));
  const [idx, setIdx] = useState(0);
  const [timeLeft, setTimeLeft] = useState(12);
  const [score, setScore] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [locked, setLocked] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);

  const [shakeTick, setShakeTick] = useState(0);
  const [popTick, setPopTick] = useState(0);
  const [floatingDelta, setFloatingDelta] = useState<{ id: number; text: string } | null>(null);

  const scoreRef = useRef(0);
  const lockedRef = useRef(false);
  const finishedRef = useRef(false);
  const transitionTimerRef = useRef<number | null>(null);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  useEffect(() => {
    lockedRef.current = false;
    setLocked(false);
    setSelectedIdx(null);
    setTimeLeft(12);
    setFeedback(null);

    const intervalId = window.setInterval(() => {
      if (lockedRef.current || finishedRef.current) return;
      setTimeLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(intervalId);
          if (!lockedRef.current && !finishedRef.current) {
            lockedRef.current = true;
            setLocked(true);
            playWrongFx();
            setShakeTick((t) => t + 1);
            setFeedback({ text: 'Hết giờ cho câu này!', ok: false });
            transitionTimerRef.current = window.setTimeout(() => {
              transitionTimerRef.current = null;
              if (finishedRef.current) return;
              if (idx + 1 >= deck.length) {
                finishedRef.current = true;
                onCompleteRef.current(scoreRef.current);
              } else {
                setIdx((q) => q + 1);
              }
            }, 650);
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
  }, [idx, deck.length]);

  const item = deck[idx];

  const handleAnswer = (chosenIdx: number) => {
    if (lockedRef.current || finishedRef.current) return;
    lockedRef.current = true;
    setLocked(true);
    setSelectedIdx(chosenIdx);

    if (chosenIdx === item.answer) {
      const speedBonus = timeLeft * 2;
      const gained = 10 + speedBonus;
      const nextScore = scoreRef.current + gained;
      scoreRef.current = nextScore;
      playCorrectFx(1);
      setScore(nextScore);
      setPopTick((t) => t + 1);
      setFloatingDelta({ id: Date.now(), text: `+${gained}` });
      setFeedback({ text: `Chuẩn xác! +${gained} điểm (tốc độ +${speedBonus})`, ok: true });
    } else {
      playWrongFx();
      setShakeTick((t) => t + 1);
      setFeedback({ text: `Chưa chính xác! Đáp án đúng: ${item.options[item.answer]}`, ok: false });
    }

    transitionTimerRef.current = window.setTimeout(() => {
      transitionTimerRef.current = null;
      if (finishedRef.current) return;
      if (idx + 1 >= deck.length) {
        finishedRef.current = true;
        onCompleteRef.current(scoreRef.current);
      } else {
        setIdx((q) => q + 1);
      }
    }, 750);
  };

  return (
    <div key={shakeTick > 0 ? `shake-${shakeTick}` : 'steady'} className={shakeTick > 0 ? 'animate-shake' : ''}>
      <div className="flex flex-wrap items-center justify-between gap-2 bg-[#081320] border border-[#1e354f] rounded-xl px-3.5 py-2.5 mb-3.5 text-sm">
        <span className="px-2.5 py-1 rounded-lg bg-[#102236] font-semibold font-mono-num text-slate-100">
          Câu {idx + 1} / {deck.length}
        </span>

        <span
          className={`px-2.5 py-1 rounded-lg font-semibold font-mono-num ${
            timeLeft <= 4
              ? 'bg-red-500/20 border border-red-400/50 text-red-300 animate-pulse'
              : 'bg-[#102236] text-amber-300'
          }`}
        >
          Còn lại: {timeLeft}s
        </span>

        <div className="relative">
          <span
            key={`reflex-score-${popTick}`}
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
        <p className="font-semibold text-base sm:text-lg text-slate-50 mb-3 leading-snug">
          {item.q}
        </p>

        <div className="space-y-2.5">
          {item.options.map((opt, optIdx) => {
            const isChosen = selectedIdx === optIdx;
            const isCorrect = locked && optIdx === item.answer;
            const isWrongChosen = locked && isChosen && optIdx !== item.answer;

            return (
              <button
                key={opt}
                type="button"
                disabled={locked}
                onClick={() => handleAnswer(optIdx)}
                className={`w-full min-h-[48px] text-left px-4 py-3 rounded-xl border text-sm sm:text-base font-medium transition-all cursor-pointer disabled:cursor-default ${
                  isCorrect
                    ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200 animate-pop'
                    : isWrongChosen
                    ? 'bg-red-500/20 border-red-400 text-red-200'
                    : 'bg-[#081320] border-[#1e354f] hover:border-teal-400 hover:bg-[#132942] active:scale-[0.99] text-slate-100'
                }`}
              >
                {String.fromCharCode(65 + optIdx)}. {opt}
              </button>
            );
          })}
        </div>

        <p
          aria-live="polite"
          className={`mt-3.5 text-sm font-semibold min-h-[22px] ${
            feedback ? (feedback.ok ? 'text-emerald-400' : 'text-red-400') : ''
          }`}
        >
          {feedback?.text ?? ''}
        </p>
      </div>
    </div>
  );
}
