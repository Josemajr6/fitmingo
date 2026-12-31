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
                if s.n == 1, model.overview?.status == "new", let line = model.overview?.coach, !line.isEmpty { Say(text: line).padding(.horizontal, 20) }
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

/// Your trainer on the whole screen: the first time, about what Hevy already says of you, and every Monday, about your week.
struct Moment: Decodable, Equatable {
    struct Row: Codable, Hashable { var name: String, value: String, diff: String }
    var id: String, kind: String, from: String, name: String, color: String, face: FaceParts?, text: String, title: String, sub: String, rows: [Row]
}
struct MomentScreen: View {
    @Environment(Model.self) private var model
    @State private var voice = Voice()
    var moment: Moment
    var body: some View {
        let m = moment, tint = Color(hex: m.color)
        VStack(spacing: 0) {
            VStack(spacing: 14) {
                Say(text: m.text, small: m.name, font: .title2, said: voice.said)
                Image(uiImage: model.avatar(m.face, bare: true, size: 1100)).resizable().scaledToFit().frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottom).accessibilityHidden(true)
            }.padding(.horizontal, 20).padding(.top, 12)
            VStack(alignment: .leading, spacing: 14) {
                VStack(alignment: .leading, spacing: 14) {
                    Text(m.title).font(.loud(46, .largeTitle)).modifier(Tight()).minimumScaleFactor(0.6).lineLimit(2).foregroundStyle(tint).accessibilityAddTraits(.isHeader)
                    Text(m.sub).foregroundStyle(Color.dim)
                }
                HStack(alignment: .top, spacing: 12) {
                    ForEach(m.rows, id: \.self) { r in
                        VStack(alignment: .leading, spacing: 1) { Text(r.value).font(.loud(38)).lineLimit(1).minimumScaleFactor(0.5); Text(r.name).font(.subheadline); if !r.diff.isEmpty { Text(r.diff).font(.footnote).foregroundStyle(Color.dim) } }.frame(maxWidth: .infinity, alignment: .leading).accessibilityElement(children: .combine)
                    }
                }.padding(.bottom, 4)
                ShareLink(item: Postcard(m), preview: SharePreview(m.text, image: Image(uiImage: model.avatar(m.face)))) { Label(T("mo_share"), systemImage: "square.and.arrow.up") }.buttonStyle(Big(fill: tint))
                Button(T(m.kind == "first" ? "mo_go" : "mo_quest")) { if m.kind != "first" { model.tab = .quest }; close() }.buttonStyle(Big(fill: .raised, ink: .paper))
                if m.kind != "first" { Button(T("mo_close"), action: close).font(.headline).frame(maxWidth: .infinity, minHeight: 44) }
            }.padding(20).frame(maxWidth: .infinity, alignment: .leading).fixedSize(horizontal: false, vertical: true).background { Color.night.ignoresSafeArea() }
        }.background { tint.ignoresSafeArea() }.accessibilityAddTraits(.isModal).task { await voice.say(m.from, m.text) }.onDisappear { voice.stop() }
    }
    private func close() { withAnimation(.snappy) { Phone.shared.dismiss(moment) } }
}
/// One thing somebody said, as a picture for a story. It is drawn when it is shared, by reel.js.
struct Postcard: Transferable, Sendable {
    var words: String, face: String?, demo: Bool, spanish: Bool
    @MainActor init(_ m: Moment) {
        struct All: Encodable { var name: String, color: String, text: String, sub: String, rows: [Moment.Row] }
        self.init(json(All(name: m.name, color: m.color, text: m.text, sub: m.sub, rows: m.rows)), m.face)
    }
    @MainActor init(_ m: Phone.Message) { self.init(Model.shared.script.string("message", [m.from, m.text]), Phone.shared.person(m.from)?.face) }
    @MainActor private init(_ words: String, _ face: FaceParts?) { self.words = words; self.face = face.map(json); demo = Model.shared.demo; spanish = Model.shared.spanish }
    func png() throws -> Data {
        let script = Script(spanish: spanish); guard let g = bitmap(1080, 1920) else { throw CocoaError(.fileWriteUnknown) }
        script.call("card", [Canvas(g), words, script.avatar(face, size: 1200, bare: true).map(Picture.init) ?? NSNull(), demo])
        guard let image = g.makeImage(), let data = UIImage(cgImage: image).pngData() else { throw CocoaError(.fileWriteUnknown) }; return data
    }
    static var transferRepresentation: some TransferRepresentation { DataRepresentation(exportedContentType: .png) { try $0.png() }.suggestedFileName("fitmingo.png") }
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
