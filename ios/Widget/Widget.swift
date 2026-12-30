import SwiftUI
import WidgetKit

struct Entry: TimelineEntry { var date = Date.now, data: Snapshot? }

struct Provider: TimelineProvider {
    static let sample = Snapshot(stats: [.init(key: "strength", name: "Strength", score: 65, level: 4, ring: 0.23), .init(key: "cardio", name: "Cardio", score: 32, level: 2, ring: 0.61), .init(key: "discipline", name: "Discipline", score: 88, level: 5, ring: 0.4)], mission: "8 × ", now: 3, goal: 8, done: false, caption: "Fitmingo")
    func placeholder(in context: Context) -> Entry { Entry(data: Self.sample) }
    func getSnapshot(in context: Context, completion: @escaping (Entry) -> Void) { completion(Entry(data: Snapshot.read() ?? (context.isPreview ? Self.sample : nil))) }
    func getTimeline(in context: Context, completion: @escaping (Timeline<Entry>) -> Void) { completion(Timeline(entries: [Entry(data: Snapshot.read())], policy: .never)) }
}

struct StatsView: View {
    @Environment(\.widgetFamily) private var family
    var entry: Entry
    var body: some View {
        if let d = entry.data {
            VStack(alignment: .leading, spacing: 8) {
                HStack(spacing: family == .systemSmall ? 6 : 8) {
                    ForEach(d.stats, id: \.self) { s in
                        VStack(alignment: .leading, spacing: -4) {
                            Text("\(s.score)").font(.loud(family == .systemSmall ? 28 : 46)).minimumScaleFactor(0.6).lineLimit(1)
                            if family == .systemSmall { Image(systemName: statSymbol(s.key)).font(.caption2).padding(.top, 5) } else { Text(s.name).font(.caption.weight(.semibold)).lineLimit(1).minimumScaleFactor(0.7) }
                        }.frame(maxWidth: .infinity, alignment: .leading).padding(8).background(Color.stat(s.key), in: .rect(cornerRadius: 10)).foregroundStyle(Color.night)
                    }
                }
                Spacer(minLength: 0)
                Text(d.mission).font(.subheadline.weight(.semibold)).lineLimit(2).minimumScaleFactor(0.8).foregroundStyle(Color.paper)
                HStack(spacing: 8) {
                    GeometryReader { g in ZStack(alignment: .leading) { Capsule().fill(Color.raised); Capsule().fill(d.done ? Color.mint : Color.sun).frame(width: g.size.width * min(1, Double(d.now) / Double(max(1, d.goal)))) } }.frame(height: 6)
                    Text("\(d.now)/\(d.goal)").font(.caption.weight(.semibold)).monospacedDigit().foregroundStyle(Color.paper)
                }
            }
        } else { Text(Locale.current.language.languageCode?.identifier == "es" ? "Abre la app para ver tus niveles" : "Open the app to see your levels").font(.headline).foregroundStyle(Color.paper) }
    }
}

@main struct FitmingoWidget: Widget {
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: "stats", provider: Provider()) { StatsView(entry: $0).containerBackground(Color.night, for: .widget) }
            .configurationDisplayName("Fitmingo").description(Locale.current.language.languageCode?.identifier == "es" ? "Tus tres niveles y la misión de la semana." : "Your three levels and this week’s mission.").supportedFamilies([.systemSmall, .systemMedium])
    }
}
