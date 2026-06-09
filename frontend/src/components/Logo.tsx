import React, { useId } from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showWordmark?: boolean;
  wordmarkLight?: boolean;
}

const sizes = {
  sm: { icon: 28, wordmark: 'text-[13px]', gap: 'gap-2' },
  md: { icon: 34, wordmark: 'text-[15px]', gap: 'gap-2.5' },
  lg: { icon: 44, wordmark: 'text-[19px]', gap: 'gap-3' },
  xl: { icon: 56, wordmark: 'text-[24px]', gap: 'gap-4' },
};

const Logo: React.FC<LogoProps> = ({ size = 'md', showWordmark = true, wordmarkLight = false }) => {
  // useId gives each instance unique IDs so gradient refs never clash
  const uid = useId().replace(/:/g, '');
  const bgId = `logo-bg-${uid}`;
  const shineId = `logo-shine-${uid}`;
  const shadowId = `logo-shadow-${uid}`;

  const s = sizes[size];
  const px = s.icon;

  return (
    <div className={`flex items-center ${s.gap}`}>
      <svg
        width={px}
        height={px}
        viewBox="0 0 56 56"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ flexShrink: 0 }}
      >
        <defs>
          <linearGradient id={bgId} x1="0" y1="0" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3B5BF6" />
            <stop offset="55%" stopColor="#1D8EF5" />
            <stop offset="100%" stopColor="#00C2FF" />
          </linearGradient>
          <linearGradient id={shineId} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="white" stopOpacity="0.18" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </linearGradient>
          <filter id={shadowId} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="2" stdDeviation="3" floodColor="#1D8EF5" floodOpacity="0.35" />
          </filter>
        </defs>

        {/* Background */}
        <rect width="56" height="56" rx="14" fill={`url(#${bgId})`} filter={`url(#${shadowId})`} />

        {/* Subtle top shine — kept light so background colour shows clearly */}
        <rect width="56" height="28" rx="14" fill={`url(#${shineId})`} />

        {/* Translation arrows icon */}
        <path d="M14 17H38L42.5 17" stroke="white" strokeWidth="4" strokeLinecap="round" />
        <path d="M38 13L43 17L38 21" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
        <path d="M41 18L15 38" stroke="white" strokeWidth="3.5" strokeLinecap="round" opacity="0.75" />
        <path d="M42 39H18L13.5 39" stroke="white" strokeWidth="4" strokeLinecap="round" />
        <path d="M18 35L13 39L18 43" stroke="white" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" fill="none" />
      </svg>

      {showWordmark && (
        <div className="flex flex-col leading-none select-none" style={{ fontVariantLigatures: 'none' }}>
          <span
            className={`font-extrabold tracking-[-0.02em] ${s.wordmark} ${wordmarkLight
                ? 'text-white'
                : 'bg-gradient-to-r from-[#2563EB] via-[#1D8EF5] to-[#06B6D4] bg-clip-text text-transparent'
              }`}
          >
            Balóchi-Látini{' '}
            <span className={wordmarkLight ? 'text-white/70' : 'opacity-60'}>AI</span>
          </span>
          <span
            className={`font-medium tracking-wide uppercase ${size === 'sm' ? 'text-[9px]' : size === 'md' ? 'text-[10px]' : 'text-[11px]'
              } ${wordmarkLight ? 'text-white/40' : 'text-slate-400'}`}
          >
            Translation
          </span>
        </div>
      )}
    </div>
  );
};

export default Logo;