import Charts
import SwiftUI

struct Home: View {
    @Environment(Model.self) private var model
    @State private var path = NavigationPath()
    @State private var picked = "strength"
    private var phone = Phone.shared
    @Namespace private var space
    enum Page: Hashable { case stat(String), split, me, stats, used, body, calendar, workout(String) }

    var body: some View {
        NavigationStack(path: $path) {
            if let o = model.overview {
                ScrollView {
                    VStack(alignment: .leading, spacing: 10) {
                        top(o)
                        VStack(alignment: .leading, spacing: 10) {
                            if !model.notice.isEmpty { Notice(text: model.notice) }
                            title("fitness")
                            ForEach(o.stats) { s in row(.stat(s.key), s.key) { StatCard(stat: s) } }
                            title(model.profile.meals ? "nutrition" : "bodyOnly")
                            row(.split, "body") { note(o.build.title, o.build.rows) }
                            if model.profile.meals { Button { picked = "food"; model.tab = .food } label: { note(T("cal"), [T(Diary.shared.balance)]).modifier(Chosen(on: picked == "food")) } }
                            title("yourWeek")
                            HStack(alignment: .top, spacing: 10) { skip(o); streak(o) }.fixedSize(horizontal: false, vertical: true)
                        }.buttonStyle(Press()).padding(.horizontal, 14)
                    }.padding(.bottom, 24)
                }
                .background(Color.page).scrollIndicators(.hidden).modifier(CleanTop())
                .refreshable { await model.sync() }
                .toolbar(.hidden, for: .navigationBar)
                .navigationDestination(for: QuestScreen.Page.self) { page in
                    if case .thread(let who) = page { Thread(who: who) { path = NavigationPath(); model.tab = .quest } } else { Inbox() }
                }
                .navigationDestination(for: Page.self) { page in
                    switch page {
                    case .stat(let key): if let s = o.stats.first(where: { $0.key == key }) { StatPage(stat: s).modifier(Opened(id: page, space: space)) }
                    case .split: SplitPage(o: o).modifier(Opened(id: page, space: space))
                    case .me: MePage { path.append($0) }
                    case .stats: StatisticsPage()
                    case .used: UsedPage()
                    case .body: WeightPage()
                    case .calendar: CalendarPage { path.append($0) }
                    case .workout(let id): WorkoutPage(id: id)
                    }
                }
            }
        }
        .onChange(of: model.before == nil) { _, done in if !done { path = NavigationPath() } }
    }

    /// Name, how the character feels, and the face that opens the profile.
    private func top(_ o: Overview) -> some View {
        let mood = phone.moods.first, face = mood.flatMap { $0.mood >= 0 ? model.profile.face.merging(["mood": $0.mood]) { $1 } : nil } ?? model.profile.face
        let good = mood.map { ["md_pump", "md_fed"].contains($0.key) } ?? ["fit", "fire", "new"].contains(o.status)
        return HStack(spacing: 14) {
            Button { path.append(Page.me) } label: {
                VStack(alignment: .leading, spacing: 1) {
                    HStack(spacing: 8) { Text(model.profile.name).fontWeight(.semibold).lineLimit(1).minimumScaleFactor(0.6); if model.demo { DemoTag() } }
                    Text(mood?.text ?? o.statusText).foregroundStyle(good ? Color(hex: 0x57b85a) : Color(hex: 0xf08a4b))
                }.font(.title3).frame(maxWidth: .infinity, alignment: .leading).contentShape(.rect)
            }.accessibilityElement(children: .combine).accessibilityHint(T("pf_open"))
            ChatButton { path.append(QuestScreen.Page.inbox) }
            Button { path.append(Page.me) } label: { Face(face: face, size: 52).contentShape(.rect) }.accessibilityHidden(true)
        }.buttonStyle(.plain).padding(.horizontal, 18).padding(.vertical, 14).background(alignment: .bottom) { Color.black.frame(height: 1200) }
    }
    private func title(_ key: String) -> some View { Text(T(key)).font(.title3).foregroundStyle(Color(hex: 0xb4b2b6)).padding(.leading, 6).padding(.top, 6).accessibilityAddTraits(.isHeader) }
    private func row(_ page: Page, _ key: String, @ViewBuilder _ label: () -> some View) -> some View {
        NavigationLink(value: page) { label().modifier(Chosen(on: picked == key)) }.simultaneousGesture(TapGesture().onEnded { picked = key }).modifier(Opens(id: page, space: space))
    }
    private func note(_ title: String, _ rows: [String]) -> some View {
        VStack(alignment: .leading, spacing: 3) { Text(title).fontWeight(.semibold); ForEach(rows, id: \.self) { Text($0).foregroundStyle(Color(hex: 0xd4d2d6)) } }.font(.title3).multilineTextAlignment(.leading).tile()
    }
    private func skip(_ o: Overview) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(T("skip")).font(.headline)
            HStack(spacing: 5) { ForEach(1...5, id: \.self) { i in Image(systemName: "dumbbell.fill").font(.caption).foregroundStyle(i <= o.skip ? Color.sun : Color(hex: 0x3a3a3d)) } }.accessibilityLabel("\(o.skip) / 5")
            Text(o.skipText).font(.subheadline).foregroundStyle(Color.dim); Spacer(minLength: 0)
        }.tile()
    }
    private func streak(_ o: Overview) -> some View {
        VStack(alignment: .leading, spacing: 8) {
            Text(T("streak")).font(.headline); Text(o.streak).font(.subheadline)
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 3), count: 7), spacing: 3) { ForEach(o.days.indices, id: \.self) { i in RoundedRectangle(cornerRadius: 2).fill(o.days[i] ? Color.lilac : Color.raised).aspectRatio(1, contentMode: .fit) } }.accessibilityHidden(true)
        }.tile()
    }
}

struct StatCard: View {
    @Environment(Model.self) private var model
    var stat: Overview.Stat
    var body: some View {
        if stat.key == "discipline" { card(nil) } else { TimelineView(.everyMinute) { c in card(model.window(stat.key, c.date)) } }
    }
    private func card(_ w: Overview.Window?) -> some View {
        let c = Color.stat(stat.key), done = w?.state == "done"
        return VStack(spacing: 10) {
            HStack {
                VStack(alignment: .leading, spacing: 3) { Text(T("s_" + stat.key)).foregroundStyle(c); Text(stat.levelText).foregroundStyle(Color(hex: 0xd4d2d6)) }.font(.title3)
                Spacer(); Ring(value: stat.ring, key: stat.key, size: 92, tint: done ? .cream : nil)
            }.padding(.horizontal, 6).padding(.vertical, 4)
            if let w {
                if w.state == "open" {
                    VStack(alignment: .leading, spacing: 10) {
                        HStack { Text(T("window")); Spacer(); Image(systemName: "hourglass") }.font(.title3)
                        Meter(value: w.left, color: c, height: 10); Text(w.short).font(.subheadline)
                    }.foregroundStyle(c).padding(14).background(c.opacity(0.19), in: .rect(cornerRadius: 10))
                } else {
                    let tint = done ? Color.cream : Color(hex: 0xb4b2b6)
                    HStack { Text(w.text).multilineTextAlignment(.leading); Spacer(); Image(systemName: done ? "clock" : "bed.double.fill") }.font(.title3).foregroundStyle(tint).padding(14).background(tint.opacity(done ? 0.2 : 0.13), in: .rect(cornerRadius: 10))
                }
            }
        }.tile().accessibilityElement(children: .combine)
    }
}
/// The thin white frame around the row picked last.
struct Chosen: ViewModifier {
    var on: Bool
    func body(content: Content) -> some View { content.overlay { RoundedRectangle(cornerRadius: 12).strokeBorder(Color.paper.opacity(on ? 0.9 : 0), lineWidth: 1.5) } }
}
extension Color { static let page = Color(hex: 0x1a1a1c), cream = Color(hex: 0xf3e9d6) }
extension View { func tile() -> some View { frame(maxWidth: .infinity, alignment: .leading).padding(12).background(Color(hex: 0x060607), in: .rect(cornerRadius: 12)) } }

struct MissionRow: View {
    var m: Overview.Mission
    var body: some View {
        VStack(spacing: 9) {
            HStack(alignment: .firstTextBaseline) {
                Text(m.title).font(.headline).multilineTextAlignment(.leading); Spacer()
                if m.done { Image(systemName: "checkmark").fontWeight(.bold).foregroundStyle(Color.mint) } else { Text("\(m.now) / \(m.goal)").font(.headline).monospacedDigit() }
            }
            Meter(value: Double(m.now) / Double(max(1, m.goal)), color: m.done ? .mint : .sun)
        }
    }
}

/// Upper body up, legs down, on one shared scale.
struct MiniSplit: View {
    var weeks: [Overview.Week]
    var body: some View {
        GeometryReader { g in
            let top = Double(max(1, weeks.map(\.upper).max() ?? 1)), low = Double(max(1, weeks.map(\.legs).max() ?? 1)), k = (g.size.height - 2) / (top + low)
            HStack(alignment: .top, spacing: 4) {
                ForEach(weeks.indices, id: \.self) { i in
                    VStack(spacing: 2) {
                        Color.clear.frame(height: (top - Double(weeks[i].upper)) * k); Rectangle().fill(Color.pink).frame(height: Double(weeks[i].upper) * k)
                        Rectangle().fill(Color.mint).frame(height: Double(weeks[i].legs) * k)
                    }
                }
            }
        }.accessibilityHidden(true)
    }
}

struct SplitPage: View {
    var o: Overview
    @State private var pick: Int?
    var body: some View {
        let i = min(max(pick ?? o.weeks.count - 1, 0), o.weeks.count - 1), w = o.weeks[i]
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                Text(o.build.title).font(.loud(56, .largeTitle)); Text(o.build.text).font(.title3); Text(o.build.split).foregroundStyle(Color.dim)
                VStack(alignment: .leading, spacing: 12) {
                    Text(T("weekOf", ["d": w.label])).foregroundStyle(Color.dim)
                    HStack(spacing: 18) { Text("\(T("upper")) \(w.upper)").foregroundStyle(Color.pink); Text("\(T("legs")) \(w.legs)").foregroundStyle(Color.mint) }.font(.loud(28)).monospacedDigit()
                    Chart(o.weeks.indices, id: \.self) { n in
                        RectangleMark(xStart: .value("w", Double(n) - 0.4), xEnd: .value("w", Double(n) + 0.4), yStart: .value("s", 0), yEnd: .value("s", o.weeks[n].upper)).foregroundStyle(Color.pink.opacity(n == i ? 1 : 0.65))
                        RectangleMark(xStart: .value("w", Double(n) - 0.4), xEnd: .value("w", Double(n) + 0.4), yStart: .value("s", 0), yEnd: .value("s", -o.weeks[n].legs)).foregroundStyle(Color.mint.opacity(n == i ? 1 : 0.65))
                        RuleMark(y: .value("0", 0)).foregroundStyle(Color.paper)
                    }
                    .chartXScale(domain: -0.6...Double(o.weeks.count) - 0.4).chartXAxis(.hidden)
                    .chartYAxis { AxisMarks { v in AxisGridLine().foregroundStyle(Color.raised); AxisValueLabel { if let n = v.as(Int.self) { Text("\(abs(n))") } } } }
                    .chartXSelection(value: $pick).frame(height: 260)
                    .accessibilityLabel(o.weeks.map { "\($0.label): \($0.upper), \($0.legs)" }.joined(separator: ". "))
                    HStack { Text(o.weeks.first?.label ?? ""); Spacer(); Text(T("now")) }.font(.caption).foregroundStyle(Color.dim)
                }.card()
                Text(T("splitHow")).font(.subheadline).foregroundStyle(Color.dim)
            }.padding(16)
        }.background(Color.night).navigationTitle(T("splitT")).navigationBarTitleDisplayMode(.inline).sensoryFeedback(.selection, trigger: i)
    }
}

struct StatPage: View {
    @Environment(Model.self) private var model
    var stat: Overview.Stat
    @State private var pick: Int?
    var body: some View {
        let c = Color.stat(stat.key), i = min(max(pick ?? stat.trend.count - 1, 0), stat.trend.count - 1)
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                VStack(alignment: .leading, spacing: -14) {
                    Text(stat.name).font(.loud(34)); Text("\(Int(stat.score.rounded()))").font(.loud(190, .largeTitle)).minimumScaleFactor(0.5)
                    Text(stat.levelText + (stat.key == "discipline" ? "" : model.window(stat.key).map { " · \(T("window")): \($0.short.prefix(1).lowercased() + $0.short.dropFirst())" } ?? "")).font(.headline)
                }.foregroundStyle(Color.night).frame(maxWidth: .infinity, alignment: .leading).padding(.horizontal, 20).padding(.bottom, 20).padding(.top, 8).background(c.ignoresSafeArea(edges: .top)).background(alignment: .bottom) { c.frame(height: 900) }
                VStack(alignment: .leading, spacing: 16) {
                    VStack(alignment: .leading, spacing: 8) {
                        Text(stat.nextTitle).font(.headline).foregroundStyle(c); Text(stat.next.text)
                        ForEach(stat.next.plan, id: \.self) { l in HStack(alignment: .firstTextBaseline) { Text(l.title); Spacer(); Text(l.value).fontWeight(.semibold).monospacedDigit() }.padding(.top, 4) }
                    }.card()
                    VStack(alignment: .leading, spacing: 10) {
                        HStack { Text(T("trend")).font(.headline); Spacer(); Text(stat.trend[i].label).foregroundStyle(Color.dim); Text("\(Int(stat.trend[i].value.rounded()))").font(.loud(24)).foregroundStyle(c).monospacedDigit() }
                        Chart {
                            ForEach(stat.trend.indices, id: \.self) { n in LineMark(x: .value("w", n), y: .value("p", stat.trend[n].value)).foregroundStyle(c).lineStyle(StrokeStyle(lineWidth: 3, lineCap: .round, lineJoin: .round)) }
                            PointMark(x: .value("w", i), y: .value("p", stat.trend[i].value)).foregroundStyle(Color.paper).symbolSize(70)
                        }
                        .chartYScale(domain: 0...100).chartXAxis(.hidden).chartXSelection(value: $pick)
                        .chartYAxis { AxisMarks(values: [0, 20, 40, 60, 80, 100]) { AxisGridLine().foregroundStyle(Color.raised); AxisValueLabel() } }.frame(height: 170)
                        .accessibilityLabel(stat.trend.map { "\($0.label): \(Int($0.value.rounded()))" }.joined(separator: ". "))
                        HStack { Text(stat.trend.first?.label ?? ""); Spacer(); Text(T("now")) }.font(.caption).foregroundStyle(Color.dim)
                    }.card()
                    if !stat.facts.isEmpty {
                        VStack(alignment: .leading, spacing: 14) {
                            Text(T("lifts")).font(.headline)
                            ForEach(stat.facts, id: \.self) { f in
                                HStack(alignment: .firstTextBaseline) {
                                    VStack(alignment: .leading, spacing: 2) { Text(f.title).fontWeight(.semibold); if let s = f.sub, !s.isEmpty { Text(s).font(.subheadline).foregroundStyle(Color.dim) } }
                                    Spacer(); Text(f.value).font(.loud(24)).foregroundStyle(c)
                                }.opacity(f.off == true ? 0.55 : 1)
                            }
                        }.card()
                    }
                    VStack(alignment: .leading, spacing: 8) { Text(T("how")).font(.headline).foregroundStyle(Color.paper); Text(LocalizedStringKey(stat.how)); Text(T("how_w")) }.font(.subheadline).foregroundStyle(Color.dim)
                }.padding(.horizontal, 16)
            }.padding(.bottom, 24)
        }
        .background(Color.night).navigationBarTitleDisplayMode(.inline).toolbarBackground(c, for: .navigationBar).toolbarColorScheme(.light, for: .navigationBar).sensoryFeedback(.selection, trigger: i)
    }
}

/// Keeps the flat colour clean under the clock until the page is scrolled.
struct CleanTop: ViewModifier {
    @State private var top = true
    func body(content: Content) -> some View {
        if #available(iOS 26, *) {
            content.scrollEdgeEffectHidden(top, for: .top).onScrollGeometryChange(for: Bool.self) { $0.contentOffset.y + $0.contentInsets.top < 150 } action: { _, now in top = now }
        } else { content }
    }
}
