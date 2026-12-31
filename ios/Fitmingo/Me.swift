import Charts
import SwiftUI

/// The profile behind the avatar, laid out like Hevy's: weeks, statistics, exercises, bodyweight, calendar and past workouts.
struct Card: Decodable, Identifiable, Hashable {
    struct Line: Decodable, Hashable { var title: String, name: String }
    var id: String, title: String, date: String, time: String, volume: String, sets: String, lines: [Line], more: Int
}

struct MePage: View {
    @Environment(Model.self) private var model
    var open: (Home.Page) -> Void
    @State private var data: Overall?
    @State private var cards: [Card] = []
    @State private var end = false
    @State private var kind = "dur"
    @State private var pick: Int?
    @State private var sheet: Part?
    enum Part: String, Identifiable { case edit, settings; var id: String { rawValue } }
    struct Overall: Decodable {
        struct Bar: Decodable { var label: String, v: Double, text: String }
        struct Series: Decodable, Identifiable { var key: String, name: String, bars: [Bar]; var id: String { key } }
        var workouts: String, time: String, streak: String, charts: [Series]
    }

    var body: some View {
        ScrollView {
            LazyVStack(alignment: .leading, spacing: 18) {
                HStack(spacing: 16) {
                    Button { sheet = .edit } label: { Face(face: model.profile.face, size: 84) }.accessibilityLabel(T("pf_edit"))
                    VStack(alignment: .leading, spacing: 10) {
                        HStack(spacing: 8) { Text(model.profile.name).font(.title2.weight(.bold)).lineLimit(1).minimumScaleFactor(0.6); if model.demo { DemoTag() } }
                        if let data { HStack(alignment: .top, spacing: 18) { number("pf_workouts", data.workouts); number("pf_time", data.time); number("streak", data.streak, T("pf_streak")) } }
                    }
                }
                if let c = data?.charts.first(where: { $0.key == kind }) { chart(c) }
                Text(T("pf_info")).font(.headline)
                LazyVGrid(columns: [GridItem(.flexible(), spacing: 10), GridItem(.flexible())], spacing: 10) {
                    tile("pf_stats", "chart.line.uptrend.xyaxis", .stats); tile("exercises", "dumbbell.fill", .used); tile("pf_body", "scalemass.fill", .body); tile("pf_cal", "calendar", .calendar)
                }
                Text(T("pf_workouts")).font(.headline)
                if cards.isEmpty { Text(T("pf_none")).foregroundStyle(Color.dim) }
                ForEach(cards) { c in Button { open(.workout(c.id)) } label: { CardView(card: c) }.buttonStyle(Press()).overlay(alignment: .topTrailing) { WorkoutMenu(id: c.id, title: c.title).padding(6) } }
                if !end, !cards.isEmpty { Button(T("pf_load"), action: more).buttonStyle(Big(fill: .raised, ink: .paper)) }
                Text(T(model.pays ? "pf_span" : "pf_span3")).font(.footnote).foregroundStyle(Color.dim)
            }.padding(16).padding(.bottom, 16)
        }
        .background(Color.night).navigationTitle(T("pf_open")).navigationBarTitleDisplayMode(.inline)
        .toolbar {
            ToolbarItem(placement: .topBarTrailing) { Button { sheet = .edit } label: { Image(systemName: "pencil") }.accessibilityLabel(T("pf_edit")) }
            ToolbarItem(placement: .topBarTrailing) { Button { sheet = .settings } label: { Image(systemName: "gearshape") }.accessibilityLabel(T("settings")) }
        }
        .sheet(item: $sheet) { CharacterForm(first: false, settings: $0 == .settings) }
        .onChange(of: Phone.shared.wanted) { _, who in if who != nil { sheet = nil } }
        .task(id: "\(model.stamp)\(model.workouts.count)\(model.profile.unit)\(model.spanish)") { data = model.script.decode("profile", [Date.now.timeIntervalSince1970 * 1000]); cards = []; end = false; more() }
    }
    private func more() { let next: [Card] = model.script.decode("list", [cards.count, 10]) ?? []; cards += next; end = next.count < 10 }
    private func number(_ key: String, _ value: String, _ said: String? = nil) -> some View {
        VStack(alignment: .leading, spacing: 2) { Text(T(key)).font(.caption).foregroundStyle(Color.dim); Text(value).font(.headline).monospacedDigit().lineLimit(1).minimumScaleFactor(0.7) }.accessibilityElement(children: .ignore).accessibilityLabel("\(said ?? T(key)): \(value)")
    }
    private func tile(_ key: String, _ symbol: String, _ page: Home.Page) -> some View {
        Button { open(page) } label: { HStack(spacing: 10) { Image(systemName: symbol).frame(width: 24); Text(T(key)).lineLimit(1).minimumScaleFactor(0.8); Spacer(minLength: 0) }.fontWeight(.semibold).padding(.horizontal, 14).frame(minHeight: 54).background(Color.raised, in: .rect(cornerRadius: 12)) }.buttonStyle(Press())
    }
    private func chart(_ c: Overall.Series) -> some View {
        let last = c.bars.count - 1, i = min(max(pick ?? last, 0), last), b = c.bars[i]
        return VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .firstTextBaseline, spacing: 8) { Text(b.text).font(.loud(30)).monospacedDigit(); Text(i == last ? T("pf_week") : T("pf_weekOf", ["d": b.label])).font(.subheadline).foregroundStyle(Color.dim) }
            Chart(c.bars.indices, id: \.self) { n in
                RectangleMark(xStart: .value("w", Double(n) - 0.38), xEnd: .value("w", Double(n) + 0.38), yStart: .value("v", 0), yEnd: .value("v", c.bars[n].v)).foregroundStyle(Color.pink.opacity(n == i ? 1 : 0.6))
            }
            .chartXScale(domain: -0.6...Double(c.bars.count) - 0.4).chartYScale(domain: 0...max(1, (c.bars.map(\.v).max() ?? 1) * 1.08)).chartXSelection(value: $pick)
            // Each label sits between two marks, so it lands under the middle of its bar.
            .chartXAxis { AxisMarks(values: [0.5, 1.5, 3.5, 4.5, 6.5, 7.5, 9.5, 10.5]) { v in AxisValueLabel(centered: true) { if let x = v.as(Double.self), v.index % 2 == 0, c.bars.indices.contains(Int(x + 0.5)) { Text(c.bars[Int(x + 0.5)].label).foregroundStyle(Color.dim).fixedSize() } } } }
            .chartYAxis { AxisMarks(position: .leading, values: .automatic(desiredCount: 4)) { v in AxisGridLine().foregroundStyle(Color.raised); AxisValueLabel { if let y = v.as(Double.self) { Text(y.formatted(.number.notation(.compactName).locale(Locale(identifier: model.spanish ? "es" : "en"))) + (c.key == "dur" ? " h" : "")).foregroundStyle(Color.dim) } } } }
            .frame(height: 170).accessibilityElement().accessibilityLabel(c.name + ". " + c.bars.map { "\($0.label): \($0.text)" }.joined(separator: ". "))
            HStack(spacing: 8) { ForEach(data?.charts ?? []) { s in Chip(name: s.name, on: s.key == kind) { kind = s.key } } }
        }.sensoryFeedback(.selection, trigger: i)
    }
}

struct Chip: View {
    var name: String, on: Bool, act: () -> Void
    var body: some View { Button(action: act) { Text(name).font(.subheadline.weight(.semibold)).lineLimit(1).minimumScaleFactor(0.8).padding(.horizontal, 14).frame(height: 44).background(on ? Color.paper : Color.raised, in: .capsule).foregroundStyle(on ? Color.night : Color.paper) }.buttonStyle(.plain).accessibilityAddTraits(on ? .isSelected : []) }
}

/// One past workout, as in Hevy's list.
struct CardView: View {
    var card: Card
    var body: some View {
        VStack(alignment: .leading, spacing: 12) {
            VStack(alignment: .leading, spacing: 2) { Text(card.title).font(.headline).padding(.trailing, 36); Text(card.date).font(.subheadline).foregroundStyle(Color.dim) }
            Numbers(card: card)
            ForEach(Array(card.lines.enumerated()), id: \.offset) { _, l in HStack(spacing: 12) { Figure(title: l.title, size: 44); Text(l.name).font(.subheadline).multilineTextAlignment(.leading) } }
            if card.more > 0 { Text(card.more == 1 ? T("pf_more1") : T("pf_more", ["n": card.more])).font(.subheadline).foregroundStyle(Color.dim) }
        }.card().accessibilityElement(children: .combine)
    }
}
struct Numbers: View {
    var card: Card
    var body: some View { HStack(spacing: 24) { ForEach([("pf_time", card.time), ("volume", card.volume), ("setsN", card.sets)], id: \.0) { k, v in VStack(alignment: .leading, spacing: 2) { Text(T(k)).font(.caption).foregroundStyle(Color.dim); Text(v).fontWeight(.semibold).monospacedDigit() } } } }
}

/// Names, sets and a bar for each muscle.
private struct Muscles: View {
    var list: [Share], whole: Double? = nil, text: (Share) -> String
    var body: some View {
        ForEach(list, id: \.self) { m in
            VStack(spacing: 6) { HStack { Text(m.title); Spacer(); Text(text(m)).fontWeight(.semibold).monospacedDigit() }; Meter(value: m.value / max(0.001, whole ?? list.first?.value ?? 1), color: .pink, height: 8) }.accessibilityElement(children: .combine)
        }
    }
}

struct WorkoutPage: View {
    @Environment(Model.self) private var model
    @Environment(\.dismiss) private var dismiss
    var id: String
    @State private var how: Titled?
    private struct Detail: Decodable {
        struct Part: Decodable, Hashable { var key: String, title: String, value: Double, share: Int }
        struct Set: Decodable, Hashable { var title: String, value: String }
        struct Exercise: Decodable, Hashable { var title: String, name: String, sets: [Set] }
        var title: String, date: String, split: [Part], ex: [Exercise]
    }
    var body: some View {
        let _ = model.stamp, d: Detail? = model.script.decode("workout", [id]), c: Card? = model.script.decode("workout", [id])
        ScrollView {
            if let d, let c {
                VStack(alignment: .leading, spacing: 22) {
                    VStack(alignment: .leading, spacing: 4) { Text(d.title).font(.loud(40, .largeTitle)); Text(d.date).foregroundStyle(Color.dim) }
                    Numbers(card: c)
                    if !d.split.isEmpty {
                        VStack(alignment: .leading, spacing: 14) { Text(T("pf_split")).font(.headline); Muscles(list: d.split.prefix(6).map { Share(key: $0.key, title: $0.title, value: $0.value) }, whole: d.split.reduce(0) { $0 + $1.value }) { m in "\(d.split.first { $0.key == m.key }?.share ?? 0)" + T("pct") } }.card()
                    }
                    ForEach(Array(d.ex.enumerated()), id: \.offset) { _, e in
                        VStack(alignment: .leading, spacing: 6) {
                            Button { how = Titled(id: e.title) } label: { HStack(spacing: 12) { Figure(title: e.title, size: 48); Text(e.name).font(.headline).foregroundStyle(Color.pink).multilineTextAlignment(.leading); Spacer(minLength: 0) }.contentShape(.rect) }.buttonStyle(.plain)
                            ForEach(Array(e.sets.enumerated()), id: \.offset) { n, s in HStack(spacing: 16) { Text(s.title).fontWeight(.bold).frame(width: 28); Text(s.value); Spacer() }.monospacedDigit().padding(.horizontal, 10).frame(minHeight: 40).background(n % 2 == 0 ? Color.card : .clear, in: .rect(cornerRadius: 8)).accessibilityElement(children: .combine) }
                        }
                    }
                }.padding(16)
            }
        }.background(Color.night).navigationTitle(T("pf_detail")).navigationBarTitleDisplayMode(.inline).toolbar { if let d { ToolbarItem(placement: .topBarTrailing) { WorkoutMenu(id: id, title: d.title) { dismiss() } } } }.sheet(item: $how) { ExercisePage(title: $0.id) }
    }
}

struct StatisticsPage: View {
    @Environment(Model.self) private var model
    @State private var days = 30
    @State private var how: Titled?
    private struct Data: Decodable {
        struct Fact: Decodable, Hashable { var title: String, value: String }
        struct Best: Decodable, Hashable { var title: String, name: String, value: String }
        var facts: [Fact], muscles: [Share], best: [Best]
    }
    var body: some View {
        let d: Data? = model.script.decode("stats", [Date.now.timeIntervalSince1970 * 1000, days])
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                HStack(spacing: 8) { ForEach([7, 30, 90], id: \.self) { n in Chip(name: T("pf_d\(n)"), on: n == days) { days = n } } }
                if let d, !d.muscles.isEmpty || d.facts.first?.value != "0" {
                    LazyVGrid(columns: [GridItem(.flexible(), spacing: 10), GridItem(.flexible())], spacing: 10) {
                        ForEach(d.facts, id: \.self) { f in VStack(alignment: .leading, spacing: 2) { Text(f.title).font(.subheadline).foregroundStyle(Color.dim); Text(f.value).font(.loud(28)).lineLimit(1).minimumScaleFactor(0.6) }.card().accessibilityElement(children: .combine) }
                    }
                    if !d.muscles.isEmpty {
                        VStack(alignment: .leading, spacing: 14) {
                            Text(T(model.pays ? "pf_perM" : "pf_shareM")).font(.headline); BodyMap(value: Dictionary(uniqueKeysWithValues: d.muscles.map { ($0.key, $0.value) }), sex: model.profile.sex ?? "m")
                            Muscles(list: d.muscles) { $0.text ?? "" }
                            Text(T("muscleHow")).font(.footnote).foregroundStyle(Color.dim)
                        }.card()
                    }
                    if !d.best.isEmpty {
                        VStack(alignment: .leading, spacing: 14) {
                            VStack(alignment: .leading, spacing: 2) { Text(T("pf_best")).font(.headline); Text(T("pf_bestT")).font(.footnote).foregroundStyle(Color.dim) }
                            ForEach(d.best, id: \.self) { b in Button { how = Titled(id: b.title) } label: { HStack(spacing: 12) { Figure(title: b.title, size: 44); Text(b.name).multilineTextAlignment(.leading); Spacer(minLength: 8); Text(b.value).fontWeight(.semibold).monospacedDigit() }.contentShape(.rect) }.buttonStyle(.plain) }
                        }.card()
                    }
                } else { Text(T("pf_empty")).foregroundStyle(Color.dim) }
            }.padding(16)
        }.background(Color.night).navigationTitle(T("pf_stats")).navigationBarTitleDisplayMode(.inline).sheet(item: $how) { ExercisePage(title: $0.id) }
    }
}

struct UsedPage: View {
    @Environment(Model.self) private var model
    @State private var query = ""
    @State private var how: Titled?
    private struct Item: Decodable, Hashable { var title: String, name: String, sub: String, times: String, last: String }
    @State private var all: [Item] = []
    var body: some View {
        let words = plain(query).split(separator: " "), list = all.filter { x in words.allSatisfy { plain(x.name + " " + x.title + " " + x.sub).contains($0) } }
        List {
            ForEach(list, id: \.self) { x in
                Button { how = Titled(id: x.title) } label: {
                    HStack(spacing: 14) { Figure(title: x.title, size: 54); VStack(alignment: .leading, spacing: 2) { Text(x.name).fontWeight(.semibold); Text(x.sub).font(.subheadline).foregroundStyle(Color.dim) }; Spacer(minLength: 8); VStack(alignment: .trailing, spacing: 2) { Text(x.times).fontWeight(.semibold); Text(x.last).font(.subheadline).foregroundStyle(Color.dim) }.monospacedDigit() }.contentShape(.rect).accessibilityElement(children: .combine)
                }.buttonStyle(.plain).listRowBackground(Color.night).listRowSeparatorTint(.raised)
            }
            if list.isEmpty { Text(T(all.isEmpty ? "pf_none" : "noneFound")).foregroundStyle(Color.dim).listRowBackground(Color.night).listRowSeparator(.hidden) }
        }
        .listStyle(.plain).scrollContentBackground(.hidden).background(Color.night).scrollDismissesKeyboard(.immediately)
        .searchable(text: $query, placement: .navigationBarDrawer(displayMode: .always), prompt: T("searchEx"))
        .navigationTitle(T("exercises")).navigationBarTitleDisplayMode(.inline).onAppear { all = model.script.decode("used") ?? [] }.sheet(item: $how) { ExercisePage(title: $0.id) }
    }
    private func plain(_ s: String) -> String { s.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: nil) }
}

struct CalendarPage: View {
    @Environment(Model.self) private var model
    var open: (Home.Page) -> Void
    @State private var several: [String]?
    private struct Month: Decodable, Identifiable {
        struct Day: Decodable, Identifiable { var n: Int, ids: [String], today: Bool, ahead: Bool; var id: String { "d\(n)" } }
        var key: String, name: String, sub: String, lead: Int, days: [Day]; var id: String { key }
    }
    var body: some View {
        let months: [Month] = model.script.decode("calendar", [Date.now.timeIntervalSince1970 * 1000]) ?? [], week = T("pf_wd").split(separator: "|").map(String.init), columns = Array(repeating: GridItem(.flexible(), spacing: 4), count: 7)
        ScrollView {
            LazyVStack(alignment: .leading, spacing: 28) {
                ForEach(months) { m in
                    VStack(spacing: 10) {
                        HStack(alignment: .firstTextBaseline) { Text(m.name).font(.title3.weight(.bold)); Spacer(); Text(m.sub).font(.subheadline).foregroundStyle(Color.dim) }
                        LazyVGrid(columns: columns, spacing: 4) {
                            // Each kind of cell has its own ids: a grid drops cells whose ids repeat.
                            ForEach(week.indices.map { "w\($0)" }, id: \.self) { Text(week[Int($0.dropFirst())!]).font(.caption).foregroundStyle(Color.dim).accessibilityHidden(true) }
                            ForEach((0..<m.lead).map { "gap\($0)" }, id: \.self) { _ in Color.clear.frame(height: 44) }
                            ForEach(m.days) { d in
                                let on = !d.ids.isEmpty
                                Button { if d.ids.count == 1 { open(.workout(d.ids[0])) } else { several = d.ids } } label: {
                                    Text("\(d.n)").fontWeight(on ? .bold : .regular).monospacedDigit().foregroundStyle(on ? Color.night : d.ahead ? Color.dim.opacity(0.5) : Color.paper).frame(width: 40, height: 40).background(on ? Color.pink : .clear, in: .circle).overlay { if d.today { Circle().strokeBorder(Color.paper, lineWidth: 2) } }.frame(maxWidth: .infinity, minHeight: 44)
                                }.buttonStyle(.plain).allowsHitTesting(on).accessibilityRemoveTraits(on ? [] : .isButton).accessibilityLabel("\(d.n) \(m.name)" + (on ? ", \(T("session"))" : ""))
                            }
                        }
                    }
                }
            }.padding(16)
        }
        .background(Color.night).navigationTitle(T("pf_cal")).navigationBarTitleDisplayMode(.inline)
        .confirmationDialog(T("pf_workouts"), isPresented: Binding(get: { several != nil }, set: { if !$0 { several = nil } }), titleVisibility: .visible) {
            ForEach(several ?? [], id: \.self) { id in if let c: Card = model.script.decode("workout", [id]) { Button("\(c.title), \(c.time)") { open(.workout(id)) } } }
        }
    }
}

struct WeightPage: View {
    @Environment(Model.self) private var model
    @State private var text = ""
    @State private var bad = false
    @FocusState private var typing: Bool
    private struct Entry: Decodable, Hashable { var t: Double, label: String, v: Double, text: String }
    var body: some View {
        let list: [Entry] = model.script.decode("weights", [json(model.profile)]) ?? [], lb = model.profile.unit == "lb", low = list.map(\.v).min() ?? 0, top = list.map(\.v).max() ?? 1, room = max(1, (top - low) * 0.25)
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                VStack(alignment: .leading, spacing: 2) { Text(T("weight")).foregroundStyle(Color.dim); Text(shown(lb) + " " + model.profile.unit).font(.loud(64, .largeTitle)) }
                if list.count > 1 {
                    Chart(list, id: \.self) { p in
                        LineMark(x: .value("t", Date(timeIntervalSince1970: p.t)), y: .value("v", p.v)).foregroundStyle(Color.mint).lineStyle(StrokeStyle(lineWidth: 3, lineCap: .round, lineJoin: .round))
                        if list.count < 20 { PointMark(x: .value("t", Date(timeIntervalSince1970: p.t)), y: .value("v", p.v)).foregroundStyle(Color.mint) }
                    }
                    .chartYScale(domain: (low - room)...(top + room))
                    .chartYAxis { AxisMarks(position: .leading, values: .automatic(desiredCount: 4)) { AxisGridLine().foregroundStyle(Color.raised); AxisValueLabel().foregroundStyle(Color.dim) } }
                    .dated(list.map { Date(timeIntervalSince1970: $0.t) }).frame(height: 190).accessibilityElement().accessibilityLabel(list.map { "\($0.label): \($0.text)" }.joined(separator: ". "))
                }
                VStack(alignment: .leading, spacing: 14) {
                    HStack { Text(T("pf_today")); Spacer(); TextField(shown(lb), text: $text).keyboardType(.decimalPad).multilineTextAlignment(.trailing).focused($typing).padding(.horizontal, 12).frame(width: 110, height: 48).background(Color.raised, in: .rect(cornerRadius: 10)).accessibilityLabel(T("pf_today")); Text(model.profile.unit).foregroundStyle(Color.dim) }
                    if bad { Notice(text: T("badWeight", ["a": lb ? 77 : 35, "b": lb ? 551 : 250])) }
                    Button(T("pf_weigh")) { add(lb) }.buttonStyle(Big(fill: .mint)).disabled(text.isEmpty)
                }.card()
                if !list.isEmpty { VStack(spacing: 14) { ForEach(list.reversed().prefix(30), id: \.self) { e in HStack { Text(e.label).foregroundStyle(Color.dim); Spacer(); Text(e.text).fontWeight(.semibold).monospacedDigit() }.accessibilityElement(children: .combine) } }.card() }
                Text(T("pf_bodyT")).font(.footnote).foregroundStyle(Color.dim)
            }.padding(16)
        }.scrollDismissesKeyboard(.interactively).background(Color.night).navigationTitle(T("pf_body")).navigationBarTitleDisplayMode(.inline)
    }
    private func shown(_ lb: Bool) -> String { (lb ? model.profile.bw * 2.2046226218 : model.profile.bw).formatted(.number.precision(.fractionLength(0...1)).grouping(.never).locale(Locale(identifier: model.spanish ? "es" : "en"))) }
    private func add(_ lb: Bool) {
        let kg = (Double(text.replacingOccurrences(of: ",", with: ".")) ?? 0) / (lb ? 2.2046226218 : 1); bad = !(35...250).contains(kg); guard !bad else { return }
        model.weigh(kg); text = ""; typing = false
    }
}

extension View {
    /// The dates of a line chart, each one centred under a point it really has.
    @MainActor func dated(_ all: [Date]) -> some View {
        let days = all.sorted(), l = Locale(identifier: Model.shared.spanish ? "es_ES" : "en_GB")
        let some = days.count < 5 ? days : [1, 3, 5, 7].map { days[$0 * days.count / 8] }, room = (days.last ?? .now).timeIntervalSince(days.first ?? .now) * 0.16
        let ticks = some.reduce(into: [Date]()) { kept, d in if kept.last.map({ d.timeIntervalSince($0) > room }) ?? true { kept.append(d) } }
        return chartXAxis(.hidden).chartOverlay { chart in
            GeometryReader { g in
                if let plot = chart.plotFrame {
                    let r = g[plot]
                    ForEach(ticks, id: \.self) { d in
                        if let x = chart.position(forX: d) { Text(d.formatted(Date.FormatStyle().day().month(.abbreviated).locale(l))).font(.caption2).foregroundStyle(Color.dim).fixedSize().position(x: min(max(r.minX + x, r.minX + 16), r.maxX - 18), y: r.maxY + 13) }
                    }
                }
            }.allowsHitTesting(false)
        }.padding(.bottom, 22)
    }
}
