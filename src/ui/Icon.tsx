import type { SVGProps } from 'react';

/** Own icon set (stroke icons, 24px grid). Add new icons to PATHS. */
const PATHS = {
  home: 'M3.5 10.5 12 3.5l8.5 7M5.5 9v10.5h4.5v-6h4v6h4.5V9',
  training: 'M6.5 6.5v11M17.5 6.5v11M3.5 9v6M20.5 9v6M6.5 12h11',
  coach: 'M12 3.5l1.9 4.6 4.6 1.9-4.6 1.9L12 16.5l-1.9-4.6L5.5 10l4.6-1.9L12 3.5ZM18.5 15.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8.8-2Z',
  analysis: 'M4 20.5h16.5M6.5 16.5v-4M11 16.5V7.5M15.5 16.5v-6.5M20 16.5V4.5',
  profile: 'M12 12a4.25 4.25 0 1 0 0-8.5 4.25 4.25 0 0 0 0 8.5ZM4 20.5c1.2-3.6 4.3-5.5 8-5.5s6.8 1.9 8 5.5',
  settings:
    'M12 15.25a3.25 3.25 0 1 0 0-6.5 3.25 3.25 0 0 0 0 6.5ZM19.4 13.5l1.6 1.2-1.8 3.1-1.9-.7a7.6 7.6 0 0 1-2.3 1.3l-.3 2.1h-3.6l-.3-2.1a7.6 7.6 0 0 1-2.3-1.3l-1.9.7-1.8-3.1 1.6-1.2a7.7 7.7 0 0 1 0-3L2.9 9.3l1.8-3.1 1.9.7a7.6 7.6 0 0 1 2.3-1.3l.3-2.1h3.6l.3 2.1a7.6 7.6 0 0 1 2.3 1.3l1.9-.7 1.8 3.1-1.6 1.2a7.7 7.7 0 0 1 0 3Z',
  grid: 'M4 4h6.5v6.5H4zM13.5 4H20v6.5h-6.5zM4 13.5h6.5V20H4zM13.5 13.5H20V20h-6.5z',
  chevronRight: 'm9.5 5.5 6.5 6.5-6.5 6.5',
  chevronLeft: 'm14.5 5.5-6.5 6.5 6.5 6.5',
  chevronUp: 'm5.5 14.5 6.5-6.5 6.5 6.5',
  chevronDown: 'm5.5 9.5 6.5 6.5 6.5-6.5',
  check: 'm5 12.5 4.5 4.5L19 7.5',
  close: 'M6 6l12 12M18 6 6 18',
  eye: 'M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12ZM12 14.75a2.75 2.75 0 1 0 0-5.5 2.75 2.75 0 0 0 0 5.5Z',
  eyeOff: 'M3.5 3.5l17 17M10 5.8A9.7 9.7 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a16 16 0 0 1-2.8 3.5M6.4 7.4A16 16 0 0 0 2.5 12S6 18.5 12 18.5a9 9 0 0 0 4.3-1.1M10 10a2.75 2.75 0 0 0 4 4',
  calendar: 'M4 6.5h16v14H4zM4 10.5h16M8.5 3.5v5M15.5 3.5v5',
  flame: 'M12 21c-3.9 0-6.5-2.6-6.5-6.2 0-3.1 2.1-5.1 3.6-7.3.5 1.6 1.4 2.6 2.6 3.1C11.4 7.4 12.6 5 15 3c.3 3.4 3.5 5.6 3.5 10.6 0 4.4-2.6 7.4-6.5 7.4Z',
  target: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8ZM12 12h.01',
  heart: 'M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7a4.3 4.3 0 0 1 7.5 2.8C19.5 15.4 12 20 12 20Z',
  moon: 'M19.5 14.5A7.5 7.5 0 1 1 9.5 4.5a6 6 0 0 0 10 10Z',
  food: 'M7 3.5v7.5M4.5 3.5V8a2.5 2.5 0 0 0 5 0V3.5M7 11v9.5M16.5 20.5V3.5c-2.2 1-3.5 3.6-3.5 7v2.5h3.5',
  trophy: 'M7.5 4.5h9v4a4.5 4.5 0 0 1-9 0v-4ZM7.5 6.5H4.5a3 3 0 0 0 3 3.5M16.5 6.5h3a3 3 0 0 1-3 3.5M12 13v3.5M8.5 20.5h7M9.5 16.5h5v4h-5z',
  bolt: 'M13 2.5 5 13.5h6l-1 8 8-11h-6l1-8Z',
  download: 'M12 4v11M7 10.5l5 5 5-5M4.5 19.5h15',
  upload: 'M12 15.5v-11M7 9l5-5 5 5M4.5 19.5h15',
  trash: 'M4.5 6.5h15M9.5 6.5V4h5v2.5M6.5 6.5l1 13h9l1-13M10 10.5v5.5M14 10.5v5.5',
  shield: 'M12 3.5 19.5 6v6c0 4.6-3.2 7.6-7.5 8.5C7.7 19.6 4.5 16.6 4.5 12V6L12 3.5Z',
  wifiOff: 'M3.5 3.5l17 17M8.5 15.2a5 5 0 0 1 6.1-.6M5 11.8A10 10 0 0 1 9 9.6M19 11.8a10 10 0 0 0-3.1-2M2 8.3a15 15 0 0 1 4.5-2.6M22 8.3A15 15 0 0 0 11 5M12 19.5h.01',
  info: 'M12 20.5a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17ZM12 11v5.5M12 7.75h.01',
  sliders: 'M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5',
  lock: 'M6 10.5h12v10H6zM8.5 10.5V7.5a3.5 3.5 0 0 1 7 0v3',
  sparkle: 'M12 4v4M12 16v4M4 12h4M16 12h4M6.5 6.5l2.5 2.5M15 15l2.5 2.5M17.5 6.5 15 9M9 15l-2.5 2.5',
  play: 'M7.5 5v14l11-7-11-7Z',
  pause: 'M8 5.5v13M16 5.5v13',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  search: 'M10.5 17.5a7 7 0 1 0 0-14 7 7 0 0 0 0 14ZM15.5 15.5 20.5 20.5',
  timer: 'M12 20.5a7.5 7.5 0 1 0 0-15 7.5 7.5 0 0 0 0 15ZM12 9v4.5l2.5 1.5M9.5 2.5h5',
  history: 'M3.5 12a8.5 8.5 0 1 0 2.5-6M3.5 4v4h4M12 8v4.5l3 1.5',
  swap: 'M4.5 8h13l-3.5-3.5M19.5 16h-13l3.5 3.5',
  edit: 'M4.5 19.5h4l10-10-4-4-10 10v4ZM13 7l4 4',
  image: 'M4 5h16v14H4zM4 15.5l4.5-4.5 4 4 2.5-2.5 5 5M15.5 9.5h.01',
  flag: 'M5.5 21V4M5.5 4.5h11l-2 4 2 4h-11',
  skip: 'M6 5.5 15 12l-9 6.5v-13ZM18 5.5v13',
  list: 'M8.5 6.5h11M8.5 12h11M8.5 17.5h11M4.5 6.5h.01M4.5 12h.01M4.5 17.5h.01',
  copy: 'M8.5 8.5h11v11h-11zM15.5 8.5V4.5h-11v11h4',
  map: 'M9 4.5 3.5 6.5v13L9 17.5l6 2 5.5-2v-13L15 6.5l-6-2ZM9 4.5v13M15 6.5v13',
} as const;

export type IconName = keyof typeof PATHS;

interface IconProps extends Omit<SVGProps<SVGSVGElement>, 'name'> {
  name: IconName;
  size?: number;
  /** Accessible label; without it the icon is decorative (aria-hidden). */
  label?: string;
}

export function Icon({ name, size = 22, label, strokeWidth = 1.75, ...rest }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
      {...rest}
    >
      <path d={PATHS[name]} />
    </svg>
  );
}
