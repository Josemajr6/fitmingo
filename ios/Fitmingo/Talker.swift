import SwiftUI

/// A trainer who talks: cast.js says how they stand at every moment and this shows it, one layer over another.
/// Anybody else, and phones that asked for less motion, get the still picture.
struct Talker: View {
    @Environment(Model.self) private var model
    @Environment(\.accessibilityReduceMotion) private var still
    var face: FaceParts?, say = "", loud = false
    @State private var layers: [String: UIImage] = [:]
    @State private var start = Date.distantFuture
    private var cast: Int { face?["cast"] ?? 0 }
    private static let anchor = UnitPoint(x: 59 / 114, y: 96 / 114)

    var body: some View {
        Group {
            if cast > 0, !still, !layers.isEmpty { TimelineView(.animation(minimumInterval: 1 / 30)) { stage(model.script.pose(cast, at: $0.date.timeIntervalSince(start) - 0.3, say: say, loud: loud)) } }
            else { Image(uiImage: model.avatar(face, bare: true, size: 900)).resizable().scaledToFit() }
        }.accessibilityHidden(true)
            .task(id: "\(cast)\(say)\(loud)") {
                guard cast > 0, !still else { return }
                layers = await model.layers(cast, talks: !say.isEmpty, loud: loud); start = .now
            }
    }

    private func stage(_ p: Script.Pose) -> some View {
        Color.clear.aspectRatio(1, contentMode: .fit).overlay {
            GeometryReader { g in
                let u = g.size.width / 114
                ZStack {
                    layer("0", p.hair, p.bob, -0.8 * p.side, u)
                    layer("1", 0, 0, 0, u)
                    layer("2 \(p.mood) \(p.mouth) 0", p.turn, p.bob, 0, u)
                    layer("3 \(p.mood) \(p.mouth) \(p.lid)", p.turn, p.bob, 1.7 * p.side, u)
                    layer("4", p.turn, p.bob, 0.7 * p.side, u)
                }
            }
        }
    }
    @ViewBuilder private func layer(_ key: String, _ turn: Double, _ down: Double, _ slide: Double, _ u: CGFloat) -> some View {
        if let image = layers[key] { Image(uiImage: image).resizable().offset(x: slide * u, y: down * u).rotationEffect(.degrees(turn), anchor: Self.anchor) }
    }
}

/// The comic rays behind whoever talks. at: where they come from.
struct Rays: View {
    var tint: Color, at = UnitPoint(x: 0.5, y: 0.78)
    var body: some View {
        SwiftUI.Canvas { g, size in
            g.fill(Path(CGRect(origin: .zero, size: size)), with: .color(tint))
            let c = CGPoint(x: size.width * at.x, y: size.height * at.y), far = size.width + size.height
            for i in 0..<15 {
                let a = (Double(i) * 24 + 16) * .pi / 180, b = a + 12 * .pi / 180
                g.fill(Path { p in p.move(to: c); p.addLine(to: CGPoint(x: c.x + far * cos(a), y: c.y + far * sin(a))); p.addLine(to: CGPoint(x: c.x + far * cos(b), y: c.y + far * sin(b))); p.closeSubpath() }, with: .color(.white.opacity(0.2)))
            }
        }.accessibilityHidden(true)
    }
}

extension Color { static let inked = Color(red: 0x12 / 255, green: 0x0d / 255, blue: 0x18 / 255) }
