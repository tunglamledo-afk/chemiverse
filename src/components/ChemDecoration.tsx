import { useState } from 'react';
import { playClickFx } from '../utils/soundFx.ts';

interface ElementShowcaseItem {
  number: number;
  symbol: string;
  name: string;
  group: string;
  fact: string;
  accent: string;
}

const SHOWCASE_ELEMENTS: ElementShowcaseItem[] = [
  {
    number: 1,
    symbol: 'H',
    name: 'Hidro',
    group: 'Phi kim',
    fact: 'Nguyên tố nhẹ nhất vũ trụ, thành phần chính tạo nên nước (H₂O) và khí H₂.',
    accent: 'from-sky-400/25 to-cyan-500/10 border-sky-400/50 text-sky-300',
  },
  {
    number: 6,
    symbol: 'C',
    name: 'Cacbon',
    group: 'Nhóm IVA',
    fact: 'Nền tảng của mọi hợp chất hữu cơ, tạo kim cương, than chì và khí CO₂.',
    accent: 'from-emerald-400/25 to-teal-500/10 border-emerald-400/50 text-emerald-300',
  },
  {
    number: 8,
    symbol: 'O',
    name: 'Oxi',
    group: 'Nhóm VIA',
    fact: 'Chiếm ~21% khí quyển và là nguyên tố phổ biến nhất trong vỏ Trái Đất.',
    accent: 'from-cyan-400/25 to-blue-500/10 border-cyan-400/50 text-cyan-300',
  },
  {
    number: 11,
    symbol: 'Na',
    name: 'Natri',
    group: 'Kim loại kiềm',
    fact: 'Kim loại mềm màu trắng bạc, phản ứng mãnh liệt với nước tạo kiềm NaOH và H₂.',
    accent: 'from-amber-400/25 to-orange-500/10 border-amber-400/50 text-amber-300',
  },
  {
    number: 17,
    symbol: 'Cl',
    name: 'Clo',
    group: 'Halogen',
    fact: 'Phi kim hoạt động mạnh, kết hợp với Natri tạo muối ăn NaCl và axit HCl.',
    accent: 'from-lime-400/25 to-emerald-500/10 border-lime-400/50 text-lime-300',
  },
  {
    number: 10,
    symbol: 'Ne',
    name: 'Neon',
    group: 'Khí hiếm',
    fact: 'Khí trơ bền vững với lớp vỏ electron bão hòa, phát sáng đỏ cam trong ống phóng điện.',
    accent: 'from-violet-400/25 to-indigo-500/10 border-violet-400/50 text-violet-300',
  },
];

export function AmbientChemBackdrop() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden z-0"
    >
      {/* Subtle hexagonal molecular lattice pattern */}
      <svg className="w-full h-full opacity-[0.045]" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <pattern id="chem-hex-grid" width="60" height="52" patternUnits="userSpaceOnUse">
            <path
              d="M30 0 L60 15 L60 37 L30 52 L0 37 L0 15 Z"
              fill="none"
              stroke="#38bdf8"
              strokeWidth="1"
            />
          </pattern>
        </defs>
        <rect width="100%" height="100%" fill="url(#chem-hex-grid)" />
      </svg>
    </div>
  );
}

export function ChemHeroShowcase() {
  const [selectedSymbol, setSelectedSymbol] = useState<string>('H');
  const activeElement =
    SHOWCASE_ELEMENTS.find((el) => el.symbol === selectedSymbol) ?? SHOWCASE_ELEMENTS[0];

  const handleSelectElement = (symbol: string) => {
    playClickFx();
    setSelectedSymbol(symbol);
  };

  return (
    <div className="bg-[#0c1a2a]/85 border border-[#1d324a] rounded-2xl p-5 sm:p-6 shadow-[0_16px_40px_rgba(0,0,0,0.35)] relative overflow-hidden">
      {/* Subtle corner glow */}
      <div
        aria-hidden="true"
        className="absolute -top-20 -right-20 w-56 h-56 rounded-full bg-teal-400/10 blur-3xl pointer-events-none"
      />

      <div className="flex flex-col sm:flex-row items-center gap-5">
        {/* Animated Bohr Atom Illustration */}
        <div className="relative w-36 h-36 sm:w-40 sm:h-40 shrink-0 flex items-center justify-center animate-float-slow">
          <svg viewBox="0 0 160 160" className="w-full h-full" aria-hidden="true">
            <defs>
              <radialGradient id="nucleusGlow" cx="50%" cy="50%" r="50%">
                <stop offset="0%" stopColor="#34d399" stopOpacity="0.95" />
                <stop offset="65%" stopColor="#0ea5e9" stopOpacity="0.7" />
                <stop offset="100%" stopColor="#0ea5e9" stopOpacity="0" />
              </radialGradient>
            </defs>

            {/* Glow */}
            <circle cx="80" cy="80" r="28" fill="url(#nucleusGlow)" />

            {/* Orbit 1 */}
            <g className="animate-orbit">
              <ellipse
                cx="80"
                cy="80"
                rx="64"
                ry="24"
                transform="rotate(30 80 80)"
                fill="none"
                stroke="#38bdf8"
                strokeOpacity="0.35"
                strokeWidth="1.5"
              />
              <circle cx="135" cy="112" r="4.5" fill="#38bdf8" />
            </g>

            {/* Orbit 2 */}
            <g className="animate-orbit-reverse">
              <ellipse
                cx="80"
                cy="80"
                rx="64"
                ry="24"
                transform="rotate(-30 80 80)"
                fill="none"
                stroke="#34d399"
                strokeOpacity="0.4"
                strokeWidth="1.5"
              />
              <circle cx="25" cy="112" r="4.5" fill="#34d399" />
            </g>

            {/* Orbit 3 */}
            <g className="animate-orbit">
              <ellipse
                cx="80"
                cy="80"
                rx="64"
                ry="24"
                transform="rotate(90 80 80)"
                fill="none"
                stroke="#a855f7"
                strokeOpacity="0.32"
                strokeWidth="1.5"
              />
              <circle cx="80" cy="16" r="4" fill="#c084fc" />
            </g>

            {/* Core Nucleus */}
            <circle cx="80" cy="80" r="14" fill="#0c1a2a" stroke="#34d399" strokeWidth="2.5" />
            <text
              x="80"
              y="85"
              textAnchor="middle"
              fontSize="13"
              fontWeight="800"
              fill="#e2e8f0"
            >
              {activeElement.symbol}
            </text>
          </svg>
        </div>

        {/* Interactive Periodic Tiles */}
        <div className="flex-1 w-full min-w-0">
          <div className="text-xs font-bold uppercase tracking-wider text-emerald-400 mb-2">
            Khám phá nhanh nguyên tố
          </div>

          <div className="grid grid-cols-3 gap-2">
            {SHOWCASE_ELEMENTS.map((el) => {
              const selected = el.symbol === activeElement.symbol;
              return (
                <button
                  key={el.symbol}
                  type="button"
                  onClick={() => handleSelectElement(el.symbol)}
                  aria-pressed={selected}
                  className={`min-h-[58px] rounded-xl border p-2 text-left transition-all active:scale-95 cursor-pointer bg-gradient-to-br ${
                    selected
                      ? `${el.accent} ring-2 ring-teal-300/80 animate-pop`
                      : 'from-[#102236] to-[#0b1726] border-[#1e354f] hover:border-sky-400/60 text-slate-200'
                  }`}
                >
                  <div className="flex items-center justify-between text-[11px] opacity-80 font-mono-num">
                    <span>{el.number}</span>
                  </div>
                  <div className="text-lg font-extrabold leading-tight">{el.symbol}</div>
                  <div className="text-[11px] truncate opacity-90">{el.name}</div>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Interactive Fact Readout */}
      <div
        key={activeElement.symbol}
        className="mt-4 rounded-xl bg-[#081320] border border-[#1e354f] px-4 py-3 animate-row-in"
      >
        <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
          <span className="text-sm font-bold text-white">
            {activeElement.name} ({activeElement.symbol}) · Z = {activeElement.number}
          </span>
          <span className="text-xs font-semibold text-[#34d399]">{activeElement.group}</span>
        </div>
        <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">{activeElement.fact}</p>
      </div>
    </div>
  );
}
