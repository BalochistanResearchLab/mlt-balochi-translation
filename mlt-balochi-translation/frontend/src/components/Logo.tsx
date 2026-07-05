import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showWordmark?: boolean;
  wordmarkLight?: boolean;
}

const sizes = {
  sm: { icon: 32, title: 'text-[15px]', sub: 'text-[9px]', gap: 'gap-2' },
  md: { icon: 40, title: 'text-[18px]', sub: 'text-[10px]', gap: 'gap-2.5' },
  lg: { icon: 56, title: 'text-[24px]', sub: 'text-[12px]', gap: 'gap-3' },
  xl: { icon: 72, title: 'text-[32px]', sub: 'text-[14px]', gap: 'gap-4' },
};

const LogoMark: React.FC<{ px: number }> = ({ px }) => (
  <svg
    width={px}
    height={px}
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    style={{ flexShrink: 0 }}
    aria-hidden="true"
  >
    <defs>
      <linearGradient id="bairGrad" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#0ea5b7" />
        <stop offset="100%" stopColor="#14b8a6" />
      </linearGradient>
      <linearGradient id="bairDark" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stopColor="#0a2e3f" />
        <stop offset="100%" stopColor="#134e5e" />
      </linearGradient>
    </defs>
    {/* Rounded square with gradient */}
    <rect width="64" height="64" rx="16" fill="url(#bairDark)" />
    {/* Inner accent ring */}
    <rect x="4" y="4" width="56" height="56" rx="13" fill="none" stroke="url(#bairGrad)" strokeWidth="1.5" opacity="0.4" />
    {/* BAIR text */}
    <text
      x="32" y="40"
      textAnchor="middle"
      fontFamily="Georgia, serif"
      fontSize="26"
      fontWeight="800"
      fill="white"
      letterSpacing="1"
    >
      B
    </text>
    {/* Small AI dots accent */}
    <circle cx="20" cy="18" r="2" fill="#0ea5b7" opacity="0.8" />
    <circle cx="44" cy="18" r="2" fill="#14b8a6" opacity="0.6" />
    <circle cx="14" cy="48" r="1.5" fill="#0ea5b7" opacity="0.5" />
    <circle cx="50" cy="48" r="1.5" fill="#14b8a6" opacity="0.4" />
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
            className={`font-bold tracking-tight ${s.title} ${wordmarkLight ? 'text-white' : 'text-slate-900'}`}
          >
            BAIR
          </span>
          <span
            className={`font-medium tracking-wide ${s.sub} ${wordmarkLight ? 'text-cyan-400' : 'text-teal-600'}`}
          >
            Balochistan AI Research
          </span>
        </div>
      )}
    </div>
  );
};

export default Logo;
