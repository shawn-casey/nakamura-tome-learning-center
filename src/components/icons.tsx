// A few drawn icons, one stroke weight, so the UI doesn't lean on text glyphs.
interface P {
  size?: number;
  className?: string;
}

const base = (size: number, className?: string) => ({
  width: size,
  height: size,
  viewBox: '0 0 16 16',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.75,
  strokeLinecap: 'round' as const,
  strokeLinejoin: 'round' as const,
  'aria-hidden': true,
  className: `icon${className ? ` ${className}` : ''}`,
});

export const IconCheck = ({ size = 14, className }: P) => (
  <svg {...base(size, className)}>
    <path d="M3.2 8.4 6.4 11.4 12.8 4.8" />
  </svg>
);

export const IconCross = ({ size = 14, className }: P) => (
  <svg {...base(size, className)}>
    <path d="M4 4l8 8M12 4l-8 8" />
  </svg>
);

export const IconNext = ({ size = 14, className }: P) => (
  <svg {...base(size, className)}>
    <path d="M6 3.5 10.5 8 6 12.5" />
  </svg>
);

export const IconPrev = ({ size = 14, className }: P) => (
  <svg {...base(size, className)}>
    <path d="M10 3.5 5.5 8 10 12.5" />
  </svg>
);
