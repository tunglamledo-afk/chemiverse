import { useState, type FormEvent, type RefObject } from 'react';
import { ALLOWED_CLASSES } from '../data/chemistryData.ts';

interface EntryCardProps {
  initialName: string;
  initialClass: string;
  errorMessage: string | null;
  nameInputRef?: RefObject<HTMLInputElement | null>;
  onEnter: (name: string, className: string) => void;
}

export function EntryCard({
  initialName,
  initialClass,
  errorMessage,
  nameInputRef,
  onEnter,
}: EntryCardProps) {
  const [name, setName] = useState(initialName);
  const [className, setClassName] = useState(
    ALLOWED_CLASSES.includes(initialClass as (typeof ALLOWED_CLASSES)[number]) ? initialClass : ''
  );

  // Sync if prefill cleared externally (e.g., after "Đổi người chơi")
  const [prevInitial, setPrevInitial] = useState({ initialName, initialClass });
  if (prevInitial.initialName !== initialName || prevInitial.initialClass !== initialClass) {
    setPrevInitial({ initialName, initialClass });
    setName(initialName);
    setClassName(
      ALLOWED_CLASSES.includes(initialClass as (typeof ALLOWED_CLASSES)[number]) ? initialClass : ''
    );
  }

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    onEnter(name, className);
  };

  return (
    <div className="pt-1 sm:pt-2">
      <p className="text-xs font-bold tracking-[0.15em] uppercase text-[#34d399] mb-2.5">
        KHÁM PHÁ · THỬ THÁCH · CHINH PHỤC
      </p>

      <h1 className="text-[32px] sm:text-[42px] xl:text-[46px] font-extrabold leading-[1.12] tracking-tight text-white">
        <span className="block">Hóa học chưa bao giờ</span>
        <span className="block bg-gradient-to-r from-[#2dd4bf] to-[#34d399] bg-clip-text text-transparent">
          thú vị đến thế.
        </span>
      </h1>

      <p className="text-sm sm:text-base text-slate-300/90 leading-relaxed mt-3.5 mb-6 max-w-lg">
        Ba đấu trường, một hành trình khám phá nguyên tố. Sẵn sàng ghi tên mình lên bảng xếp hạng?
      </p>

      <section
        className={`bg-[#0c1a2a]/90 border border-[#1d324a] rounded-2xl p-5 sm:p-6 shadow-[0_16px_40px_rgba(0,0,0,0.38)] max-w-[480px] ${
          errorMessage ? 'animate-shake border-red-400/60' : ''
        }`}
      >
        <h2 className="text-xl sm:text-2xl font-bold text-white">Bắt đầu hành trình</h2>
        <p className="text-sm text-slate-400 mt-1 mb-5">
          Nhập đầy đủ thông tin để tham gia đấu trường.
        </p>

        {errorMessage && (
          <div
            role="alert"
            className="mb-4 rounded-xl px-4 py-3 text-sm bg-red-500/15 border border-red-500/35 text-red-300"
          >
            {errorMessage}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="playerName" className="block text-sm text-slate-200 mb-1.5 font-semibold">
              Tên của bạn
            </label>
            <input
              ref={nameInputRef}
              id="playerName"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ví dụ: Minh Anh"
              autoComplete="off"
              maxLength={60}
              className="w-full px-3.5 py-3 min-h-[46px] rounded-xl border border-[#1e354f] bg-[#081320] text-slate-100 placeholder:text-slate-500 text-base outline-none focus:border-teal-400 transition-colors"
            />
          </div>

          <div>
            <label htmlFor="playerClass" className="block text-sm text-slate-200 mb-1.5 font-semibold">
              Lớp
            </label>
            <select
              id="playerClass"
              value={className}
              onChange={(e) => setClassName(e.target.value)}
              className="w-full px-3.5 py-3 min-h-[46px] rounded-xl border border-[#1e354f] bg-[#081320] text-slate-100 text-base outline-none focus:border-teal-400 transition-colors cursor-pointer"
            >
              <option value="">-- Chọn lớp --</option>
              {ALLOWED_CLASSES.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          </div>

          <div className="pt-1">
            <button
              type="submit"
              className="w-full sm:w-auto min-h-[46px] px-6 py-3 rounded-xl bg-gradient-to-r from-[#34d399] via-[#2dd4bf] to-[#60a5fa] hover:brightness-105 active:scale-[0.99] text-slate-950 font-bold text-sm sm:text-base inline-flex items-center justify-center gap-1.5 transition-all cursor-pointer"
            >
              <span>Vào trò chơi</span>
              <span aria-hidden="true">→</span>
            </button>
          </div>
        </form>
      </section>
    </div>
  );
}
