import React from 'react';
import { cn } from '../../lib/utils.ts';

export type EmptySpotKind =
  | 'cycles'
  | 'trend'
  | 'kicks'
  | 'appointments'
  | 'reminders'
  | 'calendar'
  | 'journal';

interface EmptyStateSpotProps {
  kind: EmptySpotKind;
  className?: string;
}

export const EmptyStateSpot: React.FC<EmptyStateSpotProps> = ({ kind, className }) => {
  const baseClass = cn('h-24 w-32 select-none', className);

  switch (kind) {
    case 'cycles':
      return (
        <svg viewBox="0 0 140 100" className={baseClass} fill="none" aria-hidden="true">
          <ellipse cx="70" cy="54" rx="52" ry="38" fill="#FFF1F4" />
          <circle cx="70" cy="50" r="28" stroke="#F0BCCB" strokeWidth="1.5" strokeDasharray="3 4" />
          <path
            d="M70 28c-9 12-16 20-16 29a16 16 0 0 0 32 0c0-9-7-17-16-29Z"
            fill="#FCE4EB"
            stroke="#D94B70"
            strokeWidth="2"
          />
          <path
            d="M65 56c0 4 3 7 6 7"
            stroke="#FFFFFF"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M34 62c6-10 15-10 20-1-7 4-14 5-20 1Zm72 0c-6-10-15-10-20-1 7 4 14 5 20 1Z"
            fill="#DDEBDD"
            stroke="#396142"
            strokeOpacity="0.6"
            strokeWidth="1.5"
          />
          <path
            d="M101 25a8 8 0 1 1-9 11 7 7 0 0 0 9-11Z"
            fill="#EAE3F8"
            stroke="#7A5FA6"
            strokeWidth="1.4"
          />
        </svg>
      );

    case 'trend':
      return (
        <svg viewBox="0 0 140 100" className={baseClass} fill="none" aria-hidden="true">
          <ellipse cx="70" cy="58" rx="52" ry="32" fill="#FFF1F4" />
          <line x1="28" y1="74" x2="112" y2="74" stroke="#EBC4D0" strokeWidth="2" strokeLinecap="round" />
          <rect x="36" y="54" width="12" height="20" rx="6" fill="#F8D0DC" />
          <rect x="56" y="42" width="12" height="32" rx="6" fill="#EBA4B9" />
          <rect x="76" y="34" width="12" height="40" rx="6" fill="#D94B70" fillOpacity="0.82" />
          <rect x="96" y="46" width="12" height="28" rx="6" fill="#EAE3F8" stroke="#A690CF" strokeWidth="1.2" strokeDasharray="3 2" />
          <path
            d="M36 46c12-10 26-14 40-20 10-4 20-4 30 6"
            stroke="#B83257"
            strokeWidth="1.7"
            strokeDasharray="3 3"
            strokeLinecap="round"
          />
          <circle cx="82" cy="24" r="5" fill="#FCE4EB" stroke="#D94B70" strokeWidth="1.5" />
          <circle cx="82" cy="24" r="1.8" fill="#D94B70" />
        </svg>
      );

    case 'kicks':
      return (
        <svg viewBox="0 0 140 100" className={baseClass} fill="none" aria-hidden="true">
          <ellipse cx="70" cy="58" rx="54" ry="22" fill="#EAE3F8" fillOpacity="0.45" />
          <ellipse cx="70" cy="58" rx="40" ry="15" stroke="#B6A0DC" strokeWidth="1.5" strokeDasharray="4 3" />
          <ellipse cx="70" cy="58" rx="24" ry="9" stroke="#D94B70" strokeOpacity="0.55" strokeWidth="1.5" />
          <path
            d="M70 30c-5 8-5 17 0 23 5-6 5-15 0-23Z"
            fill="#FCE4EB"
            stroke="#D94B70"
            strokeWidth="1.7"
          />
          <path
            d="M70 53c-9-3-16-10-16-18 8 2 14 9 16 18Zm0 0c9-3 16-10 16-18-8 2-14 9-16 18Z"
            fill="#FFF1F4"
            stroke="#D94B70"
            strokeWidth="1.5"
          />
          <path
            d="M52 57c6 3 12 4 18 4s12-1 18-4"
            stroke="#396142"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeOpacity="0.65"
          />
          <circle cx="42" cy="36" r="2.2" fill="#D94B70" fillOpacity="0.45" />
          <circle cx="101" cy="32" r="3" fill="#7A5FA6" fillOpacity="0.4" />
        </svg>
      );

    case 'appointments':
      return (
        <svg viewBox="0 0 140 100" className={baseClass} fill="none" aria-hidden="true">
          <ellipse cx="70" cy="58" rx="50" ry="30" fill="#FFF1F4" />
          <rect x="40" y="24" width="60" height="54" rx="12" fill="#FFFFFF" stroke="#EABBC9" strokeWidth="1.8" />
          <path d="M40 38h60" stroke="#F2DFE6" strokeWidth="1.5" />
          <path d="M54 19v10M86 19v10" stroke="#D94B70" strokeWidth="2.4" strokeLinecap="round" />
          <rect x="52" y="48" width="10" height="10" rx="3" fill="#FCE4EB" />
          <rect x="66" y="48" width="10" height="10" rx="3" fill="#DDEBDD" />
          <rect x="80" y="48" width="10" height="10" rx="3" fill="#EAE3F8" />
          <rect x="52" y="62" width="10" height="8" rx="3" fill="#F8ECEF" />
          <rect x="66" y="62" width="10" height="8" rx="3" fill="#F8ECEF" />
          <path
            d="M104 42c6-9 14-8 16 1-5 6-11 6-16-1Z"
            fill="#DDEBDD"
            stroke="#396142"
            strokeOpacity="0.65"
            strokeWidth="1.4"
          />
          <circle cx="32" cy="40" r="5" fill="#FCE4EB" stroke="#D94B70" strokeWidth="1.3" />
        </svg>
      );

    case 'reminders':
      return (
        <svg viewBox="0 0 140 100" className={baseClass} fill="none" aria-hidden="true">
          <ellipse cx="70" cy="58" rx="48" ry="29" fill="#EAE3F8" fillOpacity="0.55" />
          <path
            d="M70 24c-11 0-20 9-20 20v13l-6 8h52l-6-8V44c0-11-9-20-20-20Z"
            fill="#FFFFFF"
            stroke="#7A5FA6"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <path d="M64 72a6 6 0 0 0 12 0" stroke="#7A5FA6" strokeWidth="1.8" strokeLinecap="round" />
          <circle cx="70" cy="20" r="3" fill="#D94B70" />
          <path
            d="M36 42c-3 5-3 11 0 16M104 42c3 5 3 11 0 16"
            stroke="#A48AD0"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeDasharray="2 3"
          />
          <path
            d="M95 27c4-7 10-7 12 0-4 4-9 4-12 0Z"
            fill="#DDEBDD"
            stroke="#396142"
            strokeOpacity="0.6"
            strokeWidth="1.2"
          />
        </svg>
      );

    case 'calendar':
      return (
        <svg viewBox="0 0 140 100" className={baseClass} fill="none" aria-hidden="true">
          <ellipse cx="70" cy="58" rx="46" ry="26" fill="#DDEBDD" fillOpacity="0.45" />
          <circle cx="70" cy="48" r="18" fill="#FCE4EB" stroke="#E5A7B9" strokeWidth="1.5" />
          <path d="M70 22v6M44 48h-6M102 48h-6M51 30l4 4M89 30l-4 4" stroke="#D94B70" strokeOpacity="0.5" strokeWidth="1.7" strokeLinecap="round" />
          <path
            d="M42 66c12-10 24-10 28 0-8 7-19 7-28 0Zm28 0c8-10 20-10 28 0-9 7-20 7-28 0Z"
            fill="#DDEBDD"
            stroke="#396142"
            strokeOpacity="0.55"
            strokeWidth="1.5"
          />
        </svg>
      );

    case 'journal':
    default:
      return (
        <svg viewBox="0 0 140 100" className={baseClass} fill="none" aria-hidden="true">
          <ellipse cx="70" cy="62" rx="52" ry="24" fill="#FFF1F4" />
          <path
            d="M32 30c14-4 28-2 38 6 10-8 24-10 38-6v42c-14-4-28-2-38 6-10-8-24-10-38-6V30Z"
            fill="#FFFFFF"
            stroke="#E7C2CF"
            strokeWidth="1.8"
            strokeLinejoin="round"
          />
          <line x1="70" y1="36" x2="70" y2="78" stroke="#E7C2CF" strokeWidth="1.5" />
          <path d="M42 44h18M42 53h16M42 62h12" stroke="#D94B70" strokeOpacity="0.35" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M80 44h18M80 53h14" stroke="#7A5FA6" strokeOpacity="0.35" strokeWidth="1.8" strokeLinecap="round" />
          <path d="M70 36v26l4-3 4 3V36" fill="#D94B70" />
          <path
            d="M96 63c6-9 14-8 16 1-5 6-11 6-16-1Z"
            fill="#DDEBDD"
            stroke="#396142"
            strokeOpacity="0.6"
            strokeWidth="1.3"
          />
        </svg>
      );
  }
};
