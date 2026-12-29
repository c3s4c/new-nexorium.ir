// Inline SVG icon set (24×24, stroke-based, lucide-compatible geometry).
// Server-side only; icons inherit `currentColor`.

export const ICONS: Record<string, string> = {
  code: '<polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/>',
  cpu: '<rect x="4" y="4" width="16" height="16" rx="2"/><rect x="9" y="9" width="6" height="6"/><path d="M9 1v3M15 1v3M9 20v3M15 20v3M20 9h3M20 14h3M1 9h3M1 14h3"/>',
  car: '<path d="M5 17H3v-4l2-5h14l2 5v4h-2"/><path d="M3 13h18"/><circle cx="7.5" cy="17.5" r="2"/><circle cx="16.5" cy="17.5" r="2"/><path d="M9.5 17.5h5"/>',
  smartphone: '<rect x="6" y="2" width="12" height="20" rx="2"/><path d="M11 18h2"/>',
  layers: '<polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/>',
  settings: '<path d="M4 21v-7M4 10V3M12 21v-9M12 8V3M20 21v-5M20 12V3M1 14h6M9 8h6M17 16h6"/>',
  compass: '<circle cx="12" cy="12" r="10"/><polygon points="16.24 7.76 14.12 14.12 7.76 16.24 9.88 9.88 16.24 7.76"/>',
  sparkles:
    '<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/><path d="M5 3v4M3 5h4M19 17v4M17 19h4"/>',
  handshake:
    '<path d="m11 17 2 2a1 1 0 1 0 3-3"/><path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4"/><path d="m21 3 1 11h-2"/><path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3"/><path d="M3 4h8"/>',
  phone:
    '<path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92Z"/>',
  message:
    '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"/>',
  instagram: '<rect x="2" y="2" width="20" height="20" rx="5"/><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37Z"/><path d="M17.5 6.5h.01"/>',
  send: '<path d="m22 2-7 20-4-9-9-4Z"/><path d="M22 2 11 13"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20"/><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10Z"/>',
  whatsapp:
    '<path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5Z"/><path d="M9.5 9.2c.2 2.2 2.1 4.1 4.3 4.3l.9-.9 1.8.9-.4 1.3c-2.9.3-6.2-2.4-7.1-5.6l1.2-.6Z"/>',
  chat: '<path d="M14 9a2 2 0 0 1-2 2H6l-4 4V4a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2Z"/><path d="M18 9h2a2 2 0 0 1 2 2v11l-4-4h-6a2 2 0 0 1-2-2v-1"/>',
  mail: '<rect x="2" y="4" width="20" height="16" rx="2"/><path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7"/>',
  'map-pin': '<path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/>',
  'arrow-left': '<path d="m12 19-7-7 7-7"/><path d="M19 12H5"/>',
  'arrow-up-left': '<path d="M17 17 7 7"/><path d="M7 17V7h10"/>',
  check: '<path d="M20 6 9 17l-5-5"/>',
  'check-circle': '<path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><path d="m9 11 3 3L22 4"/>',
  'chevron-left': '<path d="m15 18-6-6 6-6"/>',
  'chevron-right': '<path d="m9 18 6-6-6-6"/>',
  'chevron-down': '<path d="m6 9 6 6 6-6"/>',
  search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  calendar: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18"/>',
  clock: '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
  user: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
  tag: '<path d="M12.59 2.59A2 2 0 0 0 11.17 2H4a2 2 0 0 0-2 2v7.17a2 2 0 0 0 .59 1.42l8.7 8.7a2.43 2.43 0 0 0 3.42 0l6.58-6.58a2.43 2.43 0 0 0 0-3.42Z"/><circle cx="7.5" cy="7.5" r=".5" fill="currentColor"/>',
  folder:
    '<path d="M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z"/>',
  menu: '<path d="M4 6h16M4 12h16M4 18h16"/>',
  x: '<path d="M18 6 6 18M6 6l12 12"/>',
  home: '<path d="m3 9 9-7 9 7v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2Z"/><polyline points="9 22 9 12 15 12 15 22"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10Z"/><path d="m9 12 2 2 4-4"/>',
  zap: '<polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"/>',
  alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3Z"/><path d="M12 9v4M12 17h.01"/>',
  info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
  wrench:
    '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z"/>',
  target: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  inbox:
    '<polyline points="22 12 16 12 14 15 10 15 8 12 2 12"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11Z"/>',
  image: '<rect x="3" y="3" width="18" height="18" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.09-3.09a2 2 0 0 0-2.82 0L6 21"/>',
  layout: '<rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18M9 21V9"/>',
  'file-text':
    '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M10 9H8M16 13H8M16 17H8"/>',
  palette:
    '<circle cx="13.5" cy="6.5" r=".5" fill="currentColor"/><circle cx="17.5" cy="10.5" r=".5" fill="currentColor"/><circle cx="8.5" cy="7.5" r=".5" fill="currentColor"/><circle cx="6.5" cy="12.5" r=".5" fill="currentColor"/><path d="M12 2C6.5 2 2 6.5 2 12s4.5 10 10 10c.93 0 1.5-.75 1.5-1.5 0-.39-.15-.74-.39-1.01-.23-.26-.38-.61-.38-.99 0-.83.67-1.5 1.5-1.5H16c3.31 0 6-2.69 6-6 0-4.96-4.49-9-10-9Z"/>',
  gauge: '<path d="m12 14 4-4"/><path d="M3.34 19a10 10 0 1 1 17.32 0"/>',
  radio:
    '<circle cx="12" cy="12" r="2"/><path d="M4.93 19.07a10 10 0 0 1 0-14.14M19.07 4.93a10 10 0 0 1 0 14.14M7.76 16.24a6 6 0 0 1 0-8.48M16.24 7.76a6 6 0 0 1 0 8.48"/>',
  grid: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/>',
  rocket:
    '<path d="M4.5 16.5c-1.5 1.26-2 5-2 5s3.74-.5 5-2c.71-.84.7-2.13-.09-2.91a2.18 2.18 0 0 0-2.91-.09Z"/><path d="m12 15-3-3a22 22 0 0 1 2-3.95A12.88 12.88 0 0 1 22 2c0 2.72-.78 7.5-6 11a22.35 22.35 0 0 1-4 2Z"/><path d="M9 12H4s.55-3.03 2-4c1.62-1.08 5 0 5 0"/><path d="M12 15v5s3.03-.55 4-2c1.08-1.62 0-5 0-5"/>',
  'circle-check': '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
  eye: '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7-10-7-10-7Z"/><circle cx="12" cy="12" r="3"/>',
  'pen-line': '<path d="M12 20h9"/><path d="M16.38 3.62a1 1 0 0 1 3 3L7.37 18.64a2 2 0 0 1-.86.5l-2.87.84a.5.5 0 0 1-.62-.62l.84-2.87a2 2 0 0 1 .5-.86Z"/>',
  trash: '<path d="M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6M10 11v6M14 11v6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  upload: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="17 8 12 3 7 8"/><line x1="12" y1="3" x2="12" y2="15"/>',
  link: '<path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71"/><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71"/>',
};

export function svgIcon(name: string, className = ''): string {
  const content = ICONS[name] ?? ICONS.info;
  return `<svg class="icon ${className}" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${content}</svg>`;
}

/** Typographic "N" monogram (matches the favicon). */
export const N_MARK_SVG = `<svg class="n-mark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="currentColor" opacity="0.08"/><rect x="1.5" y="1.5" width="61" height="61" rx="12.5" fill="none" stroke="currentColor" stroke-opacity="0.35" stroke-width="2"/><path d="M21 46V18l22 28V18" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/** Hero technical diagram (pure SVG, no raster assets, crisp at every size). */
export const HERO_SVG = `<svg class="hero-svg" viewBox="0 0 560 500" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="نمودار حوزه‌های تخصصی نکسوریوم: نرم‌افزار، الکترونیک، خودرو و موبایل">
  <defs>
    <radialGradient id="hv-glow" cx="50%" cy="46%" r="55%">
      <stop offset="0%" stop-color="#0ea5e9" stop-opacity="0.16"/>
      <stop offset="55%" stop-color="#0ea5e9" stop-opacity="0.05"/>
      <stop offset="100%" stop-color="#f6f9fc" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="hv-line" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#0284c7" stop-opacity="0.8"/>
      <stop offset="100%" stop-color="#0284c7" stop-opacity="0.12"/>
    </linearGradient>
    <pattern id="hv-grid" width="28" height="28" patternUnits="userSpaceOnUse">
      <path d="M28 0H0V28" fill="none" stroke="#0f172a" stroke-opacity="0.06" stroke-width="1"/>
    </pattern>
  </defs>
  <rect x="1" y="1" width="558" height="498" rx="28" fill="#ffffff" stroke="#cbd5e1" stroke-width="1.5"/>
  <rect x="1" y="1" width="558" height="498" rx="28" fill="url(#hv-grid)"/>
  <rect x="1" y="1" width="558" height="498" rx="28" fill="url(#hv-glow)"/>
  <g class="hv-lines" fill="none" stroke="url(#hv-line)" stroke-width="1.5">
    <circle cx="280" cy="250" r="196" stroke-dasharray="3 9" opacity="0.8"/>
    <circle cx="280" cy="250" r="146" opacity="0.55"/>
    <circle cx="280" cy="250" r="94" opacity="0.35"/>
    <path d="M280 152V84" />
    <path d="M186 250H84" />
    <path d="M374 250H476" />
    <path d="M280 348V416" />
  </g>
  <g class="hv-nodes">
    <circle cx="280" cy="84" r="5" fill="#0284c7"/>
    <circle cx="84" cy="250" r="5" fill="#0284c7"/>
    <circle cx="476" cy="250" r="5" fill="#0284c7"/>
    <circle cx="280" cy="416" r="5" fill="#0284c7"/>
    <circle cx="280" cy="54" r="14" fill="#0284c7" opacity="0.10"/>
    <circle cx="280" cy="54" r="14" fill="none" stroke="#0284c7" stroke-opacity="0.45"/>
    <circle cx="440" cy="160" r="4" fill="#0ea5e9" opacity="0.8"/>
    <circle cx="196" cy="132" r="3" fill="#0ea5e9" opacity="0.7"/>
  </g>
  <g class="hv-center">
    <rect x="220" y="190" width="120" height="120" rx="30" fill="#f0f9ff" stroke="#7dd3fc" stroke-width="1.5"/>
    <rect x="220" y="190" width="120" height="120" rx="30" fill="#0ea5e9" opacity="0.08"/>
    <path d="M256 274V226L304 274V226" fill="none" stroke="#0284c7" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <g class="hv-pills">
    <g transform="translate(280 54)">
      <rect x="-76" y="-19" width="152" height="38" rx="19" fill="#ffffff" stroke="#cbd5e1"/>
      <circle cx="-56" cy="0" r="4" fill="#0284c7"/>
      <text x="8" y="6" text-anchor="middle" class="svg-label">نرم‌افزار</text>
    </g>
    <g transform="translate(84 250)">
      <rect x="-76" y="-19" width="152" height="38" rx="19" fill="#ffffff" stroke="#cbd5e1"/>
      <circle cx="-56" cy="0" r="4" fill="#0284c7"/>
      <text x="8" y="6" text-anchor="middle" class="svg-label">الکترونیک</text>
    </g>
    <g transform="translate(476 250)">
      <rect x="-76" y="-19" width="152" height="38" rx="19" fill="#ffffff" stroke="#cbd5e1"/>
      <circle cx="-56" cy="0" r="4" fill="#0284c7"/>
      <text x="8" y="6" text-anchor="middle" class="svg-label">خودرو</text>
    </g>
    <g transform="translate(280 416)">
      <rect x="-76" y="-19" width="152" height="38" rx="19" fill="#ffffff" stroke="#cbd5e1"/>
      <circle cx="-56" cy="0" r="4" fill="#0284c7"/>
      <text x="8" y="6" text-anchor="middle" class="svg-label">موبایل</text>
    </g>
  </g>
  <g class="hv-tags">
    <g transform="translate(416 96) rotate(4)">
      <rect x="-58" y="-15" width="116" height="30" rx="9" fill="#f8fafc" stroke="#cbd5e1"/>
      <text x="0" y="4" text-anchor="middle" class="svg-mono">Embedded</text>
    </g>
    <g transform="translate(140 368) rotate(-5)">
      <rect x="-64" y="-15" width="128" height="30" rx="9" fill="#f8fafc" stroke="#cbd5e1"/>
      <text x="0" y="4" text-anchor="middle" class="svg-mono">Web Platform</text>
    </g>
    <g transform="translate(112 102) rotate(-3)">
      <rect x="-58" y="-15" width="116" height="30" rx="9" fill="#f8fafc" stroke="#cbd5e1"/>
      <text x="0" y="4" text-anchor="middle" class="svg-mono">ECU · ABS</text>
    </g>
  </g>
  <g class="hv-footer">
    <line x1="40" y1="458" x2="520" y2="458" stroke="#cbd5e1" stroke-width="1"/>
    <text x="42" y="480" class="svg-mono" fill="#64748b">NEXORIUM · TECHNOLOGY BEYOND LIMITS</text>
    <circle cx="512" cy="476" r="3" fill="#0284c7"/>
  </g>
</svg>`;
