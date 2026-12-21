import type { ReactNode } from 'react'
import { Pressable, Text, View, type StyleProp, type ViewStyle } from 'react-native'
import type { LucideIcon } from 'lucide-react-native'
import { getCategoryMeta } from '../constants/categories'
import type { BudgetStatus } from '../types'
import { R, TEXT, WHITE, alpha, font, tight, useColors, type Palette } from '../theme'

/**
 * An icon of the original (`<X className="h-4 w-4" aria-hidden="true" />`): lucide's own React Native package, the
 * size from the h-/w- class (h-4 = 16, h-4.5 = 18, h-5 = 20), the colour from the text colour around it. One Svg host,
 * which the walker reads as an image, as the web tree lists an <svg>. `aria-hidden` as in the source.
 */
export function Icon({ icon: I, size, color, style }: { icon: LucideIcon; size: number; color: string; style?: StyleProp<ViewStyle> }) {
  return (
    <View style={style} aria-hidden importantForAccessibility="no-hide-descendants">
      <I size={size} color={color} strokeWidth={2} />
    </View>
  )
}

/** Card.tsx: rounded-2xl border border-border bg-surface shadow-card p-5 (sm:p-6 does not apply at 384 dp, tw.09). */
export function Card({ children, style, padding = true }: { children: ReactNode; style?: StyleProp<ViewStyle>; padding?: boolean }) {
  const c = useColors()
  return (
    <View
      style={[
        {
          borderRadius: R['2xl'],
          borderWidth: 1,
          borderColor: c.border,
          backgroundColor: c.surface,
          // layout.05: shadow-card is drawn by elevation on Android; shadows are not compared
          elevation: 1,
          shadowColor: '#101828',
          shadowOpacity: 0.06,
          shadowRadius: 3,
          shadowOffset: { width: 0, height: 1 },
        },
        padding && { padding: 20 },
        style,
      ]}
    >
      {children}
    </View>
  )
}

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger' | 'outline'
type Size = 'sm' | 'md' | 'lg'

function variantStyle(v: Variant, c: Palette): { box: ViewStyle; fg: string } {
  switch (v) {
    case 'primary':
      return { box: { backgroundColor: c.brand, elevation: 1 }, fg: WHITE }
    case 'secondary':
      return { box: { backgroundColor: c.surface2, borderWidth: 1, borderColor: c.border }, fg: c.ink }
    case 'ghost':
      return { box: {}, fg: c.inkSoft }
    case 'danger':
      return { box: { backgroundColor: c.danger, elevation: 1 }, fg: WHITE }
    case 'outline':
      return { box: { borderWidth: 1, borderColor: c.borderStrong }, fg: c.ink }
  }
}

/** SIZE_CLASSES of Button.tsx: sm h-8 px-3 text-xs gap-1.5, md h-9.5 px-4 text-sm gap-2, lg h-11 px-5 text-sm gap-2. */
const SIZES: Record<Size, { height: number; px: number; gap: number; text: { fontSize: number; lineHeight: number }; icon: number }> = {
  sm: { height: 32, px: 12, gap: 6, text: TEXT.xs, icon: 14 },
  md: { height: 38, px: 16, gap: 8, text: TEXT.sm, icon: 16 },
  lg: { height: 44, px: 20, gap: 8, text: TEXT.sm, icon: 16 },
}

/**
 * Button.tsx: inline-flex items-center justify-center rounded-lg font-medium. The icon and the label are flex items
 * (text.14: an icon and a bare text in an inline-flex button are two items in a row). a11y.01 role, a11y.02 the web's
 * accessible name on the Pressable (its text).
 */
export function Button({
  children,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  disabled,
  style,
}: {
  children: string
  onPress?: () => void
  variant?: Variant
  size?: Size
  icon?: LucideIcon
  disabled?: boolean
  style?: StyleProp<ViewStyle>
}) {
  const c = useColors()
  const v = variantStyle(variant, c)
  const s = SIZES[size]
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={children}
      accessibilityState={disabled ? { disabled: true } : undefined}
      disabled={disabled}
      onPress={onPress}
      style={[
        {
          height: s.height,
          paddingHorizontal: s.px,
          gap: s.gap,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: R.lg,
        },
        v.box,
        disabled && { opacity: 0.5 },
        style,
      ]}
    >
      {icon && <Icon icon={icon} size={s.icon} color={v.fg} />}
      <Text style={[s.text, font(500), { color: v.fg }]}>{children}</Text>
    </Pressable>
  )
}

type Tone = 'neutral' | 'success' | 'danger' | 'warning' | 'info'

export function toneColors(tone: Tone, c: Palette): { bg: string; fg: string; border: string } {
  switch (tone) {
    case 'neutral':
      return { bg: c.surface2, fg: c.inkSoft, border: c.border }
    case 'success':
      return { bg: c.successSoft, fg: c.success, border: alpha(c.success, 0.2) }
    case 'danger':
      return { bg: c.dangerSoft, fg: c.danger, border: alpha(c.danger, 0.2) }
    case 'warning':
      return { bg: c.warningSoft, fg: c.warning, border: alpha(c.warning, 0.2) }
    case 'info':
      return { bg: c.infoSoft, fg: c.info, border: alpha(c.info, 0.2) }
  }
}

/** Badge.tsx: inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-medium, tone border (text.04: an atom). */
export function Badge({ tone = 'neutral', icon, children }: { tone?: Tone; icon?: LucideIcon; children: string }) {
  const c = useColors()
  const t = toneColors(tone, c)
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: 4,
        borderRadius: R.md,
        paddingHorizontal: 8,
        paddingVertical: 2,
        backgroundColor: t.bg,
        borderWidth: 1,
        borderColor: t.border,
        alignSelf: 'flex-start',
      }}
    >
      {icon && <Icon icon={icon} size={12} color={t.fg} />}
      <Text style={[TEXT.xs, font(500), { color: t.fg }]}>{children}</Text>
    </View>
  )
}

/** CategoryIcon.tsx: sizes sm h-8 (icon 16), md h-9 (18), lg h-11 (20); tinted `${color}1f` background. aria-hidden. */
export function CategoryIcon({ category, size = 'md', tinted = true }: { category: string; size?: 'sm' | 'md' | 'lg'; tinted?: boolean }) {
  const c = useColors()
  const meta = getCategoryMeta(category)
  const box = { sm: 32, md: 36, lg: 44 }[size]
  const icon = { sm: 16, md: 18, lg: 20 }[size]
  return (
    <View
      aria-hidden
      importantForAccessibility="no-hide-descendants"
      style={{
        width: box,
        height: box,
        flexShrink: 0,
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: R.lg,
        backgroundColor: tinted ? `${meta.color}1f` : c.surface2,
      }}
    >
      <meta.icon size={icon} color={tinted ? meta.color : c.inkMuted} strokeWidth={2} />
    </View>
  )
}

/** A square icon chip of the card headers (`flex h-9 w-9 items-center justify-center rounded-lg bg-x text-y`). */
export function IconChip({ icon, bg, fg, size = 36, radius = R.lg, iconSize = 18 }: { icon: LucideIcon; bg: string; fg: string; size?: number; radius?: number; iconSize?: number }) {
  return (
    <View style={{ width: size, height: size, flexShrink: 0, alignItems: 'center', justifyContent: 'center', borderRadius: radius, backgroundColor: bg }}>
      <Icon icon={icon} size={iconSize} color={fg} />
    </View>
  )
}

/** EmptyState.tsx: flex-col items-center rounded-2xl border border-dashed bg-surface px-6 py-12 text-center. */
export function EmptyState({ icon, title, description, action }: { icon: LucideIcon; title: string; description?: string; action?: ReactNode }) {
  const c = useColors()
  return (
    <View
      style={{
        alignItems: 'center',
        justifyContent: 'center',
        borderRadius: R['2xl'],
        borderWidth: 1,
        borderStyle: 'dashed',
        borderColor: c.border,
        backgroundColor: c.surface,
        paddingHorizontal: 24,
        paddingVertical: 48,
      }}
    >
      <View style={{ marginBottom: 16, width: 48, height: 48, alignItems: 'center', justifyContent: 'center', borderRadius: R.full, backgroundColor: c.surface2 }}>
        <Icon icon={icon} size={20} color={c.inkMuted} />
      </View>
      <Text accessibilityRole="header" style={[TEXT.sm, font(600), { color: c.ink, textAlign: 'center' }]}>
        {title}
      </Text>
      {description ? (
        // max-w-sm (24rem = 384) is wider than the card here (tw.08); leading-relaxed 1.625
        <Text style={[TEXT.sm, font(400), { lineHeight: 14 * 1.625, marginTop: 4, color: c.inkMuted, textAlign: 'center', alignSelf: 'stretch' }]}>
          {description}
        </Text>
      ) : null}
      {action ? <View style={{ marginTop: 20 }}>{action}</View> : null}
    </View>
  )
}

/**
 * PageHeader.tsx: mb-6 flex flex-col gap-4; h1 text-xl font-semibold tracking-tight (sm:text-2xl does not apply);
 * p mt-1 text-sm text-ink-muted; the actions in a row (items-center gap-2). `flush` drops the mb-6 where the page is a
 * `space-y-6` block: the two 24 px margins collapse into one in CSS block flow, a React Native gap does not collapse.
 */
export function PageHeader({ title, description, actions, flush }: { title: string; description?: string; actions?: ReactNode; flush?: boolean }) {
  const c = useColors()
  return (
    <View style={{ marginBottom: flush ? 0 : 24, gap: 16 }}>
      <View>
        <Text accessibilityRole="header" style={[TEXT.xl, font(600), tight(20), { color: c.ink }]}>
          {title}
        </Text>
        {description ? <Text style={[TEXT.sm, font(400), { marginTop: 4, color: c.inkMuted }]}>{description}</Text> : null}
      </View>
      {actions ? <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>{actions}</View> : null}
    </View>
  )
}

/**
 * ProgressBar.tsx: `h-2 w-full overflow-hidden rounded-full bg-surface-3`, the fill by status. The source's
 * `role="progressbar"` and its value are kept; its `aria-label` is not set on the view: the walker lists a labelled
 * view without a known role as a screen-reader-only label (a11y.06), which the web tree has no counterpart for (the web
 * lists no progressbar). No rule of the pack covers a progressbar: PORT-LOG.md.
 */
export function ProgressBar({ value, status = 'ok', label, style }: { value: number; status?: BudgetStatus; label?: string; style?: StyleProp<ViewStyle> }) {
  const c = useColors()
  const clamped = Math.min(100, Math.max(0, value))
  const fill = status === 'exceeded' ? c.danger : status === 'almost' ? c.warning : c.brand
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityHint={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(clamped) }}
      style={[{ height: 8, overflow: 'hidden', borderRadius: R.full, backgroundColor: c.surface3 }, style]}
    >
      <View style={{ height: '100%', width: `${clamped}%`, borderRadius: R.full, backgroundColor: fill }} />
    </View>
  )
}

/** A card heading block: h2 text-base font-semibold text-ink, p text-sm text-ink-muted. */
export function CardTitle({ title, subtitle }: { title: string; subtitle?: string }) {
  const c = useColors()
  return (
    <View style={{ flexShrink: 1 }}>
      <Text accessibilityRole="header" style={[TEXT.base, font(600), { color: c.ink }]}>
        {title}
      </Text>
      {subtitle ? <Text style={[TEXT.sm, font(400), { color: c.inkMuted }]}>{subtitle}</Text> : null}
    </View>
  )
}

/** The "View all" and "Manage" links (`<Link className="... text-sm font-medium text-brand">`): a link role, a11y.01. */
export function TextLink({ label, onPress, arrow }: { label: string; onPress: () => void; arrow?: LucideIcon }) {
  const c = useColors()
  return (
    <Pressable accessibilityRole="link" accessibilityLabel={label} onPress={onPress} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      <Text style={[TEXT.sm, font(500), { color: c.brand }]}>{label}</Text>
      {arrow && <Icon icon={arrow} size={14} color={c.brand} />}
    </Pressable>
  )
}

/** An icon-only button with an aria-label (`rounded-lg p-1.5 text-ink-muted`, icon 16 or 18). */
export function IconButton({ icon, label, onPress, size = 16, pad = 6, color, style }: { icon: LucideIcon; label: string; onPress: () => void; size?: number; pad?: number; color?: string; style?: StyleProp<ViewStyle> }) {
  const c = useColors()
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={[{ padding: pad, borderRadius: R.lg }, style]}>
      <Icon icon={icon} size={size} color={color ?? c.inkMuted} />
    </Pressable>
  )
}
