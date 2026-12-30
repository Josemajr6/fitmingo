import SwiftUI

/// What the widget needs. The app writes it, the widget only reads it.
struct Snapshot: Codable {
    struct Stat: Codable, Hashable { var key: String, name: String, score: Int, level: Int, ring: Double }
    var stats: [Stat], mission: String, now: Int, goal: Int, done: Bool, caption: String

    static let group = "group.com.giralabs.fitmingo"
    static func read() -> Snapshot? { UserDefaults(suiteName: group)?.data(forKey: "snapshot").flatMap { try? JSONDecoder().decode(Snapshot.self, from: $0) } }
    func write() { UserDefaults(suiteName: Self.group)?.set(try? JSONEncoder().encode(self), forKey: "snapshot") }
    static func clear() { UserDefaults(suiteName: group)?.removeObject(forKey: "snapshot") }
}

extension Color {
    init(hex: UInt32) { self.init(.sRGB, red: Double(hex >> 16) / 255, green: Double(hex >> 8 & 255) / 255, blue: Double(hex & 255) / 255) }
    init(hex: String) { self.init(hex: UInt32(hex.dropFirst(), radix: 16) ?? 0xffb46b) }
    static let night = Color(hex: 0x0b0a10), card = Color(hex: 0x17151e), raised = Color(hex: 0x24212d), paper = Color(hex: 0xf6f1f4), dim = Color(hex: 0xa9a2b1)
    static let pink = Color(hex: 0xff9dc0), mint = Color(hex: 0x8eeec3), lilac = Color(hex: 0xb99cff), sun = Color(hex: 0xffb46b)
    static func stat(_ key: String) -> Color { key == "strength" ? .pink : key == "cardio" ? .mint : .lilac }
}

extension Font {
    /// The same lettering as the videos.
    static func loud(_ size: CGFloat, _ style: Font.TextStyle = .title) -> Font { .custom("AvenirNextCondensed-Heavy", size: size, relativeTo: style) }
}

func statSymbol(_ key: String) -> String { key == "strength" ? "heart.fill" : key == "cardio" ? "bolt.fill" : "eye.fill" }

struct Ring: View {
    var value: Double, key: String, size: CGFloat = 68, tint: Color? = nil
    var body: some View {
        let w = size * 0.12, c = tint ?? .stat(key)
        ZStack {
            Circle().inset(by: w / 2).stroke(Color.raised, lineWidth: w)
            Circle().inset(by: w / 2).trim(from: 0, to: max(0.001, value)).stroke(c, lineWidth: w).rotationEffect(.degrees(-90))
            Rectangle().fill(.white).frame(width: size * 0.04, height: w + 2).offset(y: -(size - w) / 2).rotationEffect(.degrees(value * 360))
            Image(systemName: statSymbol(key)).font(.system(size: size * 0.3)).foregroundStyle(Color.stat(key))
        }
        .frame(width: size, height: size).accessibilityHidden(true)
    }
}
