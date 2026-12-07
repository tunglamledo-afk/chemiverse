import { useId, useMemo } from 'react';
import { RotateCcw } from 'lucide-react';
import type { PersistedState } from '../types/game.ts';
import { computeRatingStats } from '../utils/gameLogic.ts';

interface OverallRatingCardProps {
  state: PersistedState;
  onOpenReset: () => void;
}

function FractionalStars({ average }: { average: number }) {
  const uid = useId().replace(/:/g, '');
  return (
    <div className="flex items-center gap-1" aria-label={`Đánh giá trung bình ${average.toFixed(3)} trên 5 sao`}>
      {[1, 2, 3, 4, 5].map((starIndex) => {
        const rawFill = Math.max(0, Math.min(1, average - (starIndex - 1)));
        // Support crisp half-star or exact proportional fill
        const fillPct = Math.round(rawFill * 100);
        const gradId = `${uid}-star-${starIndex}`;

        return (
          <svg
            key={starIndex}
            viewBox="0 0 24 24"
            className="w-6 h-6 shrink-0"
            aria-hidden="true"
          >
            <defs>
              <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset={`${fillPct}%`} stopColor="#fbbf24" />
                <stop offset={`${fillPct}%`} stopColor="#334155" />
              </linearGradient>
            </defs>
            <path
              d="M12 2.5l2.92 5.91 6.53.95-4.72 4.6 1.11 6.5L12 17.39l-5.84 3.07 1.11-6.5-4.72-4.6 6.53-.95L12 2.5z"
              fill={`url(#${gradId})`}
              stroke={fillPct > 0 ? '#f59e0b' : '#64748b'}
              strokeWidth="1.5"
              strokeLinejoin="round"
            />
          </svg>
        );
      })}
    </div>
  );
}

export function OverallRatingCard({ state, onOpenReset }: OverallRatingCardProps) {
  const stats = useMemo(() => computeRatingStats(state), [state]);

  return (
    <section
      aria-labelledby="overall-rating-heading"
      className="bg-[#0c1a2a]/90 border border-[#1d324a] rounded-2xl p-4 sm:p-6 shadow-[0_16px_40px_rgba(0,0,0,0.35)]"
    >
      <div className="flex items-center justify-between gap-2 mb-3.5">
        <h2 id="overall-rating-heading" className="text-lg sm:text-xl font-bold text-slate-50">
          Đánh giá chung
        </h2>
        <button
          type="button"
          onClick={onOpenReset}
          className="min-h-[44px] px-3 py-1.5 rounded-xl bg-red-500/12 hover:bg-red-500/22 border border-red-500/35 text-red-300 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
        >
          <RotateCcw className="w-3.5 h-3.5 shrink-0" />
          <span>Reset</span>
        </button>
      </div>

      {stats.totalCount === 0 || stats.average === null || stats.formattedAverage === null ? (
        <div className="text-center text-slate-400 py-8 px-4 border border-dashed border-[#1e354f] bg-[#081320]/60 rounded-xl text-sm sm:text-base">
          Chưa có đánh giá
        </div>
      ) : (
        <div className="space-y-4">
          <div className="bg-[#102236] border border-[#1e354f] rounded-xl p-4 flex flex-col items-center text-center">
            <div className="font-mono-num text-3xl sm:text-4xl font-extrabold text-slate-50 tracking-tight">
              {stats.formattedAverage}
              <span className="text-lg sm:text-xl font-semibold text-slate-400"> / 5</span>
            </div>

            <div className="mt-2">
              <FractionalStars average={stats.average} />
            </div>

            <p className="mt-2 text-sm text-slate-300">
              Dựa trên{' '}
              <strong className="font-mono-num text-slate-100">{stats.totalCount}</strong>{' '}
              lượt đánh giá
            </p>
          </div>

          <div className="space-y-2.5">
            {([5, 4, 3, 2, 1] as const).map((star) => {
              const count = stats.counts[star];
              const pct = stats.maxCount > 0 ? Math.round((count / stats.maxCount) * 100) : 0;

              return (
                <div key={star} className="flex items-center gap-3 text-sm">
                  <span className="w-12 shrink-0 text-slate-200 font-medium">{star} sao</span>
                  <div
                    className="flex-1 h-3 rounded-full bg-[#081320] border border-[#1e354f] overflow-hidden"
                    aria-hidden="true"
                  >
                    <div
                      className="h-full rounded-full bg-amber-400 transition-[width] duration-300"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <span className="w-9 text-right font-mono-num font-bold text-slate-200 shrink-0">
                    {count}
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
