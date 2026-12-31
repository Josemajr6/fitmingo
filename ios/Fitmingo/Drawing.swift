import CoreGraphics
import CoreText
import Foundation
import JavaScriptCore

/// Colours written as #rgb, #rrggbb or rgb()/rgba().
func cgColor(_ text: String, alpha: CGFloat = 1) -> CGColor? {
    if text.hasPrefix("#") {
        var hex = String(text.dropFirst())
        if hex.count == 3 { hex = hex.map { "\($0)\($0)" }.joined() }
        guard hex.count == 6, let v = Int(hex, radix: 16) else { return nil }
        return CGColor(srgbRed: CGFloat(v >> 16) / 255, green: CGFloat(v >> 8 & 255) / 255, blue: CGFloat(v & 255) / 255, alpha: alpha)
    }
    guard text.hasPrefix("rgb"), let open = text.firstIndex(of: "(") else { return nil }
    let n = text[text.index(after: open)...].dropLast().split(separator: ",").compactMap { Double($0.trimmingCharacters(in: .whitespaces)) }
    guard n.count >= 3 else { return nil }
    return CGColor(srgbRed: n[0] / 255, green: n[1] / 255, blue: n[2] / 255, alpha: alpha * (n.count > 3 ? n[3] : 1))
}

/// The path syntax used in SVG, enough for our own artwork.
func svgPath(_ d: String) -> CGPath {
    let path = CGMutablePath(), s = Array(d.utf8)
    var i = 0, cmd: UInt8 = 0, p = CGPoint.zero, start = CGPoint.zero, ctrl = CGPoint.zero, last: UInt8 = 0
    func skip() { while i < s.count, s[i] == 32 || s[i] == 44 || s[i] == 10 { i += 1 } }
    func isNumber() -> Bool { skip(); return i < s.count && (s[i] == 45 || s[i] == 46 || (s[i] >= 48 && s[i] <= 57)) }
    func num() -> CGFloat {
        skip(); let from = i; if i < s.count, s[i] == 45 { i += 1 }
        var dot = false
        while i < s.count, (s[i] >= 48 && s[i] <= 57) || (s[i] == 46 && !dot) { if s[i] == 46 { dot = true }; i += 1 }
        if i == from { i += 1; return 0 }
        return CGFloat(Double(String(decoding: s[from..<i], as: UTF8.self)) ?? 0)
    }
    func flag() -> Bool { skip(); defer { i += 1 }; return i < s.count && s[i] == 49 }
    while true {
        skip(); guard i < s.count else { break }
        if !isNumber() { cmd = s[i]; i += 1 }
        let rel = cmd >= 97, up = rel ? cmd - 32 : cmd
        func pt() -> CGPoint { let x = num(), y = num(); return rel ? CGPoint(x: p.x + x, y: p.y + y) : CGPoint(x: x, y: y) }
        let mirror = CGPoint(x: 2 * p.x - ctrl.x, y: 2 * p.y - ctrl.y)
        switch up {
        case 77: p = pt(); start = p; path.move(to: p); cmd = rel ? 108 : 76
        case 76: p = pt(); path.addLine(to: p)
        case 72: let x = num(); p.x = rel ? p.x + x : x; path.addLine(to: p)
        case 86: let y = num(); p.y = rel ? p.y + y : y; path.addLine(to: p)
        case 67: let a = pt(), b = pt(), e = pt(); path.addCurve(to: e, control1: a, control2: b); ctrl = b; p = e
        case 83: let a = last == 67 || last == 83 ? mirror : p, b = pt(), e = pt(); path.addCurve(to: e, control1: a, control2: b); ctrl = b; p = e
        case 81: let a = pt(), e = pt(); path.addQuadCurve(to: e, control: a); ctrl = a; p = e
        case 65:
            var rx = abs(num()), ry = abs(num()); _ = num(); let large = flag(), sweep = flag(), e = pt()
            guard rx > 0, ry > 0, e != p else { path.addLine(to: e); p = e; break }
            let dx = (p.x - e.x) / 2, dy = (p.y - e.y) / 2, k = dx * dx / (rx * rx) + dy * dy / (ry * ry)
            if k > 1 { rx *= sqrt(k); ry *= sqrt(k) }
            let q = max(0, (rx * rx * ry * ry - rx * rx * dy * dy - ry * ry * dx * dx) / (rx * rx * dy * dy + ry * ry * dx * dx))
            let f = (large == sweep ? -1 : 1) * sqrt(q), cx = f * rx * dy / ry, cy = -f * ry * dx / rx
            let c = CGPoint(x: cx + (p.x + e.x) / 2, y: cy + (p.y + e.y) / 2)
            let a0 = atan2((dy - cy) / ry, (dx - cx) / rx); var sweepAngle = atan2((-dy - cy) / ry, (-dx - cx) / rx) - a0
            if sweep, sweepAngle < 0 { sweepAngle += 2 * .pi } else if !sweep, sweepAngle > 0 { sweepAngle -= 2 * .pi }
            let t = CGAffineTransform(translationX: c.x, y: c.y).scaledBy(x: rx, y: ry)
            path.addRelativeArc(center: .zero, radius: 1, startAngle: a0, delta: sweepAngle, transform: t); p = e
        case 90: path.closeSubpath(); p = start
        default: return path
        }
        last = up
    }
    return path
}

/// Draws the avatars, which are small SVG documents written by face.js.
final class SVGPainter: NSObject, XMLParserDelegate {
    private let g: CGContext
    private var clips: [String: CGPath] = [:], stops: [(CGFloat, CGColor)] = [], gradient: CGGradient?
    private var clipId: String?, inherited: [[String: String]] = [[:]]

    private init(_ g: CGContext) { self.g = g }

    static func image(_ svg: String, size: Int) -> CGImage? {
        guard let g = bitmap(size, size) else { return nil }
        g.translateBy(x: 0, y: CGFloat(size)); g.scaleBy(x: CGFloat(size) / 100, y: -CGFloat(size) / 100)
        let painter = SVGPainter(g), parser = XMLParser(data: Data(svg.utf8))
        parser.delegate = painter
        return parser.parse() ? g.makeImage() : nil
    }

    private func shape(_ tag: String, _ a: [String: String]) -> CGPath? {
        func n(_ k: String) -> CGFloat { CGFloat(Double(a[k] ?? "") ?? 0) }
        switch tag {
        case "path": return a["d"].map(svgPath)
        case "circle": return CGPath(ellipseIn: CGRect(x: n("cx") - n("r"), y: n("cy") - n("r"), width: 2 * n("r"), height: 2 * n("r")), transform: nil)
        case "ellipse": return CGPath(ellipseIn: CGRect(x: n("cx") - n("rx"), y: n("cy") - n("ry"), width: 2 * n("rx"), height: 2 * n("ry")), transform: nil)
        case "rect":
            let r = CGRect(x: n("x"), y: n("y"), width: n("width"), height: n("height")), c = min(n("rx"), r.width / 2, r.height / 2)
            return c > 0 ? CGPath(roundedRect: r, cornerWidth: c, cornerHeight: c, transform: nil) : CGPath(rect: r, transform: nil)
        default: return nil
        }
    }

    func parser(_ parser: XMLParser, didStartElement tag: String, namespaceURI: String?, qualifiedName: String?, attributes own: [String: String]) {
        switch tag {
        case "svg": // a close-up shows only a piece of the picture
            let v = (own["viewBox"] ?? "").split(separator: " ").compactMap { Double($0) }
            if v.count == 4, v[2] > 0 { g.scaleBy(x: 100 / v[2], y: 100 / v[3]); g.translateBy(x: -v[0], y: -v[1]) }
        case "clipPath": clipId = own["id"]
        case "linearGradient": stops = []
        case "stop": if let c = cgColor(own["stop-color"] ?? "") { stops.append((CGFloat(Double(own["offset"] ?? "0") ?? 0), c)) }
        case "g":
            g.saveGState()
            if let u = own["clip-path"], let path = clips[String(u.dropFirst(5).dropLast())] { g.addPath(path); g.clip() }
            for step in (own["transform"] ?? "").split(separator: ")") {
                let half = step.split(separator: "("); guard half.count == 2 else { continue }
                let v = half[1].split(separator: " ").compactMap { Double($0) }; guard v.count == 2 else { continue }
                if half[0].contains("translate") { g.translateBy(x: v[0], y: v[1]) } else if half[0].contains("scale") { g.scaleBy(x: v[0], y: v[1]) }
            }
            inherited.append(inherited.last!.merging(own.filter { $0.key == "fill" }) { $1 })
        default:
            let a = inherited.last!.merging(own) { $1 }
            guard var path = shape(tag, a) else { return }
            if let turn = a["transform"], turn.hasPrefix("rotate(") {
                let v = turn.dropFirst(7).dropLast().split(whereSeparator: { $0 == " " || $0 == "," }).compactMap { Double($0) }.map { CGFloat($0) }
                if v.count == 3 { var t = CGAffineTransform(translationX: v[1], y: v[2]).rotated(by: v[0] * .pi / 180).translatedBy(x: -v[1], y: -v[2]); path = path.copy(using: &t) ?? path }
            }
            if let id = clipId { clips[id] = clips[id].map { $0.union(path) } ?? path; return }
            func n(_ k: String, _ d: CGFloat) -> CGFloat { a[k].flatMap(Double.init).map { CGFloat($0) } ?? d }
            let fill = a["fill"] ?? "#000000"
            if fill.hasPrefix("url"), let gradient {
                g.saveGState(); g.addPath(path); g.clip(); g.drawLinearGradient(gradient, start: .zero, end: CGPoint(x: 0, y: 100), options: []); g.restoreGState()
            } else if let c = cgColor(fill, alpha: n("fill-opacity", 1)) { g.addPath(path); g.setFillColor(c); g.fillPath() }
            if let c = cgColor(a["stroke"] ?? "", alpha: n("stroke-opacity", 1)) {
                g.saveGState(); g.addPath(path); g.setStrokeColor(c); g.setLineWidth(n("stroke-width", 1))
                g.setLineCap(a["stroke-linecap"] == "round" ? .round : .butt); g.setLineJoin(a["stroke-linejoin"] == "round" ? .round : .miter)
                if let dash = a["stroke-dasharray"] { g.setLineDash(phase: 0, lengths: dash.split(separator: " ").compactMap { Double($0) }.map { CGFloat($0) }) }
                g.strokePath(); g.restoreGState()
            }
        }
    }

    func parser(_ parser: XMLParser, didEndElement tag: String, namespaceURI: String?, qualifiedName: String?) {
        if tag == "clipPath" { clipId = nil }
        if tag == "linearGradient" { gradient = CGGradient(colorsSpace: nil, colors: stops.map(\.1) as CFArray, locations: stops.map(\.0)) }
        if tag == "g" { g.restoreGState(); inherited.removeLast() }
    }
}

func bitmap(_ w: Int, _ h: Int) -> CGContext? {
    CGContext(data: nil, width: w, height: h, bitsPerComponent: 8, bytesPerRow: w * 4, space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGImageAlphaInfo.premultipliedLast.rawValue)
}

@objc protocol PictureExports: JSExport { var width: Double { get } }
@objc final class Picture: NSObject, PictureExports {
    let image: CGImage
    var width: Double { Double(image.width) }
    init(_ image: CGImage) { self.image = image }
}

/// The part of the browser's 2D canvas that reel.js uses, so the videos are drawn by the same script as on the web.
@objc protocol CanvasExports: JSExport {
    var fillStyle: String { get set }
    var strokeStyle: String { get set }
    var font: String { get set }
    var textAlign: String { get set }
    var lineCap: String { get set }
    var lineJoin: String { get set }
    var lineWidth: Double { get set }
    var globalAlpha: Double { get set }
    func save()
    func restore()
    func translate(_ x: Double, _ y: Double)
    func scale(_ x: Double, _ y: Double)
    func setTransform(_ a: Double, _ b: Double, _ c: Double, _ d: Double, _ e: Double, _ f: Double)
    func fillRect(_ x: Double, _ y: Double, _ w: Double, _ h: Double)
    func beginPath()
    func moveTo(_ x: Double, _ y: Double)
    func lineTo(_ x: Double, _ y: Double)
    func quadraticCurveTo(_ a: Double, _ b: Double, _ x: Double, _ y: Double)
    func bezierCurveTo(_ a: Double, _ b: Double, _ c: Double, _ d: Double, _ x: Double, _ y: Double)
    func ellipse(_ x: Double, _ y: Double, _ rx: Double, _ ry: Double, _ turn: Double, _ from: Double, _ to: Double)
    func fill()
    func stroke()
    func fillText(_ text: String, _ x: Double, _ y: Double)
    func measureText(_ text: String) -> [String: Double]
    func drawImage(_ picture: Picture?, _ x: Double, _ y: Double, _ w: Double, _ h: Double)
}

@objc final class Canvas: NSObject, CanvasExports {
    private let g: CGContext, base: CGAffineTransform
    private var path = CGMutablePath()
    private var fonts: [String: CTFont] = [:]
    var fillStyle = "#000000" { didSet { cgColor(fillStyle).map(g.setFillColor) } }
    var strokeStyle = "#000000" { didSet { cgColor(strokeStyle).map(g.setStrokeColor) } }
    var font = "" , textAlign = "left"
    var lineCap = "butt" { didSet { g.setLineCap(lineCap == "round" ? .round : .butt) } }
    var lineJoin = "miter" { didSet { g.setLineJoin(lineJoin == "round" ? .round : .miter) } }
    var lineWidth = 1.0 { didSet { g.setLineWidth(lineWidth) } }
    var globalAlpha = 1.0 { didSet { g.setAlpha(globalAlpha) } }

    /// The script always draws on 1080 x 1920. The context can be any size with that shape.
    init(_ g: CGContext) {
        self.g = g
        let k = CGFloat(g.width) / 1080
        base = CGAffineTransform(a: k, b: 0, c: 0, d: -k, tx: 0, ty: CGFloat(g.height))
        g.interpolationQuality = .high
    }

    func save() { g.saveGState() }
    func restore() { g.restoreGState() }
    func translate(_ x: Double, _ y: Double) { g.translateBy(x: x, y: y) }
    func scale(_ x: Double, _ y: Double) { g.scaleBy(x: x, y: y) }
    func setTransform(_ a: Double, _ b: Double, _ c: Double, _ d: Double, _ e: Double, _ f: Double) {
        g.concatenate(g.ctm.inverted()); g.concatenate(CGAffineTransform(a: a, b: b, c: c, d: d, tx: e, ty: f).concatenating(base))
    }
    func fillRect(_ x: Double, _ y: Double, _ w: Double, _ h: Double) { g.fill(CGRect(x: x, y: y, width: w, height: h)) }
    func beginPath() { path = CGMutablePath() }
    func moveTo(_ x: Double, _ y: Double) { path.move(to: CGPoint(x: x, y: y)) }
    func lineTo(_ x: Double, _ y: Double) { path.addLine(to: CGPoint(x: x, y: y)) }
    func quadraticCurveTo(_ a: Double, _ b: Double, _ x: Double, _ y: Double) { path.addQuadCurve(to: CGPoint(x: x, y: y), control: CGPoint(x: a, y: b)) }
    func bezierCurveTo(_ a: Double, _ b: Double, _ c: Double, _ d: Double, _ x: Double, _ y: Double) { path.addCurve(to: CGPoint(x: x, y: y), control1: CGPoint(x: a, y: b), control2: CGPoint(x: c, y: d)) }
    func ellipse(_ x: Double, _ y: Double, _ rx: Double, _ ry: Double, _ turn: Double, _ from: Double, _ to: Double) {
        path.addRelativeArc(center: .zero, radius: 1, startAngle: from, delta: min(to - from, 2 * .pi), transform: CGAffineTransform(translationX: x, y: y).rotated(by: turn).scaledBy(x: rx, y: ry))
    }
    func fill() { g.addPath(path); g.fillPath() }
    func stroke() { g.addPath(path); g.strokePath() }

    private func line(_ text: String) -> (CTLine, Double) {
        if fonts[font] == nil {
            let parts = font.split(separator: " "), weight = Int(parts.first ?? "") ?? 400, size = parts.dropFirst().first.flatMap { Double($0.dropLast(2)) } ?? 40
            let name = weight >= 800 ? "AvenirNextCondensed-Heavy" : weight >= 700 ? "AvenirNextCondensed-Bold" : weight >= 600 ? "AvenirNextCondensed-DemiBold" : "AvenirNextCondensed-Medium"
            fonts[font] = CTFontCreateWithName(name as CFString, size, nil)
        }
        let attributes = [kCTFontAttributeName: fonts[font]!, kCTForegroundColorFromContextAttributeName: true] as CFDictionary
        let line = CTLineCreateWithAttributedString(CFAttributedStringCreate(nil, text as CFString, attributes))
        return (line, CTLineGetTypographicBounds(line, nil, nil, nil))
    }
    func measureText(_ text: String) -> [String: Double] { ["width": line(text).1] }
    func fillText(_ text: String, _ x: Double, _ y: Double) {
        let (l, w) = line(text)
        g.saveGState(); g.translateBy(x: x - (textAlign == "right" ? w : textAlign == "center" ? w / 2 : 0), y: y); g.scaleBy(x: 1, y: -1)
        g.textMatrix = .identity; g.textPosition = .zero; CTLineDraw(l, g); g.restoreGState()
    }
    func drawImage(_ picture: Picture?, _ x: Double, _ y: Double, _ w: Double, _ h: Double) {
        guard let image = picture?.image else { return }
        g.saveGState(); g.translateBy(x: x, y: y + h); g.scaleBy(x: 1, y: -1); g.draw(image, in: CGRect(x: 0, y: 0, width: w, height: h)); g.restoreGState()
    }
}
