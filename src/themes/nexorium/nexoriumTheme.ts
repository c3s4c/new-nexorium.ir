import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';

/**
 * Nexorium brand theme for Astryx.
 * Dark-only, deep-navy surfaces with the Nexorium cyan accent (#38bdf8)
 * and self-hosted Vazirmatn typography (fa-IR / RTL first).
 */
export const nexoriumTheme = defineTheme({
  name: 'nexorium',
  extends: neutralTheme,

  typography: {
    scale: { base: 15, ratio: 1.22 },
    body: {
      family: 'Vazirmatn Variable',
      fallbacks: '"Segoe UI", Tahoma, Arial, sans-serif',
    },
    heading: {
      family: 'Vazirmatn Variable',
      fallbacks: '"Segoe UI", Tahoma, Arial, sans-serif',
      weights: { 3: 'bold', 4: 'bold' },
    },
    code: {
      family: 'ui-monospace',
      fallbacks: '"SFMono-Regular", "Cascadia Code", Menlo, Consolas, monospace',
    },
  },

  tokens: {
    // Surfaces
    '--color-background-body': '#060a11',
    '--color-background-surface': '#0e1624',
    '--color-background-card': '#0d1524',
    '--color-background-popover': '#111c2f',
    '--color-background-muted': '#0a1320',
    '--color-background-inverted': '#e8eef7',
    '--color-background-error-inverted': '#e11d48',

    // Text
    '--color-text-primary': '#e8eef7',
    '--color-text-secondary': '#93a3b8',
    '--color-text-disabled': '#5b6b80',
    '--color-text-accent': '#38bdf8',

    // Icons
    '--color-icon-primary': '#c4d0e0',
    '--color-icon-secondary': '#93a3b8',
    '--color-icon-disabled': '#5b6b80',
    '--color-icon-accent': '#38bdf8',

    // Accent & brand
    '--color-accent': '#38bdf8',
    '--color-on-accent': '#04121d',
    '--color-accent-muted': '#38bdf81f',
    '--color-neutral': '#94a3b824',

    // Overlays
    '--color-overlay': '#02060db8',
    '--color-overlay-hover': '#ffffff0d',
    '--color-overlay-pressed': '#ffffff1a',

    // Status
    '--color-info': '#38bdf8',
    '--color-on-info': '#04121d',
    '--color-info-muted': '#38bdf81f',
    '--color-on-info-muted': '#bae6fd',
    '--color-text-info': '#7dd3fc',
    '--color-success': '#34d399',
    '--color-on-success': '#04121d',
    '--color-success-muted': '#34d3991f',
    '--color-on-success-muted': '#a7f3d0',
    '--color-text-success': '#6ee7b7',
    '--color-warning': '#fbbf24',
    '--color-on-warning': '#1c1302',
    '--color-warning-muted': '#fbbf241a',
    '--color-on-warning-muted': '#fde68a',
    '--color-text-warning': '#fcd34d',
    '--color-error': '#fb7185',
    '--color-on-error': '#26060c',
    '--color-error-muted': '#fb71851f',
    '--color-on-error-muted': '#fecdd3',
    '--color-text-error': '#fda4af',

    // Borders
    '--color-border': '#94a3b824',
    '--color-border-emphasized': '#94a3b842',
    '--color-border-control': '#94a3b845',

    // Effects
    '--color-skeleton': '#16233a',
    '--color-track': '#17243a',
    '--color-shadow': '#00000080',
    '--color-tint-hover': '#ffffff',

    // Neutral variant surfaces used by some components
    '--color-background-gray': '#111c2f',
    '--color-border-gray': '#94a3b838',
    '--color-icon-gray': '#93a3b8',
    '--color-text-gray': '#c4d0e0',

    // Radius — slightly rounder than Core defaults
    '--radius-inner': '0.5rem',
    '--radius-element': '0.7rem',
    '--radius-container': '1rem',
    '--radius-page': '1.5rem',
  },
});
