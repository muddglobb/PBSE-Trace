import type { Config } from 'tailwindcss'

const token = (name: string) =>
  `color-mix(in srgb, var(--color-${name}) calc(100% * <alpha-value>), transparent)`

const config: Config = {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        primary: { DEFAULT: token('primary'), hover: token('primary-hover') },
        action: { DEFAULT: token('action'), hover: token('action-hover') },
        accent: token('accent'),
        teal: token('success-ink'),
        coral: token('danger-ink'),
        sun: token('warning-ink'),
        'info-surface': token('info-surface'),
        'info-ink': token('info-ink'),
        'success-surface': token('success-surface'),
        'success-ink': token('success-ink'),
        'warning-surface': token('warning-surface'),
        'warning-ink': token('warning-ink'),
        'danger-surface': token('danger-surface'),
        'danger-ink': token('danger-ink'),
        'danger-action': token('danger-action'),
        ink: token('ink'),
        'ink-soft': token('ink-soft'),
        muted: token('muted'),
        surface: token('surface'),
        'surface-subtle': token('surface-subtle'),
        background: token('background'),
        border: token('border'),
      },
      borderRadius: {
        md: 'var(--radius-control)',
        lg: 'var(--radius-panel)',
      },
      fontFamily: { sans: ['var(--font-sans)'] },
    },
  },
  plugins: [],
}

export default config
