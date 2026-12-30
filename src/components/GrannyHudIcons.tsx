import React from 'react';

interface IconProps {
  className?: string;
}

const dropShadowStyle: React.CSSProperties = {
  filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.88))',
};

/** Exact Granny-style solid white standing / crouching human silhouette */
export const StanceIcon: React.FC<{ crouching: boolean; className?: string }> = ({
  crouching,
  className = 'w-11 h-14',
}) => (
  <svg
    viewBox="0 0 64 112"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={dropShadowStyle}
    aria-hidden="true"
  >
    {crouching ? (
      <g fill="#FFFFFF">
        <circle cx="36" cy="30" r="8.5" />
        <path d="M29 41c4-2 10-1 14 2l7 14c1.5 3 .5 6.5-2 7.5-2.2.8-4.5-.5-5.8-2.6l-3.4-6-3 12 8.5 14.5c1.6 2.7 1.3 6.2-.8 8.3l-2.6 2.5c-1.8 1.8-4.8 1.6-6.2-.4l-1.5-2.1 2-3.5-5.8-9.8-8.2 14.2c-1.5 2.5-4.7 3.4-7.2 2s-3.2-4.6-1.9-7.1L23 64l3-19c.6-2 1.8-3.4 3-4z" />
      </g>
    ) : (
      <g fill="#FFFFFF">
        <circle cx="32" cy="14" r="8.5" />
        <path d="M22 25c2.5-2 7-2.6 10-2.6s7.5.6 10 2.6c4.2 3.2 6.8 9 7.8 18.2l1.2 14.8c.2 2.4-1.3 4.2-3.2 4.2-1.8 0-3.2-1.5-3.4-3.7l-1.5-15.5-2.2-1.2-1.6 22.8 4.4 36.2c.4 3-.9 5.5-3.6 5.8-2.6.2-4.6-1.8-5.1-4.8L32 69l-2.8 32c-.5 3-2.5 5-5.1 4.8-2.7-.3-4-2.8-3.6-5.8l4.4-36.2-1.6-22.8-2.2 1.2-1.5 15.5c-.2 2.2-1.6 3.7-3.4 3.7-1.9 0-3.4-1.8-3.2-4.2l1.2-14.8C15.2 34 17.8 28.2 22 25z" />
      </g>
    )}
  </svg>
);

/** Exact thin white rounded-square frame containing diagonal wrench/spanner */
export const WrenchBoxIcon: React.FC<IconProps> = ({ className = 'w-12 h-12' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={dropShadowStyle}
    aria-hidden="true"
  >
    <rect x="4" y="4" width="56" height="56" rx="5" stroke="#FFFFFF" strokeWidth="2.8" />
    <path
      d="M42.8 15.2c-3.9-1.2-8.2.2-10.7 3.4-2.2 2.8-2.6 6.6-1.1 9.9L14.2 45.3c-1.8 1.8-1.8 4.6 0 6.4s4.6 1.8 6.4 0l16.8-16.8c3.3 1.5 7.1 1.1 9.9-1.1 3.2-2.5 4.6-6.8 3.4-10.7l-6.1 6.1-5.8-1.4-1.4-5.8 5.4-6.8z"
      stroke="#FFFFFF"
      strokeWidth="3.2"
      strokeLinejoin="round"
      strokeLinecap="round"
    />
  </svg>
);

/** Exact large solid pure-white open 5-finger Granny interact hand silhouette */
export const InteractHandIcon: React.FC<IconProps> = ({ className = 'w-24 h-24' }) => (
  <svg
    viewBox="0 0 120 120"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={{ filter: 'drop-shadow(0 2px 6px rgba(0,0,0,0.72))' }}
    aria-hidden="true"
  >
    <g fill="#FFFFFF" transform="rotate(-8 60 60)">
      <path d="M29 73c-3.5-8.5-7.6-18-9.8-24.2-1.4-4 1-7.8 4.7-7.7 3.1.1 5.6 2.5 7.4 6.8l7.2 17.5 1.2-1.2L37 31.8c-.4-4.2 2-7.5 5.6-7.6 3.5-.1 6.1 2.7 6.5 6.8l2.8 25.5 2-.1 3.6-32.2c.5-4.3 3.3-7.2 6.8-6.8 3.5.4 5.9 3.6 5.5 7.8L66.8 57l2 .4 7.7-29.4c1-3.9 4.2-6.2 7.5-5.3 3.2.9 5 4.4 4 8.3l-7.2 29.2 1.8.8L95 39.2c1.8-3.4 5.5-4.8 8.3-3.1 2.9 1.7 3.8 5.6 2.1 9.1L92 73.5c-4.2 9.4-8.2 17.8-13.5 23.4-6.4 6.8-16.2 9.8-26 8.3-9.5-1.5-16.8-7.4-20.5-16.6L29 73z" />
    </g>
  </svg>
);

/** Exact bottom-left camera viewfinder brackets + lens dot */
export const CameraViewfinderIcon: React.FC<IconProps> = ({ className = 'w-8 h-8' }) => (
  <svg
    viewBox="0 0 48 48"
    fill="none"
    xmlns="http://www.w3.org/2000/svg"
    className={className}
    style={dropShadowStyle}
    aria-hidden="true"
  >
    <path
      d="M17 8h-3.5C10.5 8 8 10.5 8 13.5V17M31 8h3.5C37.5 8 40 10.5 40 13.5V17M8 31v3.5C8 37.5 10.5 40 13.5 40H17M40 31v3.5"
      stroke="#FFFFFF"
      strokeWidth="4.2"
      strokeLinecap="round"
    />
    <circle cx="24" cy="24" r="6.8" fill="#FFFFFF" />
    <circle cx="34.5" cy="34.5" r="3.4" fill="#FFFFFF" />
  </svg>
);

/** Minimalist white shotgun silhouette */
export const ShotgunIcon: React.FC<IconProps> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} style={dropShadowStyle} aria-hidden="true">
    <path
      d="M5 27l8-6h29v4H23l-3 5-5 1-3 7H6l2-7-3-4z"
      fill="#FFFFFF"
    />
    <rect x="24" y="25" width="9" height="3" rx="1" fill="#FFFFFF" />
  </svg>
);

/** Minimalist white pepper spray canister + mist lines */
export const PepperSprayIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} style={dropShadowStyle} aria-hidden="true">
    <rect x="11" y="18" width="16" height="23" rx="3" stroke="#FFFFFF" strokeWidth="3.2" fill="#FFFFFF" fillOpacity="0.9" />
    <rect x="15" y="11" width="8" height="6" rx="1.5" fill="#FFFFFF" />
    <path d="M27 13l9-4M28 15l10 1M27 18l8 5" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
  </svg>
);

/** Minimalist white reload circular arrow + shell */
export const ReloadShellIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} style={dropShadowStyle} aria-hidden="true">
    <path
      d="M36 18a13 13 0 1 0 1 11"
      stroke="#FFFFFF"
      strokeWidth="3.4"
      strokeLinecap="round"
    />
    <path d="M36 9v10h-10" stroke="#FFFFFF" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round" />
    <rect x="21.5" y="17" width="5" height="14" rx="1.5" fill="#FFFFFF" />
  </svg>
);

/** Minimalist white flashlight + beam rays */
export const FlashlightIcon: React.FC<{ on: boolean; className?: string }> = ({
  on,
  className = 'w-5 h-5',
}) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} style={dropShadowStyle} aria-hidden="true">
    <path d="M9 28l11-11 7 7-11 11a4 4 0 0 1-5.6 0l-1.4-1.4a4 4 0 0 1 0-5.6z" fill="#FFFFFF" />
    <path d="M21 15l6-4 10 10-4 6-12-12z" fill="#FFFFFF" />
    {on && (
      <path d="M31 11l6-5M36 16l7-1M37 23l6 4" stroke="#FFFFFF" strokeWidth="2.8" strokeLinecap="round" />
    )}
  </svg>
);

/** Minimalist white sprint double chevron */
export const SprintIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} style={dropShadowStyle} aria-hidden="true">
    <path
      d="M11 13l11 11-11 11M25 13l11 11-11 11"
      stroke="#FFFFFF"
      strokeWidth="4.2"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
  </svg>
);

/** Minimalist white pause bars */
export const PauseBarsIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} style={dropShadowStyle} aria-hidden="true">
    <rect x="13" y="10" width="7" height="28" rx="2" fill="#FFFFFF" />
    <rect x="28" y="10" width="7" height="28" rx="2" fill="#FFFFFF" />
  </svg>
);

/** Minimalist white speaker mute/unmute */
export const SpeakerIcon: React.FC<{ muted: boolean; className?: string }> = ({
  muted,
  className = 'w-5 h-5',
}) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} style={dropShadowStyle} aria-hidden="true">
    <path d="M9 19h8l10-9v28l-10-9H9V19z" fill="#FFFFFF" />
    {muted ? (
      <path d="M32 18l10 12M42 18L32 30" stroke="#FFFFFF" strokeWidth="3.6" strokeLinecap="round" />
    ) : (
      <path
        d="M32 17c3 4 3 10 0 14M37 12c6 7 6 17 0 24"
        stroke="#FFFFFF"
        strokeWidth="3.2"
        strokeLinecap="round"
      />
    )}
  </svg>
);

/** Minimalist white inventory bag outline */
export const BagIcon: React.FC<IconProps> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 48 48" fill="none" className={className} style={dropShadowStyle} aria-hidden="true">
    <path d="M17 17v-3a7 7 0 0 1 14 0v3" stroke="#FFFFFF" strokeWidth="3.2" strokeLinecap="round" />
    <rect x="10" y="17" width="28" height="22" rx="4" stroke="#FFFFFF" strokeWidth="3.2" />
    <line x1="10" y1="25" x2="38" y2="25" stroke="#FFFFFF" strokeWidth="2.8" />
  </svg>
);
