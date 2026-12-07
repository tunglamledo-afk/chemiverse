import { MODE_LABELS } from '../data/chemistryData.ts';
import type { GameMode } from '../types/game.ts';
import { playClickFx } from '../utils/soundFx.ts';

interface LobbyViewProps {
  totalScore: number;
  modeBests: Record<GameMode, number>;
  isTenTin: boolean;
  onStartMode: (mode: GameMode) => void;
}

function ModeIllustration({ mode }: { mode: GameMode }) {
  if (mode === 'compound') {
    return (
      <svg viewBox="0 0 36 36" className="w-9 h-9 text-sky-400 shrink-0" fill="none" aria-hidden="true">
        <circle cx="11" cy="23" r="4.5" stroke="currentColor" strokeWidth="2" />
        <circle cx="25" cy="23" r="4.5" stroke="currentColor" strokeWidth="2" />
        <circle cx="18" cy="11" r="5" fill="currentColor" fillOpacity="0.2" stroke="currentColor" strokeWidth="2" />
        <path d="M15.2 15.2L13 19M20.8 15.2L23 19" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
      </svg>
    );
  }
  if (mode === 'mine') {
    return (
      <svg viewBox="0 0 36 36" className="w-9 h-9 text-emerald-400 shrink-0" fill="none" aria-hidden="true">
        <polygon
          points="18,4 30,11 30,25 18,32 6,25 6,11"
          fill="currentColor"
          fillOpacity="0.16"
          stroke="currentColor"
          strokeWidth="2"
        />
        <polygon points="18,10 24,14 24,22 18,26 12,22 12,14" stroke="currentColor" strokeWidth="1.6" />
        <circle cx="18" cy="18" r="2.2" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 36 36" className="w-9 h-9 text-amber-400 shrink-0" fill="none" aria-hidden="true">
      <path
        d="M20 4L10 20h7l-1 12 10-16h-7l1-12z"
        fill="currentColor"
        fillOpacity="0.2"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
    </svg>
  );
}

const MODE_CARDS: Array<{
  mode: GameMode;
  tag: string;
  tagColor: string;
  accentBorder: string;
  desc: string;
}> = [
  {
    mode: 'compound',
    tag: '60 GIÂY',
    tagColor: 'text-sky-400',
    accentBorder: 'hover:border-sky-400/75',
    desc: 'Chọn đúng các nguyên tố theo đúng tỷ lệ nguyên tử để tổng hợp hợp chất mục tiêu.',
  },
  {
    mode: 'mine',
    tag: 'KHÁM PHÁ',
    tagColor: 'text-emerald-400',
    accentBorder: 'hover:border-emerald-400/75',
    desc: 'Khai thác đúng các ô nguyên tố thỏa mãn gợi ý hóa học, tránh đào nhầm bẫy khí độc.',
  },
  {
    mode: 'reflex',
    tag: 'TỐC ĐỘ',
    tagColor: 'text-amber-400',
    accentBorder: 'hover:border-amber-400/75',
    desc: 'Trả lời nhanh chuỗi câu hỏi trắc nghiệm hóa học — càng nhanh điểm thưởng càng cao.',
  },
];

export function LobbyView({ totalScore, modeBests, isTenTin, onStartMode }: LobbyViewProps) {
  return (
    <div>
      <div className="mb-4 p-3.5 sm:p-4 rounded-xl bg-[#081320] border border-[#1e354f] flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className="text-sm sm:text-base font-semibold text-slate-100">
            Tổng điểm của bạn:{' '}
            <span className="font-mono-num text-[#34d399] font-bold text-lg sm:text-xl">
              {totalScore}
            </span>
          </p>
          {isTenTin && (
            <p className="text-xs sm:text-sm text-amber-300 mt-0.5">
              Lớp 10 Tin: điểm chơi và đánh giá không tính vào bảng xếp hạng chung.
            </p>
          )}
        </div>
        <span className="text-sm text-slate-400">Chọn một đấu trường để bắt đầu</span>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
        {MODE_CARDS.map((card) => {
          const best = modeBests[card.mode] ?? 0;

          return (
            <div
              key={card.mode}
              className={`bg-[#102236] border border-[#1e354f] ${card.accentBorder} rounded-2xl p-4 sm:p-5 flex flex-col justify-between gap-4 transition-all hover:-translate-y-0.5`}
            >
              <div>
                <div className="flex items-start justify-between gap-2 mb-2.5">
                  <div>
                    <div className={`text-xs font-bold tracking-wide ${card.tagColor} mb-1`}>
                      {card.tag}
                    </div>
                    <h3 className="text-base sm:text-lg font-bold text-slate-50">
                      {MODE_LABELS[card.mode]}
                    </h3>
                  </div>
                  <ModeIllustration mode={card.mode} />
                </div>

                <p className="text-sm text-slate-300/85 leading-relaxed">{card.desc}</p>
              </div>

              <div className="mt-auto space-y-3 pt-1">
                <p className="text-sm font-medium text-slate-200">
                  Điểm cao nhất của bạn:{' '}
                  <span className="font-mono-num font-bold text-sky-300">
                    {best > 0 ? best : 'Chưa chơi'}
                  </span>
                </p>

                <button
                  type="button"
                  aria-label={`Chơi ngay ${MODE_LABELS[card.mode]}`}
                  onClick={() => {
                    playClickFx();
                    onStartMode(card.mode);
                  }}
                  className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-gradient-to-r from-[#34d399] via-[#2dd4bf] to-[#60a5fa] hover:brightness-105 active:scale-[0.98] text-slate-950 font-bold text-sm sm:text-base transition-all cursor-pointer"
                >
                  Chơi ngay
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
