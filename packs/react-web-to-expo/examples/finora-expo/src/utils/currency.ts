const DEFAULT_CURRENCY = 'INR'

/**
 * determinism.07: the original formats with `Intl.NumberFormat('en-IN', ...)`. Hermes takes its locale data from the
 * phone, so the port writes the en-IN rules out by hand: Indian digit grouping (the last three digits, then pairs),
 * at most `maxFrac` fraction digits with trailing zeros dropped (minimumFractionDigits 0).
 */
export function formatNumberIN(value: number, maxFrac: number): string {
  const abs = Math.abs(value)
  const fixed = abs.toFixed(maxFrac)
  const [intPart, fracPart = ''] = fixed.split('.')
  const frac = fracPart.replace(/0+$/, '')
  let grouped = intPart
  if (intPart.length > 3) {
    const last3 = intPart.slice(-3)
    let rest = intPart.slice(0, -3)
    const pairs: string[] = []
    while (rest.length > 2) {
      pairs.unshift(rest.slice(-2))
      rest = rest.slice(0, -2)
    }
    if (rest) pairs.unshift(rest)
    grouped = `${pairs.join(',')},${last3}`
  }
  const sign = value < 0 ? '-' : ''
  return `${sign}${grouped}${frac ? `.${frac}` : ''}`
}

/** The currency symbols en-IN draws for the codes the app offers (constants CURRENCIES). */
const SYMBOLS: Record<string, string> = {
  INR: '₹',
  USD: '$',
  EUR: '€',
  GBP: '£',
  AED: 'AED\u00a0',
}

/** en-IN compact notation: thousand (K), lakh (L), crore (Cr), one fraction digit at most. */
function compactIN(abs: number): string {
  if (abs >= 1e7) return `${formatNumberIN(abs / 1e7, 1)}Cr`
  if (abs >= 1e5) return `${formatNumberIN(abs / 1e5, 1)}L`
  if (abs >= 1e3) return `${formatNumberIN(abs / 1e3, 1)}K`
  return formatNumberIN(abs, 1)
}

/**
 * Format a number as currency using Indian digit grouping by default.
 * Examples: ₹1,25,000, ₹4,250.
 */
export function formatCurrency(
  value: number,
  currencyCode: string = DEFAULT_CURRENCY,
  opts: { compact?: boolean; sign?: boolean } = {},
): string {
  const { compact = false, sign = false } = opts

  const symbol = SYMBOLS[currencyCode] ?? '₹'
  const abs = Math.abs(value)
  const formatted = `${symbol}${compact ? compactIN(abs) : formatNumberIN(abs, 2)}`

  if (sign) {
    if (value > 0) return `+${formatted}`
    if (value < 0) return `-${formatted}`
  }
  return formatted
}

/** Parse a user-typed amount into a positive number. Returns null when invalid. */
export function parseAmount(input: string): number | null {
  if (typeof input !== 'string') return null
  const cleaned = input.replace(/[₹$,]/g, '').trim()
  if (cleaned === '') return null
  const number = Number(cleaned)
  if (!Number.isFinite(number) || number <= 0) return null
  return number
}
