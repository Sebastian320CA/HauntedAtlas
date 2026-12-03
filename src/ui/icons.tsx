import type { SVGProps } from "react";

type IconProps = SVGProps<SVGSVGElement> & { size?: number };

const Svg = ({ size = 20, children, ...rest }: IconProps & { children: React.ReactNode }) => (
  <svg
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth={1.7}
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    focusable="false"
    {...rest}
  >
    {children}
  </svg>
);

export const CameraIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 8h3l1.6-2.4h6.8L17 8h3v11H4z" />
    <circle cx="12" cy="13.2" r="3.6" />
  </Svg>
);
export const UploadIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M12 15V4M7.5 8.5 12 4l4.5 4.5M5 15v4h14v-4" />
  </Svg>
);
export const PlayIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M8 5.5v13l10.5-6.5z" fill="currentColor" stroke="none" />
  </Svg>
);
export const StopIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="6.5" y="6.5" width="11" height="11" rx="1.5" fill="currentColor" stroke="none" />
  </Svg>
);
export const PauseIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="6.5" y="5.5" width="4" height="13" rx="1" fill="currentColor" stroke="none" />
    <rect x="13.5" y="5.5" width="4" height="13" rx="1" fill="currentColor" stroke="none" />
  </Svg>
);
export const SkipIcon = ({ dir = "next", ...p }: IconProps & { dir?: "next" | "previous" }) => (
  <Svg {...p}>
    <g transform={dir === "previous" ? "matrix(-1 0 0 1 24 0)" : undefined}>
      <path d="M6 5.5v13l9-6.5z" fill="currentColor" stroke="none" />
      <rect x="16" y="5.5" width="2.6" height="13" rx="0.8" fill="currentColor" stroke="none" />
    </g>
  </Svg>
);
export const VoiceIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 10v4h3.5L13 18V6L8.5 10z" />
    <path d="M16 9.2a4 4 0 0 1 0 5.6M18.6 6.8a7.5 7.5 0 0 1 0 10.4" />
  </Svg>
);
export const MuteIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 10v4h3.5L13 18V6L8.5 10z" />
    <path d="m16.5 9.5 5 5m0-5-5 5" />
  </Svg>
);
export const CloseIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="m6 6 12 12M18 6 6 18" />
  </Svg>
);
export const PageIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M6 3.5h8.5L19 8v12.5H6z" />
    <path d="M14 3.5V8h5M9 12h7M9 15.5h7" />
  </Svg>
);
export const BookIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M5 4.5h10.5a3 3 0 0 1 3 3V20H8a3 3 0 0 1-3-3z" />
    <path d="M5 17a3 3 0 0 1 3-3h10.5M9 8h6" />
  </Svg>
);
export const ChevronIcon = ({ dir = "right", ...p }: IconProps & { dir?: "left" | "right" }) => (
  <Svg {...p}>
    <path d={dir === "right" ? "m9 5 7 7-7 7" : "m15 5-7 7 7 7"} />
  </Svg>
);
export const GlobeIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M3.5 12h17M12 3.5c2.6 2.4 3.8 5.2 3.8 8.5s-1.2 6.1-3.8 8.5c-2.6-2.4-3.8-5.2-3.8-8.5S9.4 5.9 12 3.5z" />
  </Svg>
);
export const EyeIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" />
    <circle cx="12" cy="12" r="3" />
  </Svg>
);
export const ResetIcon = (p: IconProps) => (
  <Svg {...p}>
    <path d="M4 12a8 8 0 1 0 2.4-5.7M4 4v4.5h4.5" />
  </Svg>
);
export const InfoIcon = (p: IconProps) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="8.5" />
    <path d="M12 11v5.5M12 7.6v.2" />
  </Svg>
);
export const LockIcon = (p: IconProps) => (
  <Svg {...p}>
    <rect x="5.5" y="10.5" width="13" height="9.5" rx="1.5" />
    <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" />
  </Svg>
);

/** The Haunted Atlas seal: a compass rose sewn with red thread. */
export const Sigil = ({ size = 34 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" focusable="false">
    <circle cx="24" cy="24" r="21" fill="#15110d" stroke="#b08d57" strokeWidth="1.5" />
    <circle cx="24" cy="24" r="16.5" fill="none" stroke="#b08d57" strokeOpacity=".45" strokeDasharray="1.5 2.5" />
    <path d="M24 6 27 21 42 24 27 27 24 42 21 27 6 24 21 21z" fill="#ecdfc2" />
    <path d="M24 6 27 21 24 24zM42 24 27 27 24 24zM24 42 21 27 24 24zM6 24 21 21 24 24z" fill="#b08d57" />
    <path d="M12 36 36 12" stroke="#c8372d" strokeWidth="1.8" strokeDasharray="3 2.4" />
    <path d="M15.5 30.5l3 3m2-8 3 3m2-8 3 3m2-8 3 3" stroke="#c8372d" strokeWidth="1.4" strokeLinecap="round" />
    <circle cx="24" cy="24" r="2.2" fill="#8e1c1c" stroke="#ecdfc2" strokeWidth=".8" />
  </svg>
);
