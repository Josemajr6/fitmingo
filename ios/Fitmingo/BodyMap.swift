import SwiftUI

/// The body from react-native-body-highlighter (MIT), front and back. Muscles get pinker with more sets.
struct BodyMap: View {
    let value: [String: Double]
    var sex = "m"
    /// A tiny version for buttons: no names, both views close together.
    var small: CGFloat? = nil

    private struct Side: Decodable { var outline: String, parts: [[String]] }
    private struct Art { var box: CGRect, outline: Path, parts: [(keys: [String], path: Path)] }
    private static let art: [String: [String: Art]] = {
        guard let url = Bundle.main.url(forResource: "body", withExtension: "json"), let data = try? Data(contentsOf: url), let all = try? JSONDecoder().decode([String: [String: Side]].self, from: data) else { return [:] }
        return all.mapValues { $0.mapValues { s in
            let outline = Path(svgPath(s.outline)), parts = s.parts.map { ($0[0].split(separator: " ").map(String.init), Path(svgPath($0[1]))) }
            return Art(box: parts.reduce(outline.boundingRect) { $0.union($1.1.boundingRect) }.insetBy(dx: -4, dy: -4), outline: outline, parts: parts)
        } }
    }()

    var body: some View {
        HStack(spacing: small == nil ? 8 : 2) { figure("front", T("front")); figure("back", T("back2")) }.accessibilityHidden(true)
    }

    private func figure(_ side: String, _ name: String) -> some View {
        VStack(spacing: 6) {
            SwiftUI.Canvas { g, size in
                guard let both = Self.art[sex], let a = both[side] else { return }
                // Both views share one scale and stand on the same line.
                let k = min(size.width / (both.values.map(\.box.width).max() ?? 1), size.height / (both.values.map(\.box.height).max() ?? 1)), top = max(value.values.max() ?? 1, 1)
                g.translateBy(x: (size.width - a.box.width * k) / 2 - a.box.minX * k, y: size.height - a.box.maxY * k); g.scaleBy(x: k, y: k)
                for p in a.parts {
                    g.fill(p.path, with: .color(small == nil ? Color(red: 0.23, green: 0.22, blue: 0.29) : Color(red: 0.42, green: 0.40, blue: 0.50)))
                    let v = p.keys.isEmpty ? 0 : max(p.keys.compactMap { value[$0] }.max() ?? 0, value["full_body"] ?? 0)
                    if v > 0 { g.fill(p.path, with: .color(Color.pink.opacity(0.3 + 0.7 * v / top))) }
                }
                g.stroke(a.outline, with: .color(Color.dim.opacity(0.7)), lineWidth: (small == nil ? 1.2 : 0.5) / k)
            }.frame(width: small.map { $0 * 0.5 }, height: small ?? 330)
            if small == nil { Text(name).font(.footnote).foregroundStyle(Color.dim) }
        }.frame(maxWidth: small == nil ? .infinity : nil)
    }
}
