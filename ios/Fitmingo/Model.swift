import SwiftUI
import WidgetKit

typealias FaceParts = [String: Int]

struct Profile: Codable, Equatable { var sex: String? = nil, name = "", bw = 0.0, unit = "kg", scale = 1.0, face: FaceParts = [:], rest: [Int]? = nil, hour: Int? = nil, log: [[Double]]? = nil
    /// Whether they log meals. Asked at the start; whoever came before that keeps them.
    var food: Bool? = nil; var meals: Bool { food ?? true }
}

struct Overview: Decodable {
    struct Line: Decodable, Hashable { var title: String, value: String, sub: String?, off: Bool? }
    struct Next: Decodable { var text: String, plan: [Line] }
    struct Point: Decodable { var label: String, value: Double }
    /// Today's workout window: done, rest, soon, open or gone.
    struct Window: Decodable { var state: String, left: Double, short: String, text: String }
    struct Stat: Decodable, Identifiable {
        var key: String, name: String, last: Double?, score: Double, level: Int, levelText: String, points: String, ring: Double
        var nextTitle: String, next: Next, facts: [Line], how: String, trend: [Point]
        var id: String { key }
    }
    struct Mission: Decodable, Identifiable { var key: String, title: String, why: String, now: Int, goal: Int, done: Bool; var id: String { key } }
    struct Build: Decodable { var kind: String, title: String, text: String, split: String, rows: [String] }
    struct Week: Decodable { var label: String, upper: Int, legs: Int }
    var status: String, statusText: String, coach: String, stats: [Stat], streak: String, skip: Int, skipText: String, missions: [Mission], build: Build, weeks: [Week], days: [Bool]
}

struct Routine: Identifiable { var id: String, title: String, names: [String], titles: [String], json: String }

struct Draft: Codable, Equatable {
    struct Entry: Codable, Hashable { var type: String, prev: String, a: String, b: String, done: Bool, raw: String? = nil }
    struct Exercise: Codable, Hashable { var title: String, id: String, sup: Int?, rest: Int, c: Bool, sets: [Entry], only: String? = nil, note: String? = nil, pinned: [String]? = nil, raw: String? = nil }
    var title: String, start: Double, ex: [Exercise], raw: String? = nil, desc: String? = nil
    var ticked: Int { ex.reduce(0) { $0 + $1.sets.filter(\.done).count } }
}

/// One record broken by a ticked set, from medals.js.
struct Medal: Decodable, Hashable { var key: String, title: String, name: String, text: String, up: String }
struct Won: Equatable, Identifiable {
    let id: UUID, list: [Medal]
    init(list: [Medal]) { id = UUID(); self.list = list }
}

struct CatalogItem: Decodable, Identifiable, Hashable { var id: String, title: String, name: String, muscle: String, muscleName: String, type: String, used: Int }
struct About: Decodable { var name: String, muscle: String, help = "", steps: [String], art: String?, near = false }
struct Share: Decodable, Hashable { var key: String, title: String, value: Double }

struct Options: Decodable { struct Part: Decodable, Identifiable { var key: String, name: String, group: String, groupName: String, needs: String?, count: Int, colors: [String]; var id: String { key } }; var parts: [Part] }

func json<T: Encodable>(_ value: T) -> String { let e = JSONEncoder(); e.outputFormatting = .sortedKeys; return (try? e.encode(value)).map { String(decoding: $0, as: UTF8.self) } ?? "null" }

@MainActor func T(_ key: String, _ values: [String: Any] = [:]) -> String { Model.shared.script.text(key, values) }

@MainActor @Observable final class Model {
    static let shared = Model()
    enum Phase: Equatable { case landing, loading, failed(String), hello, ready }
    enum Tab: Hashable { case home, train, quest, food, video }

    var phase = Phase.loading
    var tab = Tab.home
    var demo = false
    var spanish: Bool
    var profile = Profile()
    var overview: Overview?
    var routines: [Routine] = []
    var draft: Draft? { didSet { saveDraft(); award(); if (oldValue == nil) != (draft == nil) { Pager.shared.plan() } } }
    /// Gold medals of the workout under way, by "exercise.set", and the ones just won.
    private(set) var medals: [String: [Medal]] = [:]
    var prize: Won?
    var restUntil: Date?
    var before: Overview?
    /// What became of the last workout in Hevy, for the screen after saving. Empty in the demo.
    var saved = ""
    var notice = ""
    var reelKind = "char"
    var syncing = false
    /// The tour is on screen.
    var touring = false
    /// The workout under way is minimised to a bar.
    var folded = false
    /// The routine open in the editor.
    var editing: Draft?
    var catalog: [CatalogItem] = []
    var catalogNote = ""
    @ObservationIgnored let script: Script
    @ObservationIgnored private(set) var workouts: [[String: Any]] = []
    @ObservationIgnored private var pictures: [String: UIImage] = [:]
    @ObservationIgnored private var known: [String: About] = [:]
    @ObservationIgnored private var templates: [[String: Any]] = []
    @ObservationIgnored private let store = UserDefaults.standard
    @ObservationIgnored private let signIn = SignIn()
    private static let cache = URL.applicationSupportDirectory.appending(path: "hevy.json")

    private init() {
        let es = UserDefaults.standard.object(forKey: "spanish") as? Bool ?? Self.phoneSpanish
        spanish = es; script = Script(spanish: es)
    }

    /// The language of the phone. Phones in neither language get English.
    private static var phoneSpanish: Bool { Locale.current.language.languageCode?.identifier == "es" }
    /// What was picked by hand, or nil to follow the phone.
    var language: Bool? { store.object(forKey: "spanish") as? Bool }
    func setLanguage(_ pick: Bool?) { let es = pick ?? Self.phoneSpanish; spanish = es; store.set(pick, forKey: "spanish"); script.call("lang", [es ? 0 : 1]); known = [:]; catalog = []; setRoutines(rawRoutines); if overview != nil { compute() } }

    /// Avatars are drawn once per look and size.
    func avatar(_ face: FaceParts?, bare: Bool = false, size: Int = 256) -> UIImage {
        let key = (face.map(json) ?? "coach") + "\(bare)\(size)"
        if let hit = pictures[key] { return hit }
        if pictures.count > 300 { pictures = [:] }
        let image = script.avatar(face.map(json), size: size, bare: bare).map { UIImage(cgImage: $0) } ?? UIImage()
        pictures[key] = image; return image
    }

    func about(_ title: String) -> About {
        if let hit = known[title] { return hit }
        let a = script.decode("about", [title]) ?? About(name: title, muscle: "", steps: [], art: nil); known[title] = a; return a
    }

    // MARK: start, sync, leave

    func launch() async {
        if !store.bool(forKey: "installed") { await Hevy.shared.signOut(); store.set(true, forKey: "installed") } // the Keychain survives an uninstall
        profile = store.data(forKey: "profile").flatMap { try? JSONDecoder().decode(Profile.self, from: $0) } ?? Profile()
        guard await Hevy.shared.connected else { phase = .landing; return }
        await open()
    }
    func connect() async {
        notice = ""
        switch await signIn.run() {
        case .done: await open()
        case .cancelled: break
        case .denied: notice = T("errDenied")
        case .failed: notice = T(Hevy.server == nil ? "notConfigured" : "errToken")
        }
    }
    private func open() async {
        demo = false
        if let saved = try? Data(contentsOf: Self.cache), let d = try? JSONSerialization.jsonObject(with: saved) as? [String: Any] {
            workouts = d["workouts"] as? [[String: Any]] ?? []; setRoutines(d["routines"] as? [[String: Any]] ?? [])
            draft = store.data(forKey: "draft").flatMap { try? JSONDecoder().decode(Draft.self, from: $0) }
            arrive(); let age = Date.now.timeIntervalSince1970 - (d["at"] as? Double ?? 0); if age > 600 { await sync() }
        } else { phase = .loading; await sync() }
    }
    private func arrive() { Diary.shared.open(demo: false); if profile.bw > 0 { compute(); phase = .ready } else { phase = .hello } }

    func sync() async {
        guard !demo, !syncing else { return }
        syncing = true; defer { syncing = false }
        do {
            let limit = ISO8601DateFormatter().string(from: .now - 175 * 86400)
            let w = try await Hevy.shared.list("workouts", max: 30) { $0.allSatisfy { ($0["start_time"] as? String ?? "") < limit } }
            let r = try await Hevy.shared.list("routines", max: 10)
            guard !demo, await Hevy.shared.connected else { return }
            workouts = (try JSONSerialization.jsonObject(with: w) as? [[String: Any]] ?? []).map(Self.slim)
            setRoutines(try JSONSerialization.jsonObject(with: r) as? [[String: Any]] ?? []); saveCache(); notice = ""; arrive()
        } catch let e as HevyError {
            if e.status == 401 { overview = nil; notice = T("signedOut"); phase = .landing }
            else if overview != nil { notice = T(e.status == -1 ? "offline" : e.status == 429 ? "rate" : "stale") }
            else { phase = .failed(T(e.status == 429 ? "rate" : "loadFail")) }
        } catch { if overview == nil { phase = .failed(T("loadFail")) } }
    }
    private static func slim(_ w: [String: Any]) -> [String: Any] {
        var out = w.filter { ["id", "title", "start_time", "end_time"].contains($0.key) }
        out["exercises"] = (w["exercises"] as? [[String: Any]] ?? []).map { e in ["title": e["title"] ?? "", "exercise_template_id": e["exercise_template_id"] ?? "", "sets": e["sets"] ?? []] }
        return out
    }
    @ObservationIgnored private var rawRoutines: [[String: Any]] = []
    /// What is known of the person's Hevy plan. `full` and `plan` in bridge.js say what each number means.
    private var cap: Int { get { store.integer(forKey: "hevyCap") } set { store.set(newValue, forKey: "hevyCap"); script.call("plan", [routines.count, newValue, demo]) } }
    var routinesFull: Bool { !demo && script.call("full", [routines.count, cap]).toBool() }
    func hasPro() { cap = -1 }
    private func setRoutines(_ list: [[String: Any]]) {
        rawRoutines = list; script.call("plan", [list.count, cap, demo])
        routines = list.enumerated().map { i, r in Routine(id: r["id"] as? String ?? "\(i)", title: r["title"] as? String ?? "", names: (r["exercises"] as? [[String: Any]] ?? []).map { about($0["title"] as? String ?? "").name }, titles: (r["exercises"] as? [[String: Any]] ?? []).map { $0["title"] as? String ?? "" }, json: Self.string(r)) }
    }
    static func string(_ value: Any) -> String { (try? JSONSerialization.data(withJSONObject: value)).map { String(decoding: $0, as: UTF8.self) } ?? "null" }
    private func saveCache() {
        guard !demo, let data = try? JSONSerialization.data(withJSONObject: ["at": Date.now.timeIntervalSince1970, "workouts": workouts, "routines": rawRoutines]) else { return }
        try? FileManager.default.createDirectory(at: .applicationSupportDirectory, withIntermediateDirectories: true)
        try? data.write(to: Self.cache, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
    }

    func compute() {
        overview = script.decode("load", [Self.string(workouts), json(profile)])
        award() // a workout restored at launch arrives before the past ones are loaded
        struct Hours: Decodable { var hours: Double }; Diary.shared.hours = (script.decode("hours", [Date.now.timeIntervalSince1970 * 1000]) as Hours?)?.hours ?? 0
        defer { Pager.shared.plan() }
        guard !demo, let o = overview, let m = o.missions.first(where: { !$0.done }) ?? o.missions.first else { return }
        Snapshot(stats: o.stats.map { .init(key: $0.key, name: $0.name, score: Int($0.score.rounded()), level: $0.level, ring: $0.ring) }, mission: m.title, now: min(m.now, m.goal), goal: m.goal, done: m.done, caption: T("mission")).write()
        WidgetCenter.shared.reloadAllTimelines()
    }
    func save(_ p: Profile) { profile = p; if !p.meals, tab == .food { tab = .home }; if !demo { store.set(try? JSONEncoder().encode(p), forKey: "profile") }; compute(); phase = .ready }

    /// Logs today's bodyweight, which is also the one the strength score uses.
    func weigh(_ kg: Double) { if let p: Profile = script.decode("weigh", [json(profile), kg, Date.now.timeIntervalSince1970 * 1000]) { save(p) } }

    func startDemo() {
        guard let d = try? JSONSerialization.jsonObject(with: Data(script.string("demo").utf8)) as? [String: Any], let p = d["profile"] else { return }
        demo = true; notice = ""; workouts = d["workouts"] as? [[String: Any]] ?? []; setRoutines(d["routines"] as? [[String: Any]] ?? [])
        profile = (try? JSONDecoder().decode(Profile.self, from: Data(Self.string(p).utf8))) ?? Profile(); profile.sex = "m"; profile.face = ["build": 2, "skin": 2, "mood": 1, "hair": 1, "hc": 0, "beard": 2, "top": 4, "tc": 3, "bg": 0]; draft = nil; editing = nil; catalog = []; catalogNote = ""; tab = .home
        #if DEBUG
        /* -novice YES: somebody on their first day, with nothing logged, from the first form on. */
        if store.bool(forKey: "novice") { workouts = []; setRoutines([]); profile = Profile(); Diary.shared.open(demo: false); compute(); phase = .hello; return }
        #endif
        compute(); Diary.shared.open(demo: true); phase = .ready
    }
    /// Leaves the demo, or disconnects and deletes everything kept on this phone.
    func leave() async {
        if !demo {
            await Hevy.shared.signOut(); draft = nil; try? FileManager.default.removeItem(at: Self.cache); store.removeObject(forKey: "profile"); store.removeObject(forKey: "hevyCap"); Snapshot.clear(); WidgetCenter.shared.reloadAllTimelines()
        }
        Diary.shared.wipe(); skipRest(); editing = nil; catalog = []; catalogNote = ""; templates = []; demo = false; draft = nil; overview = nil; workouts = []; routines = []; notice = ""; phase = .loading; await launch()
    }

    // MARK: training

    private func saveDraft() { Pager.shared.live(); guard !demo else { return }; if let draft { store.set(try? JSONEncoder().encode(draft), forKey: "draft") } else if phase == .ready { store.removeObject(forKey: "draft") } }
    func window(_ key: String, _ now: Date = .now) -> Overview.Window? { script.decode("windowAt", [key, now.timeIntervalSince1970 * 1000]) }
    func start(_ r: Routine) { folded = false; draft = script.decode("draft", [r.json]) }
    func start(_ d: Draft) { folded = false; draft = d; tab = .train }
    func startEmpty() { folded = false; draft = Draft(title: T("freeName"), start: Date.now.timeIntervalSince1970 * 1000, ex: []) }
    func edit(_ r: Routine?) { editing = script.decode("routineEdit", [r?.json ?? NSNull()]) }
    func make(_ item: CatalogItem) -> Draft.Exercise? { script.decode("added", [item.id, item.title, item.type]) }

    /// Fills the exercise list. Without permission to read Hevy's, it holds what the person already uses.
    func loadCatalog() async {
        func build() { catalog = script.decode("catalog", [Self.string(templates), Self.string(rawRoutines), demo]) ?? [] }
        build(); guard !demo, templates.isEmpty else { return }
        do {
            let data = try await Hevy.shared.list("exercise_templates", max: 20, size: 100)
            guard !demo else { return }
            templates = try JSONSerialization.jsonObject(with: data) as? [[String: Any]] ?? []; catalogNote = ""; build()
        } catch { catalogNote = T((error as? HevyError)?.status == 403 ? "limited" : "catFail") }
    }

    /// nil when saved, otherwise what to tell the person.
    func saveRoutine() async -> String? {
        guard let d = editing else { return nil }
        let title = d.title.trimmingCharacters(in: .whitespacesAndNewlines)
        if title.isEmpty { return T("needName") }; if d.ex.isEmpty { return T("needEx") }
        guard let body = try? JSONSerialization.jsonObject(with: Data(script.string("routineBody", [json(d), title]).utf8)) as? [String: Any], let send = body["send"], let keep = body["keep"] as? [String: Any], let id = keep["id"] as? String else { return T("routineFail") }
        if !demo {
            do { _ = try await Hevy.shared.call(d.raw == nil ? "routines" : "routines/\(id)", method: d.raw == nil ? "POST" : "PUT", body: JSONSerialization.data(withJSONObject: send)) }
            catch let e as HevyError { return e.status == 401 ? T("signedOut") : e.status == 403 ? refused(e, new: d.raw == nil) : e.status == 400 ? T("routineBad", ["m": e.message.isEmpty ? "400" : e.message]) : e.status == 429 ? T("rate") : T("routineFail") }
            catch { return T("routineFail") }
        }
        var list = rawRoutines
        if let i = list.firstIndex(where: { $0["id"] as? String == id }) { list[i] = keep } else { list.insert(keep, at: 0) }
        setRoutines(list); saveCache(); editing = nil; if !demo { Task { await sync() } }
        return nil
    }

    private func refused(_ e: HevyError, new: Bool) -> String {
        guard new, e.message.localizedCaseInsensitiveContains("limit") else { return T("noScope") }
        cap = max(1, routines.count); return T("routineLimit")
    }

    /// Returns false when the set still needs numbers.
    func tick(_ e: Int, _ s: Int) -> Bool {
        guard let ex = draft?.ex[e] else { return false }; let set = ex.sets[s]
        if !set.done, !script.call("ready", [ex.c, set.a, set.b]).toBool() { return false }
        draft?.ex[e].sets[s].done.toggle(); if !set.done { if let won = medals["\(e).\(s)"] { Sound.medal.play(); prize = Won(list: won) } else { Sound.tick.play() }; if ex.rest > 0 { startRest(ex.rest) } }
        Phone.shared.refresh() // your trainer watches each set
        return true
    }
    private func award() {
        guard let draft, draft.ticked > 0 else { if !medals.isEmpty { medals = [:] }; prize = nil; return }
        let new: [String: [Medal]] = script.decode("medals", [json(draft)]) ?? [:]; if new != medals { medals = new }
    }
    /// The best of each kind for the summary: one line per exercise and record.
    var gold: [Medal] {
        let order = medals.keys.sorted { $0.compare($1, options: .numeric) == .orderedAscending }, all = order.flatMap { medals[$0] ?? [] }
        return all.enumerated().filter { i, m in !all[(i + 1)...].contains { $0.title == m.title && $0.key == m.key } }.map(\.element)
    }
    func startRest(_ seconds: Int) { restUntil = .now + Double(seconds); remind() }
    func addRest(_ seconds: Double) { guard let until = restUntil else { return }; let new = until + seconds; if new.timeIntervalSinceNow < 1 { skipRest() } else { restUntil = new; remind() } }
    private func remind() { guard let until = restUntil else { return }; Task { await Pager.shared.rest(at: until) } }
    func skipRest() { restUntil = nil; Pager.shared.cancelRest() }

    /// A yes from Hevy is not enough: the workout has to be in the list afterwards.
    private func landed(_ reply: Data, _ start: Date) async -> String {
        for i in 0..<2 {
            if i > 0 { try? await Task.sleep(for: .seconds(2)) }
            guard let page = try? await Hevy.shared.call("workouts?page=1&pageSize=10") else { return "unsure" }
            let answer = script.string("landed", [String(decoding: reply, as: UTF8.self), String(decoding: page, as: UTF8.self), start.timeIntervalSince1970 * 1000])
            if answer != "no" { return answer }
        }
        return "no"
    }
    /// nil when saved, otherwise what to tell the person.
    func finish(title: String, hidden: Bool, start: Date, end: Date) async -> String? {
        guard let draft, let body = try? JSONSerialization.jsonObject(with: Data(script.string("payload", [json(draft), title, hidden, end.timeIntervalSince1970 * 1000, start.timeIntervalSince1970 * 1000]).utf8)) as? [String: Any], let send = body["send"], let keep = body["keep"] as? [String: Any] else { return T("saveFail") }
        saved = ""
        if !demo {
            do {
                let answer = await landed(try await Hevy.shared.call("workouts", body: JSONSerialization.data(withJSONObject: send)), start), user = await Hevy.shared.username
                if answer == "no" { return T("saveGone") }
                saved = [T(answer == "yes" ? user.isEmpty ? "savedOk" : "savedIn" : "savedMaybe", ["u": user]), hidden ? T("savedMe") : ""].filter { !$0.isEmpty }.joined(separator: " ")
            }
            catch let e as HevyError { return e.status == 401 ? T("signedOut") : e.status == 400 || e.status == 403 ? T("saveBad", ["m": e.message.isEmpty ? "\(e.status)" : e.message]) : e.status == 429 ? T("rate") : T("saveFail") }
            catch { return T("saveFail") }
        }
        let old = overview; workouts.insert(Self.slim(keep), at: 0); workouts.sort { ($0["start_time"] as? String ?? "") > ($1["start_time"] as? String ?? "") }; saveCache(); self.draft = nil; skipRest(); Quests.shared.mark(); compute(); before = old
        return nil
    }
}
