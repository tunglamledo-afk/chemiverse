import { useEffect, useRef, useState } from 'react';
import { Star } from 'lucide-react';
import { MODE_LABELS } from '../data/chemistryData.ts';
import type { GameMode, RunResultSummary } from '../types/game.ts';
import { playClickFx, playVictoryFx, playWrongFx } from '../utils/soundFx.ts';

interface ResultModalProps {
  summary: RunResultSummary;
  existingRating?: number | null;
  onSubmitReview: (mode: GameMode, rating: number, comment: string) => Promise<void>;
  onReplay: () => void;
  onBackToLobby: () => void;
}

export function ResultModal({
  summary,
  existingRating = null,
  onSubmitReview,
  onReplay,
  onBackToLobby,
}: ResultModalProps) {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [reviewState, setReviewState] = useState<'idle' | 'submitting' | 'submitted' | 'skipped'>('idle');
  const [validationMsg, setValidationMsg] = useState<string | null>(null);
  const submitBtnRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    playVictoryFx();
  }, []);

  const handleStarSelect = (star: number) => {
    if (reviewState !== 'idle') return;
    playClickFx();
    setRating(star);
    setValidationMsg(null);
  };

  const handleSubmit = async () => {
    if (reviewState !== 'idle') return;
    if (rating < 1 || rating > 5) {
      playWrongFx();
      setValidationMsg('Vui lòng chọn từ 1 đến 5 sao trước khi gửi.');
      return;
    }

    setReviewState('submitting');
    setValidationMsg(null);
    try {
      await onSubmitReview(summary.mode, rating, comment.slice(0, 300));
      playClickFx();
      setReviewState('submitted');
    } catch {
      playWrongFx();
      setReviewState('idle');
      setValidationMsg('Không thể gửi đánh giá lúc này, vui lòng thử lại.');
    }
  };

  const handleSkip = () => {
    if (reviewState !== 'idle') return;
    setReviewState('skipped');
  };

  const modeName = MODE_LABELS[summary.mode];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="result-modal-title"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-950/80 backdrop-blur-xs p-3 sm:p-6 flex items-start sm:items-center justify-center"
    >
      <div className="w-full max-w-lg my-2 sm:my-auto mb-24 sm:mb-auto bg-[#10192d] border border-[#253659] rounded-2xl p-5 sm:p-6 shadow-2xl animate-row-in">
        <div className="text-center border-b border-[#253659] pb-4 mb-4">
          <p className="text-xs sm:text-sm font-semibold uppercase tracking-wide text-sky-400 mb-1">
            Kết quả lượt chơi
          </p>
          <h2 id="result-modal-title" className="text-xl sm:text-2xl font-bold text-slate-50">
            {modeName}
          </h2>

          <div className="mt-4 bg-[#17233c] border border-[#253659] rounded-2xl p-4">
            <div className="text-sm text-slate-300">Điểm của lượt này</div>
            <div className="font-mono-num text-4xl font-extrabold text-sky-400 mt-1">
              {summary.runScore}
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-center gap-2 text-sm">
              <span className="text-slate-200">
                Điểm cao nhất của bạn ở chế độ này:{' '}
                <strong className="font-mono-num text-slate-50">{summary.bestScore}</strong>
              </span>
              {summary.isNewRecord && (
                <span className="text-xs font-bold px-2.5 py-0.5 rounded-full bg-amber-400/20 border border-amber-400/50 text-amber-300">
                  Kỷ lục mới!
                </span>
              )}
            </div>

            <div className="mt-2 text-sm text-slate-300">
              {summary.isTenTin ? (
                <span className="text-amber-300">Lớp 10 Tin không tham gia bảng xếp hạng</span>
              ) : summary.rank !== null ? (
                <span>
                  Thứ hạng hiện tại:{' '}
                  <strong className="text-emerald-300 font-mono-num">
                    Hạng {summary.rank} / {summary.totalPlayersInMode} người
                  </strong>
                </span>
              ) : (
                <span className="text-slate-400">
                  Chưa có hạng (lượt 0 điểm không ghi nhận)
                </span>
              )}
            </div>

            {summary.storageFailed && (
              <p className="mt-2 text-xs text-amber-300">
                Không thể lưu điểm trên thiết bị này
              </p>
            )}
          </div>
        </div>

        {/* Review Experience Section */}
        <div className="mb-5">
          <h3 className="text-base font-bold text-slate-100 mb-2">
            Đánh giá trải nghiệm
          </h3>

          {reviewState === 'submitted' ? (
            <div className="rounded-xl bg-emerald-500/15 border border-emerald-500/40 px-4 py-3.5 text-center text-sm sm:text-base font-semibold text-emerald-300">
              {summary.isTenTin
                ? 'Cảm ơn bạn đã đánh giá (lớp 10 Tin không tính vào thống kê chung)'
                : 'Cảm ơn bạn đã đánh giá'}
            </div>
          ) : typeof existingRating === 'number' ? (
            <div className="rounded-xl bg-[#17233c] border border-[#253659] px-4 py-3.5 text-center text-sm text-slate-200">
              Bạn đã đánh giá{' '}
              <strong className="text-amber-300 font-mono-num">{existingRating} / 5 sao</strong>{' '}
              trước đó (mỗi người chỉ được đánh giá sao tối đa 1 lần).
            </div>
          ) : reviewState === 'skipped' ? (
            <div className="rounded-xl bg-[#17233c] border border-[#253659] px-4 py-3 text-center text-sm text-slate-300">
              Đã bỏ qua đánh giá cho lượt này.
            </div>
          ) : (
            <div className="space-y-3">
              <div>
                <div className="flex items-center justify-center gap-1.5 sm:gap-2" role="radiogroup" aria-label="Chọn số sao đánh giá">
                  {[1, 2, 3, 4, 5].map((star) => {
                    const active = star <= rating;
                    return (
                      <button
                        key={star}
                        type="button"
                        role="radio"
                        aria-checked={rating === star}
                        aria-label={`${star} sao`}
                        onClick={() => handleStarSelect(star)}
                        className={`min-w-[46px] min-h-[46px] rounded-xl flex items-center justify-center transition-transform active:scale-95 cursor-pointer ${
                          active
                            ? 'bg-amber-400/15 border border-amber-400/50 text-amber-400'
                            : 'bg-[#17233c] border border-[#253659] text-slate-500 hover:text-amber-300'
                        }`}
                      >
                        <Star
                          className="w-6 h-6"
                          fill={active ? 'currentColor' : 'none'}
                          strokeWidth={2}
                        />
                      </button>
                    );
                  })}
                </div>
                <p className="text-center text-xs text-slate-400 mt-1.5">
                  {rating > 0 ? `Bạn đã chọn ${rating} / 5 sao` : 'Chọn từ 1 đến 5 sao để gửi đánh giá'}
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between text-xs text-slate-400 mb-1">
                  <label htmlFor="resultReviewComment">Bình luận (không bắt buộc)</label>
                  <span className="font-mono-num">{comment.length}/300</span>
                </div>
                <textarea
                  id="resultReviewComment"
                  rows={2}
                  maxLength={300}
                  value={comment}
                  onChange={(e) => setComment(e.target.value.slice(0, 300))}
                  onFocus={() => {
                    window.setTimeout(() => {
                      submitBtnRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
                    }, 220);
                  }}
                  placeholder="Chia sẻ cảm nhận của bạn (tối đa 300 ký tự)..."
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#253659] bg-[#17233c] text-slate-100 text-base outline-none focus:border-sky-400 resize-none"
                />
              </div>

              {validationMsg && (
                <p role="alert" className="text-sm text-red-400 text-center">
                  {validationMsg}
                </p>
              )}

              <div className="flex flex-wrap gap-2.5">
                <button
                  ref={submitBtnRef}
                  type="button"
                  disabled={rating === 0 || reviewState === 'submitting'}
                  onClick={handleSubmit}
                  className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-sky-400 hover:bg-sky-500 disabled:opacity-45 disabled:cursor-not-allowed text-sky-950 font-bold text-sm sm:text-base transition-colors cursor-pointer"
                >
                  {reviewState === 'submitting' ? 'Đang gửi...' : 'Gửi đánh giá'}
                </button>
                <button
                  type="button"
                  disabled={reviewState === 'submitting'}
                  onClick={handleSkip}
                  className="min-h-[46px] px-4 py-2.5 rounded-xl bg-[#273449] hover:bg-slate-700 text-slate-200 font-semibold text-sm sm:text-base transition-colors cursor-pointer"
                >
                  Bỏ qua
                </button>
              </div>
            </div>
          )}
        </div>

        <div className="flex flex-col sm:flex-row gap-2.5 pt-3 border-t border-[#253659]">
          <button
            type="button"
            onClick={onReplay}
            className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-500/45 text-emerald-200 font-bold text-sm sm:text-base transition-colors cursor-pointer"
          >
            Chơi lại chế độ này
          </button>
          <button
            type="button"
            onClick={onBackToLobby}
            className="flex-1 min-h-[46px] px-4 py-2.5 rounded-xl bg-[#273449] hover:bg-slate-700 text-slate-100 font-semibold text-sm sm:text-base transition-colors cursor-pointer"
          >
            Chọn chế độ khác
          </button>
        </div>
      </div>
    </div>
  );
}
