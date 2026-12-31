import SwiftUI

/// The tour: one screen per section, the first time. Settings opens it again.
struct Tour: View {
    @Environment(Model.self) private var model
    @State private var step = 0
    @AccessibilityFocusState private var heading: Bool
    private let all: [(n: Int, who: String, icon: String, tab: String)] = [(1, "", "chart.bar.fill", "navFit"), (2, "charly", "dumbbell.fill", "navTrain"), (3, "travis", "flag.checkered", "navQuest"), (4, "gran", "fork.knife", "navFood"), (5, "goran", "video.fill", "navReel")]
    private var stops: [(n: Int, who: String, icon: String, tab: String)] { all.filter { $0.n != 4 || model.profile.meals } }
    var body: some View {
        let s = stops[step], p = Phone.shared.person(s.who), tint = p?.tint ?? .stat("strength"), last = step == stops.count - 1
        VStack(spacing: 0) {
            VStack(spacing: 14) {
                if s.n == 1, let line = model.overview?.coach, !line.isEmpty { Say(text: line).padding(.horizontal, 20) }
                Image(uiImage: model.avatar(p?.face ?? model.profile.face, bare: true, size: 1100)).resizable().scaledToFit().frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottom).accessibilityHidden(true)
            }.padding(.top, 56)
                .overlay(alignment: .top) {
                    HStack { Label(T(s.tab), systemImage: s.icon).font(.headline); Spacer(); if !last { Button(T("ttSkip"), action: close).font(.headline).frame(minWidth: 44, minHeight: 44) } }.frame(minHeight: 44).padding(.horizontal, 20)
                }.foregroundStyle(Color.night)
            VStack(alignment: .leading, spacing: 14) {
                Text(T("tt\(s.n)")).font(.loud(54, .largeTitle)).modifier(Tight()).minimumScaleFactor(0.6).foregroundStyle(tint).fixedSize(horizontal: false, vertical: true).accessibilityAddTraits(.isHeader).accessibilityFocused($heading)
                if s.n == 1 { VStack(spacing: 14) { ForEach(model.overview?.stats ?? []) { Level(stat: $0) } }.padding(.top, 6) }
                Text(T(s.n == 4 && !(Brain.local && !Diary.shared.minor) ? "tt4W" : "tt\(s.n)T")).font(.title3).fixedSize(horizontal: false, vertical: true)
                Spacer(minLength: 0)
                HStack(spacing: 4) { ForEach(stops.indices, id: \.self) { i in Capsule().fill(i <= step ? Color.paper : Color(hex: 0x3a3a3d)).frame(height: 5) } }.accessibilityElement().accessibilityLabel(T("ttOf", ["n": step + 1, "m": stops.count]))
                Button(T(last ? "ttGo" : "ttNext")) { if last { close() } else { move(1) } }.buttonStyle(Big(fill: tint))
            }.padding(20).frame(maxWidth: .infinity, minHeight: 330, alignment: .leading).fixedSize(horizontal: false, vertical: true).background { Color.night.ignoresSafeArea() }
        }.background { tint.ignoresSafeArea() }.contentShape(.rect)
            .gesture(DragGesture(minimumDistance: 30).onEnded { g in if abs(g.translation.width) > 60, abs(g.translation.width) > abs(g.translation.height) { move(g.translation.width < 0 ? 1 : -1) } })
            .accessibilityAddTraits(.isModal)
    }
    private func move(_ by: Int) { guard stops.indices.contains(step + by) else { return }; step += by; heading = true }
    private func close() { UserDefaults.standard.set(true, forKey: "toured"); withAnimation(.snappy) { model.touring = false } }
}

/// One score as five blocks that fill up one after another.
private struct Level: View {
    var stat: Overview.Stat
    @State private var shown = 0
    @Environment(\.accessibilityReduceMotion) private var still
    var body: some View {
        HStack(spacing: 10) {
            Text(stat.name).lineLimit(1).minimumScaleFactor(0.7).frame(width: 96, alignment: .leading)
            HStack(spacing: 4) { ForEach(1...5, id: \.self) { i in RoundedRectangle(cornerRadius: 4).fill(i <= shown ? Color.stat(stat.key) : Color(hex: 0x3a3a3d)).frame(height: 14) } }
            Text("\(stat.level)/5").fontWeight(.semibold).monospacedDigit().foregroundStyle(Color.stat(stat.key)).frame(width: 36, alignment: .trailing)
        }.font(.body).accessibilityElement(children: .ignore).accessibilityLabel("\(stat.name), \(stat.levelText)")
            .task { if still { shown = stat.level } else { while shown < stat.level, (try? await Task.sleep(for: .seconds(0.12))) != nil { withAnimation(.snappy(duration: 0.2)) { shown += 1 } } } }
    }
}
