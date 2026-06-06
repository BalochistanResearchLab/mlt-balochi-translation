import React from 'react';

interface LogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  showWordmark?: boolean;
  wordmarkLight?: boolean;
}

const sizes = {
  sm: { icon: 28, wordmark: 'text-[15px]', gap: 'gap-2' },
  md: { icon: 34, wordmark: 'text-[17px]', gap: 'gap-2.5' },
  lg: { icon: 44, wordmark: 'text-[22px]', gap: 'gap-3' },
  xl: { icon: 56, wordmark: 'text-[28px]', gap: 'gap-4' },
};

const Logo: React.FC<LogoProps> = ({ size = 'md', showWordmark = true, wordmarkLight = false }) => {
  const s = sizes[size];
  const px = s.icon;

  return (
    <div className={`flex items-center ${s.gap}`}>
      {/* Icon mark */}
      <svg
        width={px}
        height={px}
        viewBox="0 0 56 56"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        style={{ flexShrink: 0 }}
      >
        <defs>
          <linearGradient id="bg-grad" x1="0" y1="0" x2="56" y2="56" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#3B5BF6" />
            <stop offset="55%" stopColor="#1D8EF5" />
            <stop offset="100%" stopColor="#00C2FF" />
          </linearGradient>
          <linearGradient id="shine" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="white" stopOpacity="0.28" />
            <stop offset="100%" stopColor="white" stopOpacity="0" />
          </linearGradient>
          <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy="3" stdDeviation="4" floodColor="#1D8EF5" floodOpacity="0.45" />
          </filter>
        </defs>

        {/* Rounded square background */}
        <rect width="56" height="56" rx="14" fill="url(#bg-grad)" filter="url(#shadow)" />

        {/* Top shine highlight */}
        <rect width="56" height="28" rx="14" fill="url(#shine)" />
        <rect y="14" width="56" height="14" fill="url(#shine)" />

        {/* Stylised Z glyph — three bold strokes with arrow tips */}
        {/* Top bar with right-pointing arrowhead */}
        <path
          d="M14 17H38L42.5 17"
          stroke="white"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M38 13L43 17L38 21"
          stroke="white"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />

        {/* Diagonal bar */}
        <path
          d="M41 18L15 38"
          stroke="white"
          strokeWidth="3.5"
          strokeLinecap="round"
          opacity="0.85"
        />

        {/* Bottom bar with left-pointing arrowhead */}
        <path
          d="M42 39H18L13.5 39"
          stroke="white"
          strokeWidth="4"
          strokeLinecap="round"
        />
        <path
          d="M18 35L13 39L18 43"
          stroke="white"
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
        />
      </svg>

      {/* Wordmark */}
      {showWordmark && (
        <span
          className={`font-extrabold tracking-[-0.03em] leading-none select-none ${s.wordmark}
            ${wordmarkLight
              ? 'text-white'
              : 'bg-gradient-to-r from-[#2563EB] via-[#1D8EF5] to-[#06B6D4] bg-clip-text text-transparent'
            }`}
          style={{ fontVariantLigatures: 'none' }}
        >
          Zobán<span className={wordmarkLight ? 'text-white/70' : 'opacity-70'}>AI</span>
        </span>
      )}
    </div>
  );
};

export default Logo;
