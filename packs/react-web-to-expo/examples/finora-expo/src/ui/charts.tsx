import { useState } from 'react'
import { View } from 'react-native'
import Svg, { Defs, G, Line, LinearGradient, Path, Stop, Text as SvgText } from 'react-native-svg'
import { useColors } from '../theme'

/**
 * Stand-ins for the recharts charts of the original (no rule of this pack covers a chart library: PORT-LOG.md). Each
 * chart is one Svg, as recharts draws one <svg>, and the walker reads both as one image. The geometry follows the
 * props in the source (margins, axis widths, radii, padding angle, bar size and radius, colours and gradient stops) and
 * recharts' defaults where the source sets none (5 ticks with "nice" steps, a 30 px x axis, 10 % bar category gap,
 * ticks 11 px in `--ink-muted` from index.css). Tick label widths are estimated, not measured, for `minTickGap`.
 */

const TICK_FONT = 11
const X_AXIS_HEIGHT = 30
const TICK_GAP = 8

/** recharts getNiceTickValues for a domain and 5 ticks (getFormatStep with the 0.05 step ratio). */
export function niceTicks(min: number, max: number, count = 5): number[] {
  if (min === max) {
    return [min]
  }
  const rough = (max - min) / (count - 1)
  const digits = Math.floor(Math.log10(Math.abs(rough))) + 1
  const ratio = rough / 10 ** digits
  const step = Math.ceil(ratio / 0.05) * 0.05 * 10 ** digits
  const start = Math.floor(min / step) * step
  const ticks: number[] = []
  let v = start
  while (ticks.length < 50) {
    ticks.push(Math.round(v * 1e6) / 1e6)
    if (v >= max) break
    v += step
  }
  while (ticks.length < count) ticks.push(Math.round((ticks[ticks.length - 1] + step) * 1e6) / 1e6)
  return ticks
}

/** d3's curveMonotoneX (recharts `type="monotone"`): the path through the points. */
function monotonePath(pts: Array<[number, number]>): string {
  const n = pts.length
  if (n === 0) return ''
  if (n === 1) return `M${pts[0][0]},${pts[0][1]}`
  const sign = (x: number) => (x < 0 ? -1 : 1)
  const t: number[] = new Array(n).fill(0)
  for (let i = 1; i < n - 1; i++) {
    const [x0, y0] = pts[i - 1]
    const [x1, y1] = pts[i]
    const [x2, y2] = pts[i + 1]
    const h0 = x1 - x0
    const h1 = x2 - x1
    const s0 = (y1 - y0) / h0
    const s1 = (y2 - y1) / h1
    const p = (s0 * h1 + s1 * h0) / (h0 + h1)
    t[i] = (sign(s0) + sign(s1)) * Math.min(Math.abs(s0), Math.abs(s1), 0.5 * Math.abs(p)) || 0
  }
  if (n === 2) {
    const s = (pts[1][1] - pts[0][1]) / (pts[1][0] - pts[0][0])
    t[0] = s
    t[1] = s
  } else {
    t[0] = (3 * (pts[1][1] - pts[0][1])) / (pts[1][0] - pts[0][0]) / 2 - t[1] / 2
    t[n - 1] = (3 * (pts[n - 1][1] - pts[n - 2][1])) / (pts[n - 1][0] - pts[n - 2][0]) / 2 - t[n - 2] / 2
  }
  let d = `M${pts[0][0]},${pts[0][1]}`
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pts[i]
    const [x1, y1] = pts[i + 1]
    const dx = (x1 - x0) / 3
    d += `C${x0 + dx},${y0 + dx * t[i]},${x1 - dx},${y1 - dx * t[i + 1]},${x1},${y1}`
  }
  return d
}

/** Which x labels recharts keeps with `interval="preserveEnd"` and a `minTickGap` (widths estimated). */
function visibleTicks(xs: number[], labels: string[], minTickGap: number): boolean[] {
  const keep = xs.map(() => false)
  const width = (s: string) => s.length * TICK_FONT * 0.58
  let edge = Infinity
  for (let i = xs.length - 1; i >= 0; i--) {
    const w = width(labels[i])
    const right = xs[i] + w / 2
    if (right + minTickGap <= edge || i === xs.length - 1) {
      keep[i] = true
      edge = xs[i] - w / 2
    }
  }
  return keep
}

function useWidth(): [number, (w: number) => void] {
  return useState(0)
}

interface AreaSeries {
  key: string
  color: string
  topOpacity: number
}

/** SpendingChart's AreaChart: margin top 8 right 8, YAxis width 54, XAxis padding 8 / 8, grid without vertical lines. */
export function AreaChart({
  data,
  height,
  series,
  formatY,
  minTickGap,
  yWidth = 54,
}: {
  data: Array<{ label: string } & Record<string, number | string>>
  height: number
  series: AreaSeries[]
  formatY: (v: number) => string
  minTickGap: number
  yWidth?: number
}) {
  const c = useColors()
  const [w, setW] = useWidth()
  const values = data.flatMap((p) => series.map((s) => Number(p[s.key])))
  const max = Math.max(0, ...values)
  const ticks = niceTicks(0, max)
  const top = 8
  const bottom = height - X_AXIS_HEIGHT
  const left = yWidth
  const right = w - 8
  const x0 = left + 8
  const x1 = right - 8
  const lo = ticks[0]
  const hi = ticks[ticks.length - 1] || 1
  const y = (v: number) => bottom - ((v - lo) / (hi - lo || 1)) * (bottom - top)
  const x = (i: number) => (data.length <= 1 ? (x0 + x1) / 2 : x0 + ((x1 - x0) * i) / (data.length - 1))
  const xs = data.map((_, i) => x(i))
  const keep = visibleTicks(xs, data.map((p) => p.label), minTickGap)
  return (
    <View style={{ height, width: '100%' }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          <Defs>
            {series.map((s) => (
              <LinearGradient key={s.key} id={`fill-${s.key}`} x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={s.color} stopOpacity={s.topOpacity} />
                <Stop offset="100%" stopColor={s.color} stopOpacity={0} />
              </LinearGradient>
            ))}
          </Defs>
          {ticks.map((t) => (
            <G key={`y${t}`}>
              <Line x1={left} x2={right} y1={y(t)} y2={y(t)} stroke={c.border} strokeDasharray="3 3" />
              <SvgText x={left - TICK_GAP} y={y(t) + 4} fontSize={TICK_FONT} fill={c.inkMuted} textAnchor="end">
                {formatY(t)}
              </SvgText>
            </G>
          ))}
          {series.map((s) => {
            const pts = data.map((p, i) => [xs[i], y(Number(p[s.key]))] as [number, number])
            const line = monotonePath(pts)
            const area = pts.length ? `${line}L${pts[pts.length - 1][0]},${y(lo)}L${pts[0][0]},${y(lo)}Z` : ''
            return (
              <G key={s.key}>
                <Path d={area} fill={`url(#fill-${s.key})`} />
                <Path d={line} fill="none" stroke={s.color} strokeWidth={2} />
              </G>
            )
          })}
          {data.map((p, i) =>
            keep[i] ? (
              <SvgText key={`x${i}`} x={xs[i]} y={bottom + TICK_GAP + TICK_FONT} fontSize={TICK_FONT} fill={c.inkMuted} textAnchor="middle">
                {p.label}
              </SvgText>
            ) : null,
          )}
        </Svg>
      ) : null}
    </View>
  )
}

/** TrendChart's BarChart: margin top 8 right 8, YAxis width 52, bars radius [6, 6, 0, 0], maxBarSize 28, minTickGap 16. */
export function BarChart({
  data,
  height,
  color,
  negativeColor,
  formatY,
  formatX,
  yWidth = 52,
}: {
  data: Array<{ key: string; value: number }>
  height: number
  color: string
  negativeColor?: string
  formatY: (v: number) => string
  formatX: (key: string) => string
  yWidth?: number
}) {
  const c = useColors()
  const [w, setW] = useWidth()
  const vals = data.map((d) => d.value)
  const ticks = niceTicks(Math.min(0, ...vals), Math.max(0, ...vals))
  const top = 8
  const bottom = height - X_AXIS_HEIGHT
  const left = yWidth
  const right = w - 8
  const lo = ticks[0]
  const hi = ticks[ticks.length - 1] || 1
  const y = (v: number) => bottom - ((v - lo) / (hi - lo || 1)) * (bottom - top)
  const band = (right - left) / Math.max(1, data.length)
  const barW = Math.min(28, band * 0.8)
  const xs = data.map((_, i) => left + band * i + band / 2)
  const labels = data.map((d) => formatX(d.key))
  const keep = visibleTicks(xs, labels, 16)
  const r = 6
  const bar = (cx: number, v: number) => {
    const x0 = cx - barW / 2
    const yv = y(v)
    const y0 = y(0)
    const h = Math.abs(y0 - yv)
    if (h === 0) return ''
    const rr = Math.min(r, h, barW / 2)
    if (v >= 0) {
      return `M${x0},${y0}L${x0},${yv + rr}Q${x0},${yv} ${x0 + rr},${yv}L${x0 + barW - rr},${yv}Q${x0 + barW},${yv} ${x0 + barW},${yv + rr}L${x0 + barW},${y0}Z`
    }
    // recharts draws a negative bar from the value up to zero, the radius at the zero end
    return `M${x0},${yv}L${x0},${y0 + rr}Q${x0},${y0} ${x0 + rr},${y0}L${x0 + barW - rr},${y0}Q${x0 + barW},${y0} ${x0 + barW},${y0 + rr}L${x0 + barW},${yv}Z`
  }
  return (
    <View style={{ height, width: '100%' }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      {w > 0 ? (
        <Svg width={w} height={height}>
          {ticks.map((t) => (
            <G key={`y${t}`}>
              <Line x1={left} x2={right} y1={y(t)} y2={y(t)} stroke={c.border} strokeDasharray="3 3" />
              <SvgText x={left - TICK_GAP} y={y(t) + 4} fontSize={TICK_FONT} fill={c.inkMuted} textAnchor="end">
                {formatY(t)}
              </SvgText>
            </G>
          ))}
          {data.map((d, i) => (
            <Path key={d.key} d={bar(xs[i], d.value)} fill={negativeColor !== undefined && d.value < 0 ? negativeColor : color} />
          ))}
          {data.map((d, i) =>
            keep[i] ? (
              <SvgText key={`x${d.key}`} x={xs[i]} y={bottom + TICK_GAP + TICK_FONT} fontSize={TICK_FONT} fill={c.inkMuted} textAnchor="middle">
                {labels[i]}
              </SvgText>
            ) : null,
          )}
        </Svg>
      ) : null}
    </View>
  )
}

/** recharts' polar angle: 0 at 3 o'clock, counter-clockwise. */
function polar(cx: number, cy: number, r: number, deg: number): [number, number] {
  const a = (-deg * Math.PI) / 180
  return [cx + r * Math.cos(a), cy + r * Math.sin(a)]
}

/** A Pie with innerRadius/outerRadius, paddingAngle, stroke (the surface colour) of strokeWidth 2; startAngle 0, endAngle 360. */
export function Donut({
  items,
  size,
  inner,
  outer,
  paddingAngle = 2,
  center,
}: {
  items: Array<{ name: string; value: number; color: string }>
  size: number
  inner: number
  outer: number
  paddingAngle?: number
  center?: { label: string; value: string }
}) {
  const c = useColors()
  const cx = size / 2
  const cy = size / 2
  const nonZero = items.filter((i) => i.value > 0)
  const sum = nonZero.reduce((s, i) => s + i.value, 0)
  const total = 360 - nonZero.length * paddingAngle
  let angle = 0
  const sectors = nonZero.map((item, i) => {
    const start = i === 0 ? 0 : angle + paddingAngle
    const end = start + (sum > 0 ? (item.value / sum) * total : 0)
    angle = end
    const large = end - start > 180 ? 1 : 0
    const [ox0, oy0] = polar(cx, cy, outer, start)
    const [ox1, oy1] = polar(cx, cy, outer, end)
    const [ix1, iy1] = polar(cx, cy, inner, end)
    const [ix0, iy0] = polar(cx, cy, inner, start)
    const d = `M${ox0},${oy0}A${outer},${outer} 0 ${large} 0 ${ox1},${oy1}L${ix1},${iy1}A${inner},${inner} 0 ${large} 1 ${ix0},${iy0}Z`
    return <Path key={item.name} d={d} fill={item.color} stroke={c.surface} strokeWidth={2} />
  })
  return (
    <Svg width={size} height={size}>
      {sectors}
      {center ? (
        <G>
          <SvgText x={cx} y={size * 0.47} fontSize={11} fill={c.inkMuted} textAnchor="middle">
            {center.label}
          </SvgText>
          <SvgText x={cx} y={size * 0.58} fontSize={16} fontWeight="600" fill={c.ink} textAnchor="middle">
            {center.value}
          </SvgText>
        </G>
      ) : null}
    </Svg>
  )
}
