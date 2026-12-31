import SwiftUI

/// Trainers and their missions. quests.js owns the rules; here we keep its small state and pass it the log and the meals.
@MainActor @Observable final class Quests {
    static let shared = Quests()
    struct Goal: Decodable, Hashable { var text: String, now: Int, goal: Int, done: Bool, gold: Bool }
    struct Card: Decodable, Equatable { var prize: String, also: String, extra: String, coach: String, number: Int, season: Int, title: String, brief: String, goals: [Goal], phase: String, left: String, until: Double, nudge: String, chase: Bool, session: Bool; var golden: Bool { goals.last?.done == true } }
    struct Step: Decodable, Hashable { var title: String, prize: String, extra: String, golden: Bool, state: String }
    /// Something a mission pays with. part and value are set for what the character wears.
    struct Prize: Decodable, Identifiable, Equatable { var id: String, coach: String, kind: String, name: String, what: String, from: String, part: String?, value: Int, colors: [String], got: Bool, on: Bool }
    struct Coach: Decodable, Identifiable { var key: String, name: String, about: String, how: String, rec: Bool, hired: Bool, done: Int, season: Int, path: [Step]; var id: String { key } }
    struct Board: Decodable { var state: String, prizes: [Prize], kit: String, card: Card?, done: Int, gold: Int, rank: String, coaches: [Coach] }

    private(set) var board: Board?
    /// The food trainer only makes sense for whoever logs meals.
    var coaches: [Coach] { (board?.coaches ?? []).filter { $0.key != "tray" || $0.hired || Model.shared.profile.meals } }
    /// The rewards of the trainers on offer, and the gold ones.
    var prizes: [Prize] { let keys = Set(coaches.map(\.key)); return (board?.prizes ?? []).filter { $0.coach.isEmpty || $0.got || keys.contains($0.coach) } }
    /// The mission just finished, while its screen is up.
    var won: Card?
    /// Goals before the workout being saved.
    private(set) var old: Card?
    private var state = ""
    /// Rewards that came with it.
    private(set) var fresh: [Prize] = []
    /// What the character wore before putting a reward on.
    @ObservationIgnored private var under: FaceParts = [:]
    @ObservationIgnored private var demo = false
    private var now: Double { Date.now.timeIntervalSince1970 * 1000 }

    func open(demo: Bool) {
        self.demo = demo; board = nil; won = nil; old = nil
        under = demo ? [:] : UserDefaults.standard.dictionary(forKey: "under") as? FaceParts ?? [:]
        state = demo ? Model.shared.script.string("questDemo", [now]) : UserDefaults.standard.string(forKey: "quests") ?? ""
    }
    func wipe() { if !demo { UserDefaults.standard.removeObject(forKey: "quests"); UserDefaults.standard.removeObject(forKey: "under") }; under = [:]; state = ""; board = nil; won = nil; old = nil; demo = false }
    func refresh() {
        guard demo == Model.shared.demo, Model.shared.overview != nil else { return }
        board = Model.shared.script.decode("quests", [state, now, food])
        if let s = board?.state { keep(s) }
    }
    private func keep(_ s: String) { state = s; if !demo { UserDefaults.standard.set(s, forKey: "quests") } }
    private func act(_ name: String, _ coach: String = "") { keep(Model.shared.script.string("questAct", [state, now, food, name, coach])); Pager.shared.plan() }
    func hire(_ coach: String) { act("hire", coach); Sound.reply.play() }
    func accept() { act("accept"); Sound.mission.play(); if !demo { Task { if await Pager.shared.ask() { Pager.shared.plan() } } } }
    func collect() { guard let c = board?.card, c.phase == "won" else { return }; let had = Set(board?.prizes.filter(\.got).map(\.id) ?? []); act("collect"); fresh = board?.prizes.filter { $0.got && !had.contains($0.id) } ?? []; won = c }
    func wears(_ p: Prize) -> Bool { p.got && (p.part.map { Model.shared.profile.face[$0] == p.value } ?? (board?.prizes.first { $0.id == p.id }?.on == true)) }
    /// Puts a reward on, or takes it off again.
    func wear(_ p: Prize) {
        guard p.got else { return }
        guard let part = p.part else { act("wear", p.id); return }
        var me = Model.shared.profile; let off = me.face[part] == p.value
        if off { me.face[part] = under[part] ?? (part == "skin" ? 1 : 0) } else {
            if locked(part, me.face[part] ?? 0) == nil, !(board?.prizes.contains { $0.part == part && $0.value == me.face[part] } ?? false) { under[part] = me.face[part] ?? 0; if !demo { UserDefaults.standard.set(under, forKey: "under") } }
            me.face[part] = p.value
        }
        Model.shared.save(me); Sound.reply.play()
    }
    /// The reward behind an option of the character creator, while it is still to be won.
    func locked(_ part: String, _ value: Int) -> Prize? { board?.prizes.first { $0.part == part && $0.value == value && !$0.got } }
    func mark() { old = board?.card }
    /// Goals the last workout pushed forward.
    var moved: [Goal] {
        guard let a = old, let b = board?.card, a.coach == b.coach, a.title == b.title else { return [] }
        return zip(a.goals, b.goals).filter { $1.now > $0.now }.map(\.1)
    }
    func session() -> Draft? { Model.shared.script.decode("questSession", [state, now]) }

    /// The last days of meals. Foods logged within an hour and a half of each other are one meal.
    private var food: String {
        let c = Calendar.current, diary = Diary.shared, target = diary.target
        let days: [[String: Any]] = (0..<16).compactMap { c.date(byAdding: .day, value: -$0, to: .now) }.compactMap { d in
            let list = diary.day(d); guard !list.isEmpty else { return nil }
            var meals = 0, last: Date?
            for m in list { if last.map({ m.at.timeIntervalSince($0) > 5400 }) ?? true { meals += 1 }; last = m.at }
            return ["t": c.startOfDay(for: d).timeIntervalSince1970 * 1000, "meals": meals, "kcal": list.reduce(0) { $0 + $1.kcal }, "protein": list.reduce(0) { $0 + $1.protein }]
        }
        var out: [String: Any] = ["days": days]; if let target { out["kcal"] = target.kcal; out["protein"] = target.protein }
        return Model.string(out)
    }
}

/// Heavy titles of two lines sit close together. Before iOS 26 they keep the usual gap.
struct Tight: ViewModifier { func body(content: Content) -> some View { if #available(iOS 26, *) { content.lineHeight(.multiple(factor: 0.95)) } else { content } } }

// MARK: the tab

struct QuestScreen: View {
    @Environment(Model.self) private var model
    enum Page: Hashable { case inbox, thread(String), coach(String), prizes }
    @State private var path = NavigationPath()
    @State private var clashing = false
    @State private var asking = false
    private var quests = Quests.shared
    private var phone = Phone.shared
    @Namespace private var space
    var body: some View {
        NavigationStack(path: $path) {
            ScrollView {
                VStack(alignment: .leading, spacing: 10) {
                    if let c = quests.board?.card { Briefing(card: c, start: start) { asking = true } } else { pick }
                    VStack(alignment: .leading, spacing: 10) {
                        title(T("q_team"))
                        let team = quests.coaches, odd = team.count % 2 == 1 ? team.last : nil
                        LazyVGrid(columns: [GridItem(.flexible(), spacing: 10), GridItem(.flexible())], spacing: 10) { ForEach(odd == nil ? team : team.dropLast()) { tile($0) } }
                        if let odd { tile(odd) }
                        title(T("pz_t"))
                        NavigationLink(value: Page.prizes) { PrizeRow() }.modifier(Opens(id: Page.prizes, space: space))
                        title(T("inbox"))
                        NavigationLink(value: Page.inbox) { InboxCard() }.modifier(Opens(id: Page.inbox, space: space))
                        title(T("q_jobs"))
                        VStack(alignment: .leading, spacing: 18) {
                            Text(T("q_jobsT")).font(.subheadline)
                            ForEach(model.overview?.missions ?? []) { m in VStack(alignment: .leading, spacing: 6) { MissionRow(m: m); Text(m.why).font(.subheadline).foregroundStyle(Color.dim).multilineTextAlignment(.leading) } }
                            Text(T("resets")).font(.footnote).foregroundStyle(Color.dim)
                        }.tile()
                    }.buttonStyle(Press()).padding(.horizontal, 14)
                }.padding(.bottom, 24)
            }
            .background(Color.page).scrollIndicators(.hidden).modifier(CleanTop()).refreshable { await model.sync() }.toolbar(.hidden, for: .navigationBar)
            .navigationDestination(for: Page.self) { page in
                switch page {
                case .prizes: PrizePage().modifier(Opened(id: page, space: space))
                case .inbox: Inbox().modifier(Opened(id: page, space: space))
                case .thread(let who): Thread(who: who) { path = NavigationPath() }
                case .coach(let key): CoachPage(key: key) { path = NavigationPath() }.modifier(Opened(id: page, space: space))
                }
            }
            .sheet(isPresented: $asking) { ScrollView { VStack(alignment: .leading, spacing: 20) { Text(T("qh")).font(.loud(34)).fixedSize(horizontal: false, vertical: true).accessibilityAddTraits(.isHeader); HowSteps() }.padding(20).padding(.top, 14) }.foregroundStyle(Color.paper).presentationDetents([.fraction(0.72), .large]).presentationDragIndicator(.visible).presentationBackground(Color.card) }
            .confirmationDialog(T("clashQ"), isPresented: $clashing, titleVisibility: .visible) {
                Button(T("backTo")) { model.folded = false; model.tab = .train }
                Button(T("clashNew"), role: .destructive) { model.skipRest(); model.draft = nil; start() }
            }
        }
        .onChange(of: phone.wanted, initial: true) { _, who in if let who { path = NavigationPath([Page.inbox, .thread(who)]); phone.wanted = nil } }
        .fullScreenCover(item: Binding(get: { quests.won.map(Finished.init) }, set: { if $0 == nil { quests.won = nil } })) { QuestWon(card: $0.card) }
    }
    private struct Finished: Identifiable { var card: Quests.Card; var id: String { card.coach + card.title } }
    private func start() { if model.draft != nil { clashing = true } else if let d = quests.session() { model.start(d) } }
    private func title(_ s: String) -> some View { Text(s).font(.title3).foregroundStyle(Color(hex: 0xb4b2b6)).padding(.top, 10).accessibilityAddTraits(.isHeader) }
    private func tile(_ c: Quests.Coach) -> some View { NavigationLink(value: Page.coach(c.key)) { Tile(coach: c) }.modifier(Opens(id: Page.coach(c.key), space: space)) }
    /// Nobody hired yet.
    private var pick: some View {
        VStack(alignment: .leading, spacing: 8) { Text(T("q_pick")).font(.loud(60, .largeTitle)).accessibilityAddTraits(.isHeader); Text(T("q_pickT")).font(.title3).fixedSize(horizontal: false, vertical: true); HowSteps().padding(.top, 14) }
            .padding(.vertical, 20).padding(.horizontal, 14).frame(maxWidth: .infinity, alignment: .leading).background(alignment: .bottom) { Color.black.frame(height: 1200) }
    }
}

/// How missions work, in four steps.
private struct HowSteps: View {
    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            ForEach(1..<5) { i in
                HStack(alignment: .firstTextBaseline, spacing: 12) {
                    Text("\(i)").font(.loud(36)).foregroundStyle(Color.sun).frame(width: 30, alignment: .leading)
                    VStack(alignment: .leading, spacing: 2) { Text(T("qh\(i)")).font(.headline); Text(T(i == 3 && !Model.shared.profile.meals ? "qh3N" : "qh\(i)T")).foregroundStyle(Color(hex: 0xc4c2c8)).fixedSize(horizontal: false, vertical: true) }
                }.accessibilityElement(children: .combine)
            }
        }
    }
}

/// The mission under way: who gives it, what it asks, how far along it is.
private struct Briefing: View {
    @Environment(Model.self) private var model
    var card: Quests.Card, start: () -> Void, help: () -> Void
    private var quests: Quests { .shared }
    private func prize(_ id: String) -> Quests.Prize? { Quests.shared.board?.prizes.first { $0.id == id } }
    var body: some View {
        let p = Phone.shared.person(card.coach), tint = p?.tint ?? .sun
        VStack(alignment: .leading, spacing: 0) {
            ZStack(alignment: .bottomLeading) {
                Talker(face: p?.face, say: card.brief).frame(width: 176, height: 176).frame(maxWidth: .infinity, alignment: .trailing).accessibilityHidden(true)
                VStack(alignment: .leading, spacing: 0) {
                    Text(p?.name ?? "").font(.headline)
                    Text(T("q_of", ["n": card.number]) + (card.season > 1 ? ". " + T("q_season", ["n": card.season]) : "")).font(.subheadline)
                    Spacer()
                    Button(action: help) { Label(T("qhBtn"), systemImage: "questionmark.circle.fill").font(.headline).padding(.horizontal, 14).frame(minHeight: 44).background(Color.night, in: .rect(cornerRadius: 12)).foregroundStyle(Color.paper) }.buttonStyle(Press())
                }.padding(.vertical, 18).padding(.horizontal, 14).frame(height: 176)
            }.background(alignment: .bottom) { Rays(tint: tint, at: UnitPoint(x: 0.76, y: 0.94)).frame(height: 1200) }.foregroundStyle(Color.night)
            VStack(alignment: .leading, spacing: 14) {
                Text(card.title).font(.loud(54, .largeTitle)).modifier(Tight()).padding(.bottom, 6).foregroundStyle(tint).fixedSize(horizontal: false, vertical: true).accessibilityAddTraits(.isHeader)
                Text(card.brief).font(.title3).fixedSize(horizontal: false, vertical: true)
                VStack(alignment: .leading, spacing: 16) { ForEach(card.goals, id: \.self) { GoalRow(goal: $0, tint: tint) } }
                if card.phase == "on" { note(T("q_auto")) }
                let z = prize(card.prize), y = prize(card.also), x = prize(card.extra)
                if z != nil || x != nil { HStack(alignment: .top, spacing: 14) { if let z { Reward(prize: z, tint: tint, label: "pz_win") }; if let y { Reward(prize: y, tint: tint, label: "pz_win") }; if let x { Reward(prize: x, tint: .sun, label: "pz_winG") } } }
                if card.season > 1 { note(T(quests.board?.prizes.contains { $0.coach == card.coach && !$0.got } == true ? "pz_left" : "pz_season", ["x": p?.name ?? ""])) }
                if !card.left.isEmpty { Label(card.left, systemImage: "clock").font(.headline).foregroundStyle(tint) }
                actions(tint)
            }.padding(.vertical, 18).padding(.horizontal, 14).frame(maxWidth: .infinity, alignment: .leading).background(Color(hex: 0x060607))
        }
    }
    @ViewBuilder private func actions(_ tint: Color) -> some View {
        switch card.phase {
        case "offer":
            Button(T("q_accept")) { withAnimation(.snappy) { quests.accept() } }.buttonStyle(Big(fill: tint)); note(T("q_week"))
        case "over":
            note(T("q_over")); Button(T("q_again")) { withAnimation(.snappy) { quests.accept() } }.buttonStyle(Big(fill: tint))
        case "won":
            note(card.chase ? T("q_chase") : card.golden ? T("q_all") : T("q_won")); Button(T(card.prize.isEmpty ? "q_collect" : "q_claim")) { quests.collect() }.buttonStyle(Big(fill: tint))
            if card.chase, card.session { Button(T("q_start"), action: start).buttonStyle(Big(fill: .raised, ink: .paper)) }
        default:
            if card.session { Button(T("q_start"), action: start).buttonStyle(Big(fill: tint)); note(T("q_swap")) }
            else if card.coach == "tray" { Button(T("go_food")) { model.tab = .food }.buttonStyle(Big(fill: tint)) }
            else { Button(T("go_train")) { model.tab = .train }.buttonStyle(Big(fill: tint)) }
        }
    }
    private func note(_ s: String) -> some View { Text(s).font(.subheadline).foregroundStyle(Color.dim).fixedSize(horizontal: false, vertical: true) }
}

struct GoalRow: View {
    var goal: Quests.Goal, tint: Color
    var body: some View {
        let c = goal.gold ? Color.sun : tint
        HStack(alignment: .top, spacing: 12) {
            Image(systemName: goal.gold ? (goal.done ? "medal.fill" : "medal") : goal.done ? "checkmark.circle.fill" : "circle").font(.title2).foregroundStyle(goal.done ? c : Color(hex: 0x8a888e)).frame(width: 28)
            VStack(alignment: .leading, spacing: 6) {
                if goal.gold { Text(T("q_gold")).font(.subheadline).foregroundStyle(Color.sun) }
                HStack(alignment: .firstTextBaseline) { Text(goal.text).font(.headline).multilineTextAlignment(.leading).fixedSize(horizontal: false, vertical: true); Spacer(minLength: 12); Text("\(goal.now) / \(goal.goal)").font(.headline).monospacedDigit().foregroundStyle(goal.done ? c : .paper) }
                Meter(value: Double(goal.now) / Double(max(1, goal.goal)), color: c)
            }
        }.accessibilityElement(children: .combine)
    }
}

private struct Tile: View {
    @Environment(Model.self) private var model
    var coach: Quests.Coach
    var body: some View {
        let p = Phone.shared.person(coach.key)
        VStack(alignment: .leading, spacing: 0) {
            Image(uiImage: model.avatar(p?.face, bare: true, size: 500)).resizable().scaledToFit().frame(height: 128).frame(maxWidth: .infinity).padding(.top, 10).background(p?.tint ?? .sun)
                .overlay(alignment: .topLeading) { if coach.hired || coach.rec { Text(T(coach.hired ? "q_yours" : "q_rec")).font(.caption.weight(.bold)).padding(.horizontal, 8).padding(.vertical, 4).background(Color.night, in: .rect(cornerRadius: 6)).foregroundStyle(Color.paper).padding(8) } }
            VStack(alignment: .leading, spacing: 6) {
                Text(coach.name).font(.loud(24)).lineLimit(1).minimumScaleFactor(0.7)
                Text(coach.about).font(.subheadline).foregroundStyle(Color(hex: 0xd4d2d6))
                Pips(path: coach.path)
            }.padding(12).frame(maxWidth: .infinity, alignment: .leading)
        }.background(Color(hex: 0x060607)).clipShape(.rect(cornerRadius: 12)).modifier(Chosen(on: coach.hired)).accessibilityElement(children: .combine)
    }
}
private struct Pips: View {
    var path: [Quests.Step]
    var body: some View { HStack(spacing: 4) { ForEach(path.indices, id: \.self) { i in Capsule().fill(path[i].state == "gold" ? Color.sun : path[i].state == "done" ? .paper : Color(hex: 0x3a3a3d)).frame(height: 5) } }.accessibilityLabel("\(path.filter { ["gold", "done"].contains($0.state) }.count) / \(path.count)") }
}

/// One trainer: how they work and their six missions.
private struct CoachPage: View {
    @Environment(Model.self) private var model
    var key: String, done: () -> Void
    @State private var asking = false
    private var quests: Quests { .shared }
    var body: some View {
        if let c = quests.board?.coaches.first(where: { $0.key == key }) {
            let p = Phone.shared.person(key), tint = p?.tint ?? .sun
            ScrollView {
                VStack(alignment: .leading, spacing: 0) {
                    VStack(alignment: .leading, spacing: 0) {
                        Talker(face: p?.face, say: c.about).frame(height: 270).frame(maxWidth: .infinity).accessibilityHidden(true)
                    }.background(alignment: .bottom) { Rays(tint: tint, at: UnitPoint(x: 0.5, y: 0.9)).frame(height: 1200) }
                    VStack(alignment: .leading, spacing: 16) {
                        VStack(alignment: .leading, spacing: 0) { Text(c.name).font(.loud(58, .largeTitle)).foregroundStyle(tint).lineLimit(1).minimumScaleFactor(0.6).accessibilityAddTraits(.isHeader); Text(c.about).font(.title3) }
                        Text(c.how).font(.title3).fixedSize(horizontal: false, vertical: true)
                        if c.hired { Label(T("q_yours"), systemImage: "checkmark").font(.headline).foregroundStyle(tint) }
                        else { Button(T("q_hire")) { if quests.board?.card.map({ ["on", "won"].contains($0.phase) }) == true { asking = true } else { hire() } }.buttonStyle(Big(fill: tint)) }
                        Text(T("q_campaign") + (c.season > 1 ? ". " + T("q_season", ["n": c.season]) : "")).font(.title3).foregroundStyle(Color(hex: 0xb4b2b6)).padding(.top, 8)
                        VStack(alignment: .leading, spacing: 0) {
                            ForEach(c.path.indices, id: \.self) { i in
                                let s = c.path[i], on = s.state != "lock"
                                HStack(spacing: 16) {
                                    Text("\(i + 1)").font(.loud(36)).monospacedDigit().foregroundStyle(s.state == "now" ? tint : on ? .paper : Color(hex: 0x6d6b72)).frame(width: 30, alignment: .leading)
                                    VStack(alignment: .leading, spacing: 2) { Text(s.title).font(.headline).foregroundStyle(on ? Color.paper : Color(hex: 0x9a989e)); Label(s.prize, systemImage: "gift.fill").labelStyle(Snug()).font(.subheadline).foregroundStyle(on ? tint : Color(hex: 0x9a989e)); Label(s.extra, systemImage: "medal.fill").labelStyle(Snug()).font(.subheadline).foregroundStyle(s.golden ? Color.sun : Color(hex: 0x9a989e)) }; Spacer()
                                    Image(systemName: s.state == "gold" ? "medal.fill" : s.state == "done" ? "checkmark" : s.state == "now" ? "flag.fill" : "lock.fill").foregroundStyle(s.state == "gold" ? Color.sun : s.state == "now" ? tint : on ? .paper : Color(hex: 0x6d6b72))
                                        .accessibilityLabel(T(["gold": "q_wonGold", "done": "q_done", "now": "q_now"][s.state] ?? "q_lock"))
                                }.frame(minHeight: 64).padding(.vertical, 8).accessibilityElement(children: .combine)
                                if i < c.path.count - 1 { Rectangle().fill(Color(hex: 0x2a2a2d)).frame(height: 1) }
                            }
                        }
                    }.padding(.vertical, 18).padding(.horizontal, 14).frame(maxWidth: .infinity, alignment: .leading)
                }.padding(.bottom, 24)
            }.background(Color(hex: 0x060607)).scrollIndicators(.hidden).modifier(CleanTop()).navigationTitle("").navigationBarTitleDisplayMode(.inline).toolbarBackground(.hidden, for: .navigationBar).toolbarColorScheme(.light, for: .navigationBar)
                .confirmationDialog(T("q_drop"), isPresented: $asking, titleVisibility: .visible) { Button(T("q_change"), role: .destructive) { hire() } } message: { Text(T("q_dropT")) }
        }
    }
    private func hire() { quests.hire(key); done() }
}

/// Full screen when a mission is closed.
private struct QuestWon: View {
    @Environment(Model.self) private var model
    @Environment(\.dismiss) private var dismiss
    var card: Quests.Card
    @State private var shown = false
    private var quests: Quests { .shared }
    var body: some View {
        let p = Phone.shared.person(card.coach), tint = p?.tint ?? .sun, b = Quests.shared.board
        ZStack(alignment: .bottom) {
            Rays(tint: tint, at: UnitPoint(x: 0.5, y: 0.5)).ignoresSafeArea()
            VStack(alignment: .leading, spacing: 0) {
                Text(T("q_won")).font(.loud(88, .largeTitle)).modifier(Tight()).minimumScaleFactor(0.5).lineLimit(2).foregroundStyle(Color.night).scaleEffect(shown ? 1 : 1.5, anchor: .topLeading).opacity(shown ? 1 : 0).padding(.horizontal, 20).padding(.top, 16)
                Talker(face: p?.face, say: T("q_won"), loud: true).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottom).accessibilityHidden(true)
                VStack(alignment: .leading, spacing: 14) {
                    Text(card.title).font(.loud(40)).foregroundStyle(tint).lineLimit(1).minimumScaleFactor(0.6)
                    /* Three or more go in a row that scrolls, so the trainer keeps their place. */
                    if quests.fresh.count > 2 { ScrollView(.horizontal) { HStack(alignment: .top, spacing: 16) { ForEach(quests.fresh) { PrizeLine(prize: $0, tint: tint, tall: true) } }.padding(.horizontal, 20) }.scrollIndicators(.hidden).padding(.horizontal, -20) }
                    else { ForEach(quests.fresh) { PrizeLine(prize: $0, tint: tint) } }
                    if quests.fresh.isEmpty { ForEach(card.goals.filter { !$0.gold }, id: \.self) { g in Label(g.text, systemImage: "checkmark").font(.headline) } }
                    if !card.golden, let z = b?.prizes.first(where: { $0.id == card.extra && !$0.got }) { Text(T("pz_missed", ["x": z.name])).foregroundStyle(Color.dim).fixedSize(horizontal: false, vertical: true) }
                    if card.golden { Label(T("q_wonGold"), systemImage: "medal.fill").font(.headline).foregroundStyle(Color.sun) }
                    if let b { Text(b.rank + ". " + T("q_total", ["n": b.done, "g": b.gold])).foregroundStyle(Color.dim) }
                    Button(T("q_next")) { dismiss() }.buttonStyle(Big(fill: tint)).padding(.top, 4)
                    Button(T("makeReel")) { dismiss(); model.reelKind = "char"; model.tab = .video }.frame(maxWidth: .infinity, minHeight: 44)
                }.padding(20).frame(maxWidth: .infinity, alignment: .leading).background { Color.night.ignoresSafeArea() }
            }
        }.foregroundStyle(Color.paper)
            .task { withAnimation(.spring(duration: 0.45, bounce: 0.3)) { shown = true }; Sound.mission.play() }.sensoryFeedback(.success, trigger: shown)
    }
}

// MARK: rewards

struct Snug: LabelStyle { func makeBody(configuration c: Configuration) -> some View { HStack(spacing: 6) { c.icon.imageScale(.small); c.title } } }

/// A reward as it will look: on your own character, as a colour chart, as a name, or as the guest.
struct PrizeArt: View {
    @Environment(Model.self) private var model
    var prize: Quests.Prize, size: CGFloat = 72
    var body: some View {
        Group {
            if let part = prize.part { Image(uiImage: model.avatar(model.profile.face.merging(part == "ink" ? [part: prize.value, "top": 1] : [part: prize.value]) { $1 }, size: size > 100 ? 600 : 300, close: part)).resizable() }
            else if prize.kind == "style" { VStack(spacing: 0) { ForEach(prize.colors, id: \.self) { Color(hex: $0) } } }
            else if prize.kind == "duo" { let p = Phone.shared.person(prize.coach); Image(uiImage: model.avatar(p?.face, size: 300)).resizable() }
            else { Color.paper.overlay { Text(prize.name).font(.loud(size * min(0.2, 1.55 / CGFloat(prize.name.split(separator: " ").map(\.count).max() ?? 7)))).multilineTextAlignment(.center).minimumScaleFactor(0.5).foregroundStyle(Color.night).padding(size * 0.07) } }
        }.frame(width: size, height: size).clipShape(.circle).accessibilityHidden(true)
    }
}

/// What the mission under way pays.
private struct Reward: View {
    var prize: Quests.Prize, tint: Color, label: String
    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            PrizeArt(prize: prize, size: 96)
            VStack(alignment: .leading, spacing: 2) { Text(T(label)).font(.subheadline).foregroundStyle(tint); Text(prize.name).font(.headline).fixedSize(horizontal: false, vertical: true) }
        }.frame(maxWidth: .infinity, alignment: .leading).accessibilityElement(children: .combine)
    }
}

/// A reward just won, with its button.
private struct PrizeLine: View {
    var prize: Quests.Prize, tint: Color, tall = false
    var body: some View {
        let on = Quests.shared.wears(prize), way = tall ? AnyLayout(VStackLayout(alignment: .leading, spacing: 8)) : AnyLayout(HStackLayout(spacing: 14))
        way {
            PrizeArt(prize: prize, size: 88)
            VStack(alignment: .leading, spacing: 6) {
                Text(prize.name).font(tall ? .headline : .title3.weight(.bold)).fixedSize(horizontal: tall, vertical: true)
                Button(wearText(prize, on)) { Quests.shared.wear(prize) }.font(.subheadline.weight(.semibold)).padding(.horizontal, 14).frame(minHeight: 44).background(on ? Color.raised : Color.paper, in: .rect(cornerRadius: 12)).foregroundStyle(on ? Color.paper : .night)
            }
        }
    }
}
@MainActor private func wearText(_ p: Quests.Prize, _ on: Bool) -> String { T(p.part != nil ? (on ? "pz_off" : "pz_wear") : on ? "pz_stop" : "pz_use") }

/// The way in from the tab: the last things won and how many are yours.
private struct PrizeRow: View {
    var body: some View {
        let all = Quests.shared.prizes, got = all.filter(\.got), shown = got.filter { $0.kind != "nick" }.suffix(3)
        HStack(spacing: 12) {
            HStack(spacing: 6) { ForEach(shown.isEmpty ? all.prefix(3) : shown) { z in PrizeArt(prize: z, size: 52) } }
            Text(T("pz_n", ["n": got.count, "m": all.count])).font(.headline); Spacer(); Image(systemName: "chevron.right").foregroundStyle(Color.dim)
        }.tile()
    }
}

private struct PrizePage: View {
    @State private var open: Quests.Prize?
    private var quests: Quests { .shared }
    var body: some View {
        let all = quests.prizes
        ScrollView {
            VStack(alignment: .leading, spacing: 28) {
                VStack(alignment: .leading, spacing: 4) { Text(T("pz_t")).font(.loud(58, .largeTitle)).accessibilityAddTraits(.isHeader); Text(T("pz_n", ["n": all.filter(\.got).count, "m": all.count])).font(.title3); Text(T("pz_how")).foregroundStyle(Color.dim) }
                group("", all)
                ForEach(quests.coaches) { c in group(c.key, all) }
            }.padding(.vertical, 18).padding(.horizontal, 14)
        }.background(Color(hex: 0x060607)).scrollIndicators(.hidden).navigationTitle("").navigationBarTitleDisplayMode(.inline)
            .sheet(item: $open) { z in PrizeSheet(prize: z).presentationDetents([.height(430)]).presentationBackground(Color.card) }
    }
    private func group(_ key: String, _ all: [Quests.Prize]) -> some View {
        let p = Phone.shared.person(key)
        return VStack(alignment: .leading, spacing: 12) {
            let mine = all.filter { $0.coach == key }
            HStack(alignment: .firstTextBaseline) { Text(p?.name ?? T("pz_golds")).font(.loud(30)).foregroundStyle(p?.tint ?? .sun).accessibilityAddTraits(.isHeader); Spacer(); Text("\(mine.filter(\.got).count) / \(mine.count)").font(.headline).monospacedDigit() }
            LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 12, alignment: .top), count: 3), spacing: 16) {
                ForEach(mine) { z in
                    Button { open = z } label: {
                        VStack(spacing: 6) {
                            PrizeArt(prize: z, size: 92).opacity(z.got ? 1 : 0.7).overlay(alignment: .bottomTrailing) { mark(z) }
                            Text(z.name).font(.footnote).multilineTextAlignment(.center).foregroundStyle(z.got ? Color.paper : Color(hex: 0xa5a3a9)).fixedSize(horizontal: false, vertical: true)
                        }.frame(maxWidth: .infinity)
                    }.buttonStyle(Press()).accessibilityLabel("\(z.name), \(z.got ? z.what : T("pz_lock"))")
                }
            }
        }
    }
    @ViewBuilder private func mark(_ z: Quests.Prize) -> some View {
        if !z.got { badge("lock.fill", .raised, .paper) } else if quests.wears(z) { badge("checkmark", .mint, .night) }
    }
    private func badge(_ icon: String, _ fill: Color, _ ink: Color) -> some View { Image(systemName: icon).font(.footnote.weight(.bold)).frame(width: 30, height: 30).background(fill, in: .circle).foregroundStyle(ink) }
}

/// One reward up close: how to win it, or the button to use it.
struct PrizeSheet: View {
    @Environment(\.dismiss) private var dismiss
    var prize: Quests.Prize
    var body: some View {
        let on = Quests.shared.wears(prize)
        VStack(spacing: 12) {
            PrizeArt(prize: prize, size: 180)
            Text(prize.name).font(.loud(36)).multilineTextAlignment(.center).minimumScaleFactor(0.7).accessibilityAddTraits(.isHeader)
            Text(prize.what + ". " + prize.from).multilineTextAlignment(.center).foregroundStyle(Color(hex: 0xc4c2c8))
            Spacer(minLength: 0)
            if prize.got { Button(wearText(prize, on)) { Quests.shared.wear(prize) }.buttonStyle(Big(fill: on ? .raised : .paper, ink: on ? .paper : .night)) }
            else { Label(T("pz_lock"), systemImage: "lock.fill").font(.headline).frame(minHeight: 52) }
        }.padding(20).padding(.top, 10).foregroundStyle(Color.paper)
    }
}
