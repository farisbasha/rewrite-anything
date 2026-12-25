import SwiftUI
import UIKit

extension Color {
    init(hex: UInt32, alpha: Double = 1) {
        self.init(.sRGB, red: Double((hex >> 16) & 0xFF) / 255, green: Double((hex >> 8) & 0xFF) / 255, blue: Double(hex & 0xFF) / 255, opacity: alpha)
    }
}

/// Material 3 colour roles of the original: ColorScheme.fromSeed(seedColor: 0xFFF59E0B), light and dark (MaterialApp themeMode:
/// ThemeMode.system, lib/main.dart). The tonal-spot scheme Flutter computes: the same tables as examples/streaks-expo/src/theme.ts
/// (material-color-utilities SchemeTonalSpot; the light table is checked against pixels of the running original there, the dark one is
/// not). Each role is a dynamic UIColor, so it follows the system appearance like the original.
enum C {
    static func dyn(_ light: UInt32, _ dark: UInt32) -> Color {
        Color(UIColor { $0.userInterfaceStyle == .dark ? UIColor(hex: dark) : UIColor(hex: light) })
    }
    static let primary = dyn(0x825513, 0xF8BB71)
    static let onPrimary = dyn(0xFFFFFF, 0x472A00)
    static let primaryContainer = dyn(0xFFDDB8, 0x653E00)
    static let onPrimaryContainer = dyn(0x653E00, 0xFFDDB8)
    static let secondaryContainer = dyn(0xFCDDBD, 0x57432B)
    static let onSecondaryContainer = dyn(0x57432B, 0xFCDDBD)
    static let surface = dyn(0xFFF8F4, 0x18120C)
    static let onSurface = dyn(0x211A13, 0xEEE0D4)
    static let onSurfaceVariant = dyn(0x504539, 0xD4C4B5)
    static let outline = dyn(0x827568, 0x9C8E80)
    static let outlineVariant = dyn(0xD4C4B5, 0x504539)
    static let surfaceContainerLow = dyn(0xFFF1E5, 0x211A13)
    static let surfaceContainer = dyn(0xF9ECE0, 0x251E17)
    static let surfaceContainerHigh = dyn(0xF3E6DA, 0x302921)
    static let surfaceContainerHighest = dyn(0xEEE0D4, 0x3B332B)
    // the error palette of the tonal-spot scheme: tone 40 light, tone 80 dark
    static let error = dyn(0xBA1A1A, 0xFFB4AB)
}

extension UIColor {
    convenience init(hex: UInt32) {
        self.init(red: CGFloat((hex >> 16) & 0xFF) / 255, green: CGFloat((hex >> 8) & 0xFF) / 255, blue: CGFloat(hex & 0xFF) / 255, alpha: 1)
    }
}

/// Flutter's curves (packages/flutter/lib/src/animation/curves.dart) as SwiftUI timing curves. A Flutter route or implicit animation
/// runs the curve forward on the way in and backward on the way out; [reversed] is the curve SwiftUI needs for the way out.
struct FlutterCurve {
    let x1: Double, y1: Double, x2: Double, y2: Double
    static let easeOutBack = FlutterCurve(x1: 0.175, y1: 0.885, x2: 0.32, y2: 1.275)
    static let easeOutCubic = FlutterCurve(x1: 0.215, y1: 0.61, x2: 0.355, y2: 1)
    static let easeOut = FlutterCurve(x1: 0, y1: 0, x2: 0.58, y2: 1)
    static let ease = FlutterCurve(x1: 0.25, y1: 0.1, x2: 0.25, y2: 1)
    static let legacyDecelerate = FlutterCurve(x1: 0, y1: 0, x2: 0.2, y2: 1)
    var reversed: FlutterCurve { FlutterCurve(x1: 1 - x2, y1: 1 - y2, x2: 1 - x1, y2: 1 - y1) }
    func animation(_ seconds: Double) -> Animation { .timingCurve(x1, y1, x2, y2, duration: seconds) }
}

/// AppTheme.palette of the original.
let palette: [Color] = [0xF59E0B, 0xEF4444, 0x10B981, 0x3B82F6, 0x8B5CF6, 0xEC4899].map { Color(hex: $0) }

/// A Material 3 text style of Typography.englishLike2021 (packages/flutter/lib/src/material/typography.dart, Flutter 3.50.3).
enum Role {
    case headlineMedium, headlineSmall, titleLarge, titleMedium, titleSmall, labelLarge, labelMedium, labelSmall, bodyLarge, bodyMedium, bodySmall

    var spec: (size: CGFloat, weight: Int, spacing: CGFloat, height: CGFloat) {
        switch self {
        case .headlineMedium: (28, 400, 0, 1.29)
        case .headlineSmall: (24, 400, 0, 1.33)
        case .titleLarge: (22, 400, 0, 1.27)
        case .titleMedium: (16, 500, 0.15, 1.5)
        case .titleSmall: (14, 500, 0.1, 1.43)
        case .labelLarge: (14, 500, 0.1, 1.43)
        case .labelMedium: (12, 500, 0.5, 1.33)
        case .labelSmall: (11, 500, 0.5, 1.45)
        case .bodyLarge: (16, 400, 0.5, 1.5)
        case .bodyMedium: (14, 400, 0.25, 1.43)
        case .bodySmall: (12, 400, 0.4, 1.33)
        }
    }

    /// Flutter's line box: size x height, the extra leading split evenly (leadingDistribution: even).
    var line: CGFloat { spec.size * spec.height }

    /// Typography.material2021(platform: iOS): display, headline and titleLarge use CupertinoSystemDisplay (material/typography.dart).
    var display: Bool { self == .headlineMedium || self == .headlineSmall || self == .titleLarge }
}

/// SF's size-dependent tracking (track 0 of the `trak` table of SFUI.ttf, iOS 26.5 runtime, units of 2048, linear between sizes).
/// Flutter's Skia turns this tracking off; UIKit applies it and adds a kern on top (packs/flutter-to-expo/mappings/ios-rules.md, rule 1).
private let sfTrak: [(CGFloat, CGFloat)] = [
    (6, 82), (9, 38), (10, 24), (11, 12), (12, 0), (13, -12), (14, -22), (15, -32), (16, -40), (17, -52), (20, -46), (22, -24),
    (24, 6), (28, 28), (32, 26), (36, 21), (50, 14), (64, 7), (80, 0),
]

func sfTracking(_ size: CGFloat) -> CGFloat {
    if size <= sfTrak[0].0 { return sfTrak[0].1 / 2048 * size }
    for i in 1..<sfTrak.count where size <= sfTrak[i].0 {
        let (s0, u0) = sfTrak[i - 1], (s1, u1) = sfTrak[i]
        return (u0 + (u1 - u0) * (size - s0) / (s1 - s0)) / 2048 * size
    }
    return 0
}

/// The kern that spaces UIKit's SF like Flutter's: Flutter's letterSpacing minus the tracking UIKit adds; never exactly 0
/// (a kern of exactly 0 turns pair kerning off).
func flutterKern(_ role: Role) -> CGFloat {
    let v = role.spec.spacing - sfTracking(role.spec.size)
    return v == 0 ? 0.0001 : v
}

private var fontCache: [String: UIFont] = [:]

/// The SF face Flutter draws. Display roles: the system font at optical size 29 with Flutter's `wght` (w800 is 780; the engine's
/// MatchSystemUIFont), copied to every size. Text roles: the plain system font (their opsz clamps to 17 on both sides).
func flutterFont(_ role: Role, weight: Int? = nil) -> UIFont {
    let w = weight ?? role.spec.weight
    let key = "\(role)-\(w)"
    if let f = fontCache[key] { return f }
    let size = role.spec.size
    let f: UIFont
    if role.display {
        let wght = w == 800 ? 780 : w == 900 ? 810 : w
        var axes: [Int: Int] = [0x6F70_737A: 29]
        if wght != 400 { axes[0x7767_6874] = wght }
        let d = UIFont.systemFont(ofSize: size).fontDescriptor.addingAttributes([UIFontDescriptor.AttributeName(rawValue: kCTFontVariationAttribute as String): axes])
        f = UIFont(descriptor: d, size: size)
    } else {
        let weights: [Int: UIFont.Weight] = [400: .regular, 500: .medium, 600: .semibold, 700: .bold, 800: .heavy, 900: .black]
        f = UIFont.systemFont(ofSize: size, weight: weights[w] ?? .regular)
    }
    fontCache[key] = f
    return f
}

/// The exact width of one line as UIKit lays it out with the same font and kern.
func textWidth(_ s: String, _ role: Role, weight: Int? = nil) -> CGFloat {
    (s as NSString).size(withAttributes: [.font: flutterFont(role, weight: weight), .kern: flutterKern(role)]).width
}

/// A Flutter Text: Flutter's line box (size x height, even leading), its SF face and spacing. [strike] is TextDecoration.lineThrough in the
/// theme's decoration colour (onSurface): SkParagraph's bar centred on baseline - yStrikeoutPosition, yStrikeoutSize high (SFUI.ttf
/// OS/2: 620 and 120 of 2048), as wide as the line (packs/flutter-to-expo/mappings/ios-rules.md, rule 2).
struct Txt: View {
    let text: String
    let role: Role
    let color: Color
    var weight: Int?
    var strike: Color?
    var lines: Int?
    /// A text that is its own accessibility element (not inside a labelled card): its frame is the line box, as Flutter's text node is.
    var element: Bool

    init(_ text: String, _ role: Role, _ color: Color, weight: Int? = nil, strike: Color? = nil, lines: Int? = nil, element: Bool = false) {
        self.text = text
        self.role = role
        self.color = color
        self.weight = weight
        self.strike = strike
        self.lines = lines
        self.element = element
    }

    var body: some View {
        let font = flutterFont(role, weight: weight)
        let natural = font.lineHeight
        let pad = (role.line - natural) / 2
        Text(text)
            .font(Font(font as CTFont))
            .kerning(flutterKern(role))
            .foregroundStyle(color)
            .lineLimit(lines)
            .truncationMode(.tail)
            .lineSpacing(role.line - natural)
            .padding(.vertical, pad)
            // a standalone text's element frame is the line box (the even-leading padding included), not the glyphs. Only there: on
            // every text this exposed the texts inside labelled cards and moved the switches' frames to their tiles (run 51534820474).
            .lineBoxElement(element)
            .fixedSize(horizontal: false, vertical: true)
            .overlay(alignment: .topLeading) {
                if let strike {
                    let size = role.spec.size
                    let baseline = pad + font.ascender
                    let t = 120 / 2048 * size
                    Rectangle().fill(strike)
                        .frame(width: textWidth(text, role, weight: weight), height: t)
                        .offset(y: baseline - 620 / 2048 * size - t / 2)
                        .accessibilityHidden(true)
                }
            }
    }
}

/// Flutter's Icon: the glyph drawn in a [size] square (24 pt by default).
struct Icon: View {
    let name: String
    let color: Color
    var size: CGFloat = 24

    init(_ name: String, _ color: Color, size: CGFloat = 24) {
        self.name = name
        self.color = color
        self.size = size
    }

    var body: some View {
        IconShape(name: name).fill(color).frame(width: size, height: size).accessibilityHidden(true)
    }
}

struct IconShape: Shape {
    let name: String
    func path(in rect: CGRect) -> Path {
        let s = rect.width / 24
        var p = Path()
        for d in iconPaths[name] ?? [] { p.addPath(SVGPath.parse(d)) }
        return p.applying(CGAffineTransform(scaleX: s, y: s).translatedBy(x: rect.minX / s, y: rect.minY / s))
    }
}

/// A small SVG path-data parser (M L H V C S Q T A Z, absolute and relative), enough for the Material icon outlines.
enum SVGPath {
    static func parse(_ d: String) -> Path {
        var p = Path()
        let chars = Array(d)
        var i = 0
        var cmd: Character = "M"
        var cur = CGPoint.zero, start = CGPoint.zero, lastCtrl: CGPoint?
        var prevCmd: Character = " "

        func skip() { while i < chars.count, chars[i] == " " || chars[i] == "," || chars[i] == "\n" { i += 1 } }
        func number() -> CGFloat {
            skip()
            var s = ""
            if i < chars.count, chars[i] == "-" || chars[i] == "+" { s.append(chars[i]); i += 1 }
            var dot = false, exp = false
            while i < chars.count {
                let c = chars[i]
                if c.isNumber { s.append(c) } else if c == ".", !dot, !exp { dot = true; s.append(c) } else if c == "e" || c == "E", !exp {
                    exp = true; s.append(c)
                    if i + 1 < chars.count, chars[i + 1] == "-" || chars[i + 1] == "+" { i += 1; s.append(chars[i]) }
                } else { break }
                i += 1
            }
            return CGFloat(Double(s) ?? 0)
        }
        func flag() -> Bool { skip(); let f = chars[i] == "1"; i += 1; return f }
        func hasNumber() -> Bool { skip(); return i < chars.count && (chars[i].isNumber || chars[i] == "-" || chars[i] == "+" || chars[i] == ".") }

        while i < chars.count {
            skip()
            if i >= chars.count { break }
            if chars[i].isLetter, chars[i] != "e", chars[i] != "E" { cmd = chars[i]; i += 1 } else if !hasNumber() { i += 1; continue }
            let rel = cmd.isLowercase
            let base = rel ? cur : .zero
            switch cmd.uppercased().first! {
            case "M":
                cur = CGPoint(x: base.x + number(), y: base.y + number()); start = cur; p.move(to: cur)
                cmd = rel ? "l" : "L"; lastCtrl = nil
            case "L":
                cur = CGPoint(x: base.x + number(), y: base.y + number()); p.addLine(to: cur); lastCtrl = nil
            case "H":
                cur = CGPoint(x: (rel ? cur.x : 0) + number(), y: cur.y); p.addLine(to: cur); lastCtrl = nil
            case "V":
                cur = CGPoint(x: cur.x, y: (rel ? cur.y : 0) + number()); p.addLine(to: cur); lastCtrl = nil
            case "C":
                let c1 = CGPoint(x: base.x + number(), y: base.y + number())
                let c2 = CGPoint(x: base.x + number(), y: base.y + number())
                cur = CGPoint(x: base.x + number(), y: base.y + number())
                p.addCurve(to: cur, control1: c1, control2: c2); lastCtrl = c2
            case "S":
                let c1 = "CcSs".contains(prevCmd) && lastCtrl != nil ? CGPoint(x: 2 * cur.x - lastCtrl!.x, y: 2 * cur.y - lastCtrl!.y) : cur
                let c2 = CGPoint(x: base.x + number(), y: base.y + number())
                cur = CGPoint(x: base.x + number(), y: base.y + number())
                p.addCurve(to: cur, control1: c1, control2: c2); lastCtrl = c2
            case "Q":
                let c = CGPoint(x: base.x + number(), y: base.y + number())
                cur = CGPoint(x: base.x + number(), y: base.y + number())
                p.addQuadCurve(to: cur, control: c); lastCtrl = c
            case "T":
                let c = "QqTt".contains(prevCmd) && lastCtrl != nil ? CGPoint(x: 2 * cur.x - lastCtrl!.x, y: 2 * cur.y - lastCtrl!.y) : cur
                cur = CGPoint(x: base.x + number(), y: base.y + number())
                p.addQuadCurve(to: cur, control: c); lastCtrl = c
            case "A":
                let rx = number(), ry = number(), rot = number(), large = flag(), sweep = flag()
                let end = CGPoint(x: base.x + number(), y: base.y + number())
                arc(&p, from: cur, to: end, rx: rx, ry: ry, angle: rot, large: large, sweep: sweep)
                cur = end; lastCtrl = nil
            case "Z":
                p.closeSubpath(); cur = start; lastCtrl = nil
            default: break
            }
            prevCmd = cmd
        }
        return p
    }

    /// SVG endpoint arc to cubic Béziers (SVG 1.1, appendix F.6).
    static func arc(_ p: inout Path, from a: CGPoint, to b: CGPoint, rx rx0: CGFloat, ry ry0: CGFloat, angle: CGFloat, large: Bool, sweep: Bool) {
        if a == b { return }
        var rx = abs(rx0), ry = abs(ry0)
        if rx == 0 || ry == 0 { p.addLine(to: b); return }
        let phi = angle * .pi / 180, cp = cos(phi), sp = sin(phi)
        let dx = (a.x - b.x) / 2, dy = (a.y - b.y) / 2
        let x1 = cp * dx + sp * dy, y1 = -sp * dx + cp * dy
        let lambda = x1 * x1 / (rx * rx) + y1 * y1 / (ry * ry)
        if lambda > 1 { rx *= sqrt(lambda); ry *= sqrt(lambda) }
        let num = rx * rx * ry * ry - rx * rx * y1 * y1 - ry * ry * x1 * x1
        var coef = sqrt(max(0, num / (rx * rx * y1 * y1 + ry * ry * x1 * x1)))
        if large == sweep { coef = -coef }
        let cx1 = coef * rx * y1 / ry, cy1 = -coef * ry * x1 / rx
        let cx = cp * cx1 - sp * cy1 + (a.x + b.x) / 2, cy = sp * cx1 + cp * cy1 + (a.y + b.y) / 2
        func ang(_ ux: CGFloat, _ uy: CGFloat, _ vx: CGFloat, _ vy: CGFloat) -> CGFloat {
            let s: CGFloat = ux * vy - uy * vx < 0 ? -1 : 1
            let d = (ux * vx + uy * vy) / (sqrt(ux * ux + uy * uy) * sqrt(vx * vx + vy * vy))
            return s * acos(min(1, max(-1, d)))
        }
        let t1 = ang(1, 0, (x1 - cx1) / rx, (y1 - cy1) / ry)
        var dt = ang((x1 - cx1) / rx, (y1 - cy1) / ry, (-x1 - cx1) / rx, (-y1 - cy1) / ry)
        if !sweep, dt > 0 { dt -= 2 * .pi } else if sweep, dt < 0 { dt += 2 * .pi }
        let n = Int(ceil(abs(dt) / (.pi / 2)))
        let step = dt / CGFloat(n)
        let k = 4 / 3 * tan(step / 4)
        var t = t1
        for _ in 0..<n {
            let c1 = cos(t), s1 = sin(t), c2 = cos(t + step), s2 = sin(t + step)
            func pt(_ x: CGFloat, _ y: CGFloat) -> CGPoint { CGPoint(x: cx + cp * rx * x - sp * ry * y, y: cy + sp * rx * x + cp * ry * y) }
            p.addCurve(to: pt(c2, s2), control1: pt(c1 - k * s1, s1 + k * c1), control2: pt(c2 + k * s2, s2 - k * c2))
            t += step
        }
    }
}

extension View {
    /// The accessibility frame over this view's whole box (a standalone text's line box, a field's decorated box).
    @ViewBuilder func lineBoxElement(_ on: Bool) -> some View {
        if on { contentShape(.accessibility, Rectangle()) } else { self }
    }
}
