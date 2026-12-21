import { createContext, useContext, type ReactNode } from 'react'
import { useColorScheme, type TextStyle } from 'react-native'

/**
 * Theme tokens of the original (`src/index.css`, `:root` and `.dark`), with the names the web code uses (tw.01).
 * The Tailwind 4 steps (spacing .25rem, text sizes with their line heights, radii, tracking) were read from the built
 * CSS of the pinned commit (`--spacing`, `--text-*`, `--radius-*`, `--tracking-*`), not from a capture.
 */
export interface Palette {
  canvas: string
  surface: string
  surface2: string
  surface3: string
  border: string
  borderStrong: string
  ink: string
  inkSoft: string
  inkMuted: string
  brand: string
  brandSoft: string
  success: string
  successSoft: string
  danger: string
  dangerSoft: string
  warning: string
  warningSoft: string
  info: string
  infoSoft: string
}

export const LIGHT: Palette = {
  canvas: '#f6f7f9',
  surface: '#ffffff',
  surface2: '#f1f3f5',
  surface3: '#e9ecf0',
  border: '#e4e7ec',
  borderStrong: '#d0d5dd',
  ink: '#101828',
  inkSoft: '#475467',
  inkMuted: '#98a2b3',
  brand: '#4f46e5',
  brandSoft: '#eef2ff',
  success: '#059669',
  successSoft: '#ecfdf5',
  danger: '#dc2626',
  dangerSoft: '#fef2f2',
  warning: '#b45309',
  warningSoft: '#fffbeb',
  info: '#2563eb',
  infoSoft: '#eff6ff',
}

export const DARK: Palette = {
  canvas: '#0b0e14',
  surface: '#12161f',
  surface2: '#171c27',
  surface3: '#1e2433',
  border: '#232a3a',
  borderStrong: '#2f3a52',
  ink: '#eef1f6',
  inkSoft: '#a3adc2',
  inkMuted: '#5f6b84',
  brand: '#818cf8',
  brandSoft: '#1e2749',
  success: '#34d399',
  successSoft: '#0d2b23',
  danger: '#f87171',
  dangerSoft: '#36151a',
  warning: '#fbbf24',
  warningSoft: '#33270b',
  info: '#60a5fa',
  infoSoft: '#122442',
}

/** `bg-x/60`: the colour with that alpha (tw.06: keep the alpha, never the flat colour it looks like). */
export function alpha(hex: string, a: number): string {
  const n = parseInt(hex.slice(1), 16)
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${a})`
}

/** `bg-black/45` */
export const SCRIM = 'rgba(0, 0, 0, 0.45)'
export const WHITE = '#ffffff'

/**
 * The original bundles Inter (`@fontsource-variable/inter`, `--font-sans: 'Inter Variable', ...`). The port loads the
 * same family from `@expo-google-fonts/inter`, one static file per weight the source uses (font-normal 400,
 * font-medium 500, font-semibold 600). No rule of the pack covers a bundled web font: see PORT-LOG.md.
 */
const FAMILY: Record<number, string> = {
  400: 'Inter_400Regular',
  500: 'Inter_500Medium',
  600: 'Inter_600SemiBold',
  700: 'Inter_700Bold',
}

export function font(weight: 400 | 500 | 600 | 700 = 400): TextStyle {
  return { fontFamily: FAMILY[weight], fontWeight: String(weight) as TextStyle['fontWeight'] }
}

/** tw.03: each text class sets the size and the line height (built CSS: `--text-sm: .875rem`, `--text-sm--line-height: calc(1.25 / .875)`). */
export const TEXT = {
  xs: { fontSize: 12, lineHeight: 16 },
  sm: { fontSize: 14, lineHeight: 20 },
  base: { fontSize: 16, lineHeight: 24 },
  lg: { fontSize: 18, lineHeight: 28 },
  xl: { fontSize: 20, lineHeight: 28 },
  '2xl': { fontSize: 24, lineHeight: 32 },
  '4xl': { fontSize: 36, lineHeight: 40 },
  '5xl': { fontSize: 48, lineHeight: 48 },
} as const

/** text.08: `tracking-tight` is -.025em, `tracking-wide` .025em, in dp at the element's font size. */
export const tight = (size: number) => ({ letterSpacing: -0.025 * size })
export const wide = (size: number) => ({ letterSpacing: 0.025 * size })

/** `leading-relaxed`: 1.625 x the font size. */
export const relaxed = (size: number) => ({ lineHeight: size * 1.625 })

/** tw.05 radii from the built CSS: md .375rem, lg .5rem, xl .75rem, 2xl 1rem. */
export const R = { md: 6, lg: 8, xl: 12, '2xl': 16, full: 9999 } as const

const ColorsContext = createContext<{ c: Palette; dark: boolean }>({ c: LIGHT, dark: false })

export function ColorsProvider({ theme, children }: { theme: 'light' | 'dark' | 'system'; children: ReactNode }) {
  const scheme = useColorScheme()
  const dark = theme === 'system' ? scheme === 'dark' : theme === 'dark'
  return <ColorsContext.Provider value={{ c: dark ? DARK : LIGHT, dark }}>{children}</ColorsContext.Provider>
}

export function useColors(): Palette {
  return useContext(ColorsContext).c
}

export function useIsDark(): boolean {
  return useContext(ColorsContext).dark
}
