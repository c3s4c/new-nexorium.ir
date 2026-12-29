import { defineTheme } from '@astryxdesign/core/theme';
import { neutralTheme } from '@astryxdesign/theme-neutral/built';

/**
 * Nexorium brand theme for Astryx — light, minimal edition.
 * Clean paper surfaces, slate ink, a single deep-sky accent (#0369a1)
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
    '--color-background-body': '#f7f8fa',
    '--color-background-surface': '#ffffff',
    '--color-background-card': '#ffffff',
    '--color-background-popover': '#ffffff',
    '--color-background-muted': '#f1f5f9',
    '--color-background-inverted': '#0f172a',
    '--color-background-error-inverted': '#dc2626',

    // Text
    '--color-text-primary': '#0f172a',
    '--color-text-secondary': '#526071',
    '--color-text-disabled': '#94a3b8',
    '--color-text-accent': '#0369a1',

    // Icons
    '--color-icon-primary': '#334155',
    '--color-icon-secondary': '#64748b',
    '--color-icon-disabled': '#94a3b8',
    '--color-icon-accent': '#0369a1',

    // Accent & brand
    '--color-accent': '#0369a1',
    '--color-on-accent': '#ffffff',
    '--color-accent-muted': '#0369a114',
    '--color-neutral': '#0f172a0d',

    // Overlays
    '--color-overlay': '#0f172a66',
    '--color-overlay-hover': '#0f172a0a',
    '--color-overlay-pressed': '#0f172a14',

    // Status
    '--color-info': '#0369a1',
    '--color-on-info': '#ffffff',
    '--color-info-muted': '#0369a114',
    '--color-on-info-muted': '#075985',
    '--color-text-info': '#0369a1',
    '--color-success': '#16a34a',
    '--color-on-success': '#ffffff',
    '--color-success-muted': '#16a34a14',
    '--color-on-success-muted': '#166534',
    '--color-text-success': '#15803d',
    '--color-warning': '#d97706',
    '--color-on-warning': '#ffffff',
    '--color-warning-muted': '#d9770614',
    '--color-on-warning-muted': '#92400e',
    '--color-text-warning': '#b45309',
    '--color-error': '#dc2626',
    '--color-on-error': '#ffffff',
    '--color-error-muted': '#dc262614',
    '--color-on-error-muted': '#991b1b',
    '--color-text-error': '#b91c1c',

    // Borders
    '--color-border': '#0f172a14',
    '--color-border-emphasized': '#0f172a29',
    '--color-border-control': '#0f172a33',

    // Effects
    '--color-skeleton': '#e2e8f0',
    '--color-track': '#e2e8f0',
    '--color-shadow': '#0f172a14',
    '--color-tint-hover': '#0f172a',

    // Neutral variant surfaces used by some components
    '--color-background-gray': '#f1f5f9',
    '--color-border-gray': '#e2e8f0',
    '--color-icon-gray': '#64748b',
    '--color-text-gray': '#334155',

    // Radius — light, modest rounding
    '--radius-inner': '0.5rem',
    '--radius-element': '0.65rem',
    '--radius-container': '0.9rem',
    '--radius-page': '1.25rem',
  },
});
