import { useMemo, useState } from 'react';
import { Download, RotateCcw, Copy, Check } from 'lucide-react';
import type { LeaderboardEntry, LeaderboardTab, PersistedState } from '../types/game.ts';
import { getLeaderboardEntries, makePlayerKey } from '../utils/gameLogic.ts';
import { buildExportRows, toCsvString, toTsvString } from '../utils/exportSheet.ts';

interface LeaderboardCardProps {
  state: PersistedState;
  activeTab: LeaderboardTab;
  onTabChange: (tab: LeaderboardTab) => void;
  currentPlayerKey: string | null;
  onOpenReset: () => void;
}

const TABS: Array<{ id: LeaderboardTab; label: string }> = [
  { id: 'total', label: 'Tổng điểm' },
  { id: 'compound', label: 'Ghép Hợp Chất' },
  { id: 'mine', label: 'Hầm Mỏ Nguyên Tố' },
  { id: 'reflex', label: 'Đấu Trường Phản Xạ' },
];

function MedalIcon({ rank }: { rank: number }) {
  if (rank === 1) {
    return (
      <span aria-label="Huy chương vàng" title="Hạng 1 - Vàng" className="inline-flex items-center justify-center w-6 h-6 shrink-0">
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <circle cx="12" cy="14" r="7" fill="#facc15" stroke="#fef08a" strokeWidth="1.5" />
          <path d="M8 3h3l1 4h-3L8 3zm5 0h3l-1 4h-3l1-4z" fill="#ef4444" />
          <text x="12" y="17" textAnchor="middle" fontSize="9" fontWeight="800" fill="#422006">1</text>
        </svg>
      </span>
    );
  }
  if (rank === 2) {
    return (
      <span aria-label="Huy chương bạc" title="Hạng 2 - Bạc" className="inline-flex items-center justify-center w-6 h-6 shrink-0">
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <circle cx="12" cy="14" r="7" fill="#cbd5e1" stroke="#f8fafc" strokeWidth="1.5" />
          <path d="M8 3h3l1 4h-3L8 3zm5 0h3l-1 4h-3l1-4z" fill="#38bdf8" />
          <text x="12" y="17" textAnchor="middle" fontSize="9" fontWeight="800" fill="#0f172a">2</text>
        </svg>
      </span>
    );
  }
  if (rank === 3) {
    return (
      <span aria-label="Huy chương đồng" title="Hạng 3 - Đồng" className="inline-flex items-center justify-center w-6 h-6 shrink-0">
        <svg viewBox="0 0 24 24" className="w-5 h-5" aria-hidden="true">
          <circle cx="12" cy="14" r="7" fill="#d97706" stroke="#fed7aa" strokeWidth="1.5" />
          <path d="M8 3h3l1 4h-3L8 3zm5 0h3l-1 4h-3l1-4z" fill="#0284c7" />
          <text x="12" y="17" textAnchor="middle" fontSize="9" fontWeight="800" fill="#fff7ed">3</text>
        </svg>
      </span>
    );
  }
  return null;
}

export function LeaderboardCard({
  state,
  activeTab,
  onTabChange,
  currentPlayerKey,
  onOpenReset,
}: LeaderboardCardProps) {
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [copiedTsv, setCopiedTsv] = useState(false);

  const entries = useMemo(() => getLeaderboardEntries(state, activeTab), [state, activeTab]);
  const top10 = entries.slice(0, 10);

  const currentPlayerOutsideTop10 = useMemo(() => {
    if (!currentPlayerKey) return null;
    const found = entries.find((e) => e.key === currentPlayerKey);
    if (!found || found.rank <= 10) return null;
    return found;
  }, [entries, currentPlayerKey]);

  const handleExportExcel = () => {
    const rows = buildExportRows(state);
    const csv = toCsvString(rows);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `chemiverse-bang-xep-hang-${new Date().toISOString().slice(0, 10)}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);

    setCopiedTsv(false);
    setExportNotice(
      rows.length > 0
        ? `Đã xuất ${rows.length} người chơi ra file Excel (.csv) chuẩn Google Sheets.`
        : 'Đã tải xuống file mẫu Excel (.csv) — hiện chưa có người chơi trên bảng.'
    );
  };

  const handleCopyForGoogleSheets = async () => {
    const rows = buildExportRows(state);
    const tsv = toTsvString(rows);
    try {
      await navigator.clipboard.writeText(tsv);
      setCopiedTsv(true);
      setExportNotice('Đã sao chép bảng! Mở Google Sheets và nhấn Ctrl+V (Dán) để nhập ngay.');
    } catch {
      setExportNotice('Không thể tự động sao chép, vui lòng dùng file .csv vừa tải xuống.');
    }
  };

  const renderRow = (entry: LeaderboardEntry, index: number) => {
    const isCurrent = currentPlayerKey !== null && makePlayerKey(entry.name, entry.className) === currentPlayerKey;
    const initial = entry.name.trim().charAt(0).toUpperCase() || '?';

    let rowStyle = 'bg-[#102236] border-[#1e354f] text-slate-100';
    let avatarStyle = 'bg-[#081320] text-teal-300 border border-[#1e354f]';
    let rankTextColor = 'text-slate-300';
    let scoreColor = 'text-teal-300';

    if (entry.rank === 1) {
      rowStyle = 'bg-amber-500/15 border-amber-400/70 text-amber-50';
      avatarStyle = 'bg-amber-400/25 text-amber-200 border border-amber-300/60';
      rankTextColor = 'text-amber-300';
      scoreColor = 'text-amber-200';
    } else if (entry.rank === 2) {
      rowStyle = 'bg-slate-300/15 border-slate-300/60 text-slate-50';
      avatarStyle = 'bg-slate-300/25 text-slate-100 border border-slate-200/60';
      rankTextColor = 'text-slate-200';
      scoreColor = 'text-slate-100';
    } else if (entry.rank === 3) {
      rowStyle = 'bg-orange-500/15 border-orange-400/60 text-orange-50';
      avatarStyle = 'bg-orange-400/25 text-orange-200 border border-orange-300/60';
      rankTextColor = 'text-orange-300';
      scoreColor = 'text-orange-200';
    }

    return (
      <div
        key={`${activeTab}-${entry.key}`}
        style={{ animationDelay: `${Math.min(index, 4) * 14}ms` }}
        className={`animate-row-in rounded-xl border px-3 py-2.5 sm:px-3.5 sm:py-3 flex items-center gap-2.5 sm:gap-3 transition-colors ${rowStyle} ${
          isCurrent ? 'ring-2 ring-sky-400 border-sky-400' : ''
        }`}
      >
        <div className="flex items-center gap-1 min-w-[48px] sm:min-w-[54px] shrink-0">
          <span className={`font-mono-num font-bold text-sm sm:text-base ${rankTextColor}`}>
            #{entry.rank}
          </span>
          <MedalIcon rank={entry.rank} />
        </div>

        <div
          aria-hidden="true"
          className={`w-9 h-9 rounded-full flex items-center justify-center font-bold text-sm shrink-0 ${avatarStyle}`}
        >
          {initial}
        </div>

        <div className="min-w-0 flex-1 grid grid-cols-1 sm:grid-cols-[1fr_auto] sm:items-center gap-0.5 sm:gap-3">
          <div className="truncate font-semibold text-sm sm:text-[15px]">{entry.name}</div>
          <div className="text-xs sm:text-sm text-slate-300/90 truncate sm:text-right">
            {entry.className}
          </div>
        </div>

        <div className={`font-mono-num font-extrabold text-base sm:text-lg text-right shrink-0 pl-1 ${scoreColor}`}>
          {entry.score}
        </div>
      </div>
    );
  };

  return (
    <section
      aria-labelledby="leaderboard-heading"
      className="bg-[#0c1a2a]/90 border border-[#1d324a] rounded-2xl p-4 sm:p-6 shadow-[0_16px_40px_rgba(0,0,0,0.35)]"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 mb-3.5">
        <h2 id="leaderboard-heading" className="text-lg sm:text-xl font-bold text-slate-50">
          Bảng xếp hạng
        </h2>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExportExcel}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-500/40 text-emerald-300 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <Download className="w-4 h-4 shrink-0" />
            <span>Xuất Excel / Sheets</span>
          </button>

          <button
            type="button"
            onClick={onOpenReset}
            className="min-h-[44px] px-3 py-2 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/40 text-red-300 text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
          >
            <RotateCcw className="w-4 h-4 shrink-0" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {exportNotice && (
        <div className="mb-3.5 rounded-xl bg-sky-500/12 border border-sky-400/35 px-3.5 py-2.5 text-xs sm:text-sm text-sky-200 flex flex-wrap items-center justify-between gap-2">
          <span>{exportNotice}</span>
          <button
            type="button"
            onClick={handleCopyForGoogleSheets}
            className="min-h-[36px] px-2.5 py-1 rounded-lg bg-sky-400/20 hover:bg-sky-400/30 border border-sky-400/40 text-sky-200 font-semibold inline-flex items-center gap-1.5 cursor-pointer"
          >
            {copiedTsv ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            <span>{copiedTsv ? 'Đã sao chép' : 'Sao chép dán Google Sheets'}</span>
          </button>
        </div>
      )}

      {/* Mode Tabs */}
      <div
        role="tablist"
        aria-label="Chọn bảng xếp hạng theo chế độ"
        className="flex flex-nowrap items-center gap-1.5 overflow-x-auto no-scrollbar pb-1 mb-3.5"
      >
        {TABS.map((tab) => {
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onTabChange(tab.id)}
              className={`min-h-[44px] px-3.5 py-2 rounded-full text-xs sm:text-[13px] font-semibold whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-gradient-to-r from-[#34d399] to-[#38bdf8] text-slate-950 shadow-sm'
                  : 'bg-[#102236] text-slate-300 hover:text-slate-50 border border-[#1e354f]'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {entries.length === 0 ? (
        <div className="text-center text-slate-400 py-8 px-4 border border-dashed border-[#1e354f] bg-[#081320]/60 rounded-xl text-sm sm:text-base">
          Chưa có ai trên bảng xếp hạng
        </div>
      ) : (
        <div>
          <div className="flex items-center gap-3 px-3 pb-2 text-xs font-semibold uppercase tracking-wide text-slate-400">
            <span className="min-w-[48px] sm:min-w-[54px]">Hạng</span>
            <span className="w-9 shrink-0" aria-hidden="true" />
            <span className="flex-1">Tên · Lớp</span>
            <span className="text-right shrink-0">
              {activeTab === 'total' ? 'Tổng điểm' : 'Điểm'}
            </span>
          </div>

          <div className="space-y-2.5">
            {top10.map((entry, idx) => renderRow(entry, idx))}

            {currentPlayerOutsideTop10 && (
              <>
                <div className="text-center text-slate-400 font-bold tracking-widest py-0.5 select-none">
                  ...
                </div>
                {renderRow(currentPlayerOutsideTop10, 10)}
              </>
            )}
          </div>
        </div>
      )}
    </section>
  );
}
