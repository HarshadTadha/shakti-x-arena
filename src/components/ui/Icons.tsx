import type { SVGProps } from 'react'
import type { ZoneKind } from '../../lib/types'

type P = SVGProps<SVGSVGElement> & { size?: number }
const base = (size = 24): SVGProps<SVGSVGElement> => ({
  width: size,
  height: size,
  viewBox: '0 0 24 24',
  fill: 'none',
  stroke: 'currentColor',
  strokeWidth: 1.6,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
})

export const PcIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <rect x="2" y="3.5" width="14" height="10" rx="1.6" />
    <path d="M6 17.5h6M9 13.5v4" />
    <rect x="18" y="3.5" width="4" height="14" rx="1" />
    <path d="M19.2 6.5h1.6M19.2 9h1.6" />
    <circle cx="20" cy="14.5" r=".8" fill="currentColor" />
    <path d="M5 20.5h8" />
  </svg>
)

export const ControllerIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M7.2 6.5h9.6a4.3 4.3 0 0 1 4.2 3.4l1 5a2.8 2.8 0 0 1-4.8 2.4L15.5 15.5h-7l-1.7 1.8A2.8 2.8 0 0 1 2 14.9l1-5a4.3 4.3 0 0 1 4.2-3.4Z" />
    <path d="M7 9.5v3M5.5 11h3" />
    <circle cx="16" cy="10" r=".9" fill="currentColor" />
    <circle cx="18" cy="12" r=".9" fill="currentColor" />
  </svg>
)

export const WheelIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <circle cx="12" cy="12" r="9.2" />
    <circle cx="12" cy="13" r="2.6" />
    <path d="M3.3 10.8 9.5 12M20.7 10.8 14.5 12M12 15.6V21" />
    <path d="M11 3h2" strokeWidth="2.4" />
  </svg>
)

export const MultiplayerIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M4 11.5h6.5a2.6 2.6 0 0 1 2.5 2l.5 2.6a1.7 1.7 0 0 1-2.9 1.4l-1-1h-4.3l-1 1A1.7 1.7 0 0 1 1.4 16l.5-2.6a2.6 2.6 0 0 1 2.1-1.9Z" />
    <path d="M13.5 6.5H20a2.6 2.6 0 0 1 2.5 2l.5 2.6a1.7 1.7 0 0 1-2.9 1.4l-1-1h-3.4" />
    <path d="M5 13.5v1.6M4.2 14.3h1.6M18 9.3h.01" />
  </svg>
)

export const BoltIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M13.5 2 4.5 13.5h6.5L9.5 22l10-12.5H13z" fill="currentColor" fillOpacity=".15" />
  </svg>
)

export const WhatsAppIcon = ({ size = 24, ...p }: P) => (
  <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" {...p}>
    <path d="M12.04 2a9.9 9.9 0 0 0-8.5 15l-1.4 5 5.1-1.3A9.9 9.9 0 1 0 12.04 2Zm0 18.1a8.2 8.2 0 0 1-4.2-1.15l-.3-.18-3 .8.8-2.95-.2-.31a8.2 8.2 0 1 1 6.9 3.8Zm4.5-6.1c-.25-.12-1.46-.72-1.69-.8-.23-.08-.39-.12-.56.12-.16.25-.64.8-.79.97-.14.16-.29.19-.54.06a6.7 6.7 0 0 1-3.32-2.9c-.25-.43.25-.4.72-1.33.08-.16.04-.3-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.41-.56-.42h-.48a.93.93 0 0 0-.67.31 2.8 2.8 0 0 0-.87 2.08 4.9 4.9 0 0 0 1.02 2.58 11.1 11.1 0 0 0 4.27 3.77c1.59.69 2.2.75 3 .63.48-.07 1.46-.6 1.67-1.18.2-.58.2-1.07.14-1.18-.06-.1-.22-.16-.47-.29Z" />
  </svg>
)

export const InstagramIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <rect x="3" y="3" width="18" height="18" rx="5" />
    <circle cx="12" cy="12" r="4.2" />
    <circle cx="17.4" cy="6.6" r=".9" fill="currentColor" stroke="none" />
  </svg>
)

export const YoutubeIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <rect x="2" y="5" width="20" height="14" rx="4" />
    <path d="m10 9 5 3-5 3z" fill="currentColor" />
  </svg>
)

export const FacebookIcon = ({ size, ...p }: P) => (
  <svg {...base(size)} {...p}>
    <path d="M14 8h3V4h-3a4 4 0 0 0-4 4v3H7v4h3v7h4v-7h3l1-4h-4V8.5a.5.5 0 0 1 .5-.5Z" />
  </svg>
)

export function ZoneIcon({ kind, ...p }: P & { kind: ZoneKind }) {
  switch (kind) {
    case 'pc':
      return <PcIcon {...p} />
    case 'racing':
      return <WheelIcon {...p} />
    case 'ps5-multi':
      return <MultiplayerIcon {...p} />
    case 'ps5-single':
      return <ControllerIcon {...p} />
    default:
      return <BoltIcon {...p} />
  }
}
