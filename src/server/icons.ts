// Server-side icon + brand SVG helpers.
// All interface icons are served from the IconMCP registry (src/shared/iconmcp.tsx);
// the typographic "N" monogram and the hero diagram stay as purpose-built brand SVG.
import { iconSvg } from '../shared/iconmcp';

export function svgIcon(name: string, className = ''): string {
  return iconSvg(name, className);
}

/** Typographic "N" monogram (matches the favicon). */
export const N_MARK_SVG = `<svg class="n-mark" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" aria-hidden="true"><rect width="64" height="64" rx="14" fill="currentColor" opacity="0.08"/><rect x="1.5" y="1.5" width="61" height="61" rx="12.5" fill="none" stroke="currentColor" stroke-opacity="0.35" stroke-width="2"/><path d="M21 46V18l22 28V18" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;

/** Hero technical diagram (pure SVG, no raster assets, crisp at every size). */
export const HERO_SVG = `<svg class="hero-svg" viewBox="0 0 560 500" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="نمودار حوزه‌های تخصصی نکسوریوم: نرم‌افزار، الکترونیک، خودرو و موبایل">
  <defs>
    <radialGradient id="hv-glow" cx="50%" cy="46%" r="55%">
      <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.22"/>
      <stop offset="55%" stop-color="#0ea5e9" stop-opacity="0.06"/>
      <stop offset="100%" stop-color="#070b12" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="hv-line" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#38bdf8" stop-opacity="0.9"/>
      <stop offset="100%" stop-color="#38bdf8" stop-opacity="0.15"/>
    </linearGradient>
    <pattern id="hv-grid" width="28" height="28" patternUnits="userSpaceOnUse">
      <path d="M28 0H0V28" fill="none" stroke="#94a3b8" stroke-opacity="0.07" stroke-width="1"/>
    </pattern>
  </defs>
  <rect x="1" y="1" width="558" height="498" rx="28" fill="#0b1320" stroke="#1e2d42" stroke-width="1.5"/>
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
    <circle cx="280" cy="84" r="5" fill="#38bdf8"/>
    <circle cx="84" cy="250" r="5" fill="#38bdf8"/>
    <circle cx="476" cy="250" r="5" fill="#38bdf8"/>
    <circle cx="280" cy="416" r="5" fill="#38bdf8"/>
    <circle cx="280" cy="54" r="14" fill="#38bdf8" opacity="0.10"/>
    <circle cx="280" cy="54" r="14" fill="none" stroke="#38bdf8" stroke-opacity="0.5"/>
    <circle cx="440" cy="160" r="4" fill="#7dd3fc" opacity="0.8"/>
    <circle cx="196" cy="132" r="3" fill="#7dd3fc" opacity="0.7"/>
  </g>
  <g class="hv-center">
    <rect x="220" y="190" width="120" height="120" rx="30" fill="#0c1728" stroke="#2a4767" stroke-width="1.5"/>
    <rect x="220" y="190" width="120" height="120" rx="30" fill="#38bdf8" opacity="0.06"/>
    <path d="M256 274V226L304 274V226" fill="none" stroke="#38bdf8" stroke-width="11" stroke-linecap="round" stroke-linejoin="round"/>
  </g>
  <g class="hv-pills">
    <g transform="translate(280 54)">
      <rect x="-76" y="-19" width="152" height="38" rx="19" fill="#0c1728" stroke="#24405f"/>
      <circle cx="-56" cy="0" r="4" fill="#38bdf8"/>
      <text x="8" y="6" text-anchor="middle" class="svg-label">نرم‌افزار</text>
    </g>
    <g transform="translate(84 250)">
      <rect x="-76" y="-19" width="152" height="38" rx="19" fill="#0c1728" stroke="#24405f"/>
      <circle cx="-56" cy="0" r="4" fill="#38bdf8"/>
      <text x="8" y="6" text-anchor="middle" class="svg-label">الکترونیک</text>
    </g>
    <g transform="translate(476 250)">
      <rect x="-76" y="-19" width="152" height="38" rx="19" fill="#0c1728" stroke="#24405f"/>
      <circle cx="-56" cy="0" r="4" fill="#38bdf8"/>
      <text x="8" y="6" text-anchor="middle" class="svg-label">خودرو</text>
    </g>
    <g transform="translate(280 416)">
      <rect x="-76" y="-19" width="152" height="38" rx="19" fill="#0c1728" stroke="#24405f"/>
      <circle cx="-56" cy="0" r="4" fill="#38bdf8"/>
      <text x="8" y="6" text-anchor="middle" class="svg-label">موبایل</text>
    </g>
  </g>
  <g class="hv-tags">
    <g transform="translate(416 96) rotate(4)">
      <rect x="-58" y="-15" width="116" height="30" rx="9" fill="#0c1728" stroke="#1f354f"/>
      <text x="0" y="4" text-anchor="middle" class="svg-mono">Embedded</text>
    </g>
    <g transform="translate(140 368) rotate(-5)">
      <rect x="-64" y="-15" width="128" height="30" rx="9" fill="#0c1728" stroke="#1f354f"/>
      <text x="0" y="4" text-anchor="middle" class="svg-mono">Web Platform</text>
    </g>
    <g transform="translate(112 102) rotate(-3)">
      <rect x="-58" y="-15" width="116" height="30" rx="9" fill="#0c1728" stroke="#1f354f"/>
      <text x="0" y="4" text-anchor="middle" class="svg-mono">ECU · ABS</text>
    </g>
  </g>
  <g class="hv-footer">
    <line x1="40" y1="458" x2="520" y2="458" stroke="#1f354f" stroke-width="1"/>
    <text x="42" y="480" class="svg-mono" fill="#64748b">NEXORIUM · TECHNOLOGY BEYOND LIMITS</text>
    <circle cx="512" cy="476" r="3" fill="#38bdf8"/>
  </g>
</svg>`;
