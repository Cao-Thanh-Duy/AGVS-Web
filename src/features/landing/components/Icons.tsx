import type { SVGProps } from 'react';

type IconProps = SVGProps<SVGSVGElement>;

// Mọi icon cỡ 1em, màu theo currentColor → chỉnh bằng font-size / color của phần tử cha
const base = { width: '1em', height: '1em', 'aria-hidden': true } as const;

function Stroke({ d, ...props }: IconProps & { d: string }) {
  return (
    <svg
      {...base}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      <path d={d} />
    </svg>
  );
}

/** Logo AGVS: tàu bay nhìn từ trên xuống */
export function LogoMark(props: IconProps) {
  return (
    <svg {...base} viewBox="0 0 48 48" fill="currentColor" {...props}>
      <path d="M24 3c1.6 0 2.6 1.6 2.6 4v11.5l16.4 9.2v3.6l-16.4-4.6v9.4l4.6 3.4v3l-7.2-2.1-7.2 2.1v-3l4.6-3.4v-9.4L5 31.3v-3.6l16.4-9.2V7c0-2.4 1-4 2.6-4z" />
    </svg>
  );
}

export const ArrowRight = (p: IconProps) => <Stroke d="M5 12h14M13 6l6 6-6 6" {...p} />;
export const ArrowUpRight = (p: IconProps) => <Stroke d="M7 17 17 7M8 7h9v9" {...p} />;
export const ArrowDown = (p: IconProps) => <Stroke d="M12 5v14M6 13l6 6 6-6" {...p} />;
export const CloseIcon = (p: IconProps) => <Stroke d="M4 4l16 16M20 4 4 20" {...p} />;
export const MenuIcon = (p: IconProps) => <Stroke d="M4 6h16M4 12h16M4 18h16" {...p} />;
export const SunIcon = (p: IconProps) => (
  <Stroke
    d="M16 12a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"
    {...p}
  />
);
export const MoonIcon = (p: IconProps) => (
  <Stroke d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" {...p} />
);

export function PlayIcon(props: IconProps) {
  return (
    <svg {...base} viewBox="0 0 24 24" fill="currentColor" {...props}>
      <path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.4-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5Z" />
    </svg>
  );
}

export function CircleDot(props: IconProps) {
  return (
    <svg {...base} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.6} {...props}>
      <circle cx="12" cy="12" r="9" />
      <circle cx="12" cy="12" r="3.2" fill="currentColor" stroke="none" />
    </svg>
  );
}
