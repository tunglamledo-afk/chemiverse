import { useState, type FormEvent } from 'react';
import { playClickFx, playWrongFx } from '../utils/soundFx.ts';

interface PasscodeModalProps {
  title: string;
  description: string;
  submitLabel: string;
  confirmTone?: 'danger' | 'primary';
  onSubmit: (passcode: string) => Promise<{ ok: boolean; error?: string }>;
  onClose: () => void;
}

export function PasscodeModal({
  title,
  description,
  submitLabel,
  confirmTone = 'danger',
  onSubmit,
  onClose,
}: PasscodeModalProps) {
  const [passcode, setPasscode] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [shakeTick, setShakeTick] = useState(0);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!passcode.trim()) {
      playWrongFx();
      setShakeTick((t) => t + 1);
      setError('Vui lòng nhập mật mã.');
      return;
    }

    setLoading(true);
    setError(null);
    const res = await onSubmit(passcode.trim());
    setLoading(false);

    if (res.ok) {
      playClickFx();
      onClose();
    } else {
      playWrongFx();
      setShakeTick((t) => t + 1);
      setError(res.error ?? 'Mật mã không đúng.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-xs p-3 sm:p-6 flex items-start sm:items-center justify-center"
    >
      <div
        key={shakeTick > 0 ? `modal-shake-${shakeTick}` : 'modal-steady'}
        className={`w-full max-w-md my-6 sm:my-auto bg-[#0c1a2a] border border-[#1d324a] rounded-2xl p-5 sm:p-6 shadow-2xl ${
          shakeTick > 0 ? 'animate-shake' : 'animate-pop'
        }`}
      >
        <h3 className="text-lg sm:text-xl font-bold text-slate-50 mb-1.5">{title}</h3>
        <p className="text-sm text-slate-300 mb-4">{description}</p>

        {error && (
          <div
            role="alert"
            className="mb-3 rounded-xl px-3.5 py-2.5 text-sm bg-red-500/15 border border-red-500/35 text-red-300"
          >
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="passcodeInput" className="block text-sm text-slate-300 mb-1.5">
              Mật mã
            </label>
            <input
              id="passcodeInput"
              type="password"
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Nhập mật mã..."
              autoFocus
              className="w-full px-3.5 py-3 min-h-[46px] rounded-xl border border-[#1e354f] bg-[#081320] text-slate-100 text-base outline-none focus:border-teal-400"
            />
          </div>

          <div className="flex gap-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={onClose}
              className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#16273d] hover:bg-[#1f3552] text-slate-100 font-semibold text-sm sm:text-base cursor-pointer"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={loading}
              className={`flex-1 min-h-[46px] px-4 py-2.5 rounded-xl font-bold text-sm sm:text-base cursor-pointer disabled:opacity-50 ${
                confirmTone === 'danger'
                  ? 'bg-red-500 hover:bg-red-600 text-white'
                  : 'bg-sky-400 hover:bg-sky-500 text-sky-950'
              }`}
            >
              {loading ? 'Đang kiểm tra...' : submitLabel}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
