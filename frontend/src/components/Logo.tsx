import React, { useId } from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showWordmark?: boolean;
  wordmarkLight?: boolean;
}

const sizes = {
  sm: { icon: 26, title: 'text-[13px]', sub: 'text-[9px]', gap: 'gap-2' },
  md: { icon: 34, title: 'text-[16px]', sub: 'text-[10px]', gap: 'gap-2.5' },
  lg: { icon: 48, title: 'text-[22px]', sub: 'text-[11px]', gap: 'gap-3' },
  xl: { icon: 60, title: 'text-[28px]', sub: 'text-[12px]', gap: 'gap-4' },
};

const LogoMark: React.FC<{ px: number }> = ({ px }) => (
  <svg
    width={px}
    height={px}
    viewBox="0 0 56 56"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={{ flexShrink: 0 }}
    aria-hidden="true"
  >
    <rect width="56" height="56" rx="13" fill="#2563EB" />
    {/* Top arrow → */}
    <path d="M13 19H35" stroke="white" strokeWidth="4" strokeLinecap="round" />
    <path d="M35 15L42 19L35 23" stroke="white" strokeWidth="3.5"
      strokeLinecap="round" strokeLinejoin="round" />
    {/* Diagonal cross stroke */}
    <line x1="39" y1="21" x2="17" y2="37"
      stroke="white" strokeWidth="3" strokeLinecap="round" opacity="0.5" />
    {/* Bottom arrow ← */}
    <path d="M43 37H21" stroke="white" strokeWidth="4" strokeLinecap="round" />
    <path d="M21 33L14 37L21 41" stroke="white" strokeWidth="3.5"
      strokeLinecap="round" strokeLinejoin="round" />
  </svg>
);

const Logo: React.FC<LogoProps> = ({
  size = 'md',
  showWordmark = true,
  wordmarkLight = false,
}) => {
  const s = sizes[size];

  return (
    <div className={`flex items-center ${s.gap}`}>
      <LogoMark px={s.icon} />

      {showWordmark && (
        <div className="flex flex-col leading-none select-none">
          <span
            className={`font-medium tracking-tight ${s.title} ${wordmarkLight ? 'text-white' : 'text-slate-900'
              }`}
          >
            Balóchi-Látini{' '}
            <span
              className={
                wordmarkLight ? 'text-white/35' : 'text-slate-400 font-normal'
              }
            >
              AI
            </span>
          </span>
          <span
            className={`font-medium tracking-widest uppercase ${s.sub} ${wordmarkLight ? 'text-blue-400' : 'text-blue-600'
              }`}
          >
            Translation
          </span>
        </div>
      )}
    </div>
  );
};

export default Logo;