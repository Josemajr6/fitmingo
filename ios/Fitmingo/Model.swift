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
    struct Entry: Codable, Hashable { var type: String, prev: String, a: String, b: String, done: Bool, raw: String? = nil
        /// Written by the person, and not just what the app proposes.
        var own: Bool? = nil
    }
    struct Exercise: Codable, Hashable { var title: String, id: String, sup: Int?, rest: Int, c: Bool, sets: [Entry], only: String? = nil, note: String? = nil, pinned: [String]? = nil, raw: String? = nil }
    var title: String, start: Double, ex: [Exercise], raw: String? = nil, desc: String? = nil
    /// Only for a past workout being edited: how long it was, and whether it is private once that is known.
    var mins: Int? = nil, hidden: Bool? = nil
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
struct Share: Decodable, Hashable { var key: String, title: String, value: Double, text: String? = nil }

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
    /// Hevy's id for it.
    @ObservationIgnored var fresh = ""
    var notice = ""
    var reelKind = "char"
    var syncing = false
    /// Goes up when a past workout changes, so the lists that show it are drawn again.
    private(set) var stamp = 0
    /// The person went to Hevy to delete something.
    @ObservationIgnored private var away = false
    @ObservationIgnored private var synced = Date.distantPast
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
    /// Hevy's exercises, as id and title, and how many of the person's are not among them.
    @ObservationIgnored private var index: [[String: Any]] = []
    @ObservationIgnored private var unnamed = 0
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
            index = d["index"] as? [[String: Any]] ?? []; unnamed = d["unnamed"] as? Int ?? 0
            let kept = d["routines"] as? [[String: Any]] ?? []; workouts = tidy(d["workouts"] as? [[String: Any]] ?? [], kept).0; setRoutines(kept)
            draft = store.data(forKey: "draft").flatMap { try? JSONDecoder().decode(Draft.self, from: $0) }
            arrive(); let age = Date.now.timeIntervalSince1970 - (d["at"] as? Double ?? 0); synced = .now - age; if age > 600 { await sync() }
        } else { phase = .loading; await sync() }
    }
    private func arrive() { Diary.shared.open(demo: false); if profile.bw > 0 { compute(); phase = .ready } else { phase = .hello } }

    func sync() async {
        guard !demo, !syncing else { return }
        syncing = true; defer { syncing = false }
        do {
            let limit = ISO8601DateFormatter().string(from: .now - 175 * 86400)
            let w = try await Hevy.shared.list("workouts", max: 30) { $0.allSatisfy { ($0["start_time"] as? String ?? "") < limit } }
            let r = try await Hevy.shared.list("routines", max: 10); await askPlan()
            guard !demo, await Hevy.shared.connected else { return }
            let past = (try JSONSerialization.jsonObject(with: w) as? [[String: Any]] ?? []).map(Self.slim), mine = try JSONSerialization.jsonObject(with: r) as? [[String: Any]] ?? []
            var (named, missing) = tidy(past, mine)
            if missing > unnamed || index.isEmpty && missing > 0, let data = try? await Hevy.shared.list("exercise_templates", max: 20, size: 100), let all = try? JSONSerialization.jsonObject(with: data) as? [[String: Any]] {
                index = all.map { $0.filter { ["id", "title"].contains($0.key) } }; (named, missing) = tidy(past, mine); unnamed = missing
            }
            guard !demo, await Hevy.shared.connected else { return }
            workouts = named; setRoutines(mine); synced = .now; stamp += 1; saveCache(); notice = ""; arrive()
        } catch let e as HevyError {
            if e.status == 401 { forget(); overview = nil; notice = T("signedOut"); phase = .landing }
            else if overview != nil { notice = T(e.status == -1 ? "offline" : e.status == 429 ? "rate" : "stale") }
            else { phase = .failed(T(e.status == 429 ? "rate" : "loadFail")) }
        } catch { if overview == nil { phase = .failed(T("loadFail")) } }
    }
    /// Gives every exercise the title that goes with its id. entitle in bridge.js says why.
    private func tidy(_ past: [[String: Any]], _ routines: [[String: Any]]) -> ([[String: Any]], Int) {
        let got = (try? JSONSerialization.jsonObject(with: Data(script.string("entitle", [Self.string(past), Self.string(routines), Self.string(index)]).utf8))) as? [String: Any]
        return (got?["workouts"] as? [[String: Any]] ?? past, got?["missing"] as? Int ?? 0)
    }
    /// One of the characters, also before signing in.
    func cast(_ key: String) -> Phone.Person? { let all: [Phone.Person]? = script.decode("people"); return all?.first { $0.key == key } }
    /// Hevy no longer gives access: its data cannot stay on this phone.
    private func forget() {
        try? FileManager.default.removeItem(at: Self.cache); store.removeObject(forKey: "hevyPaid"); workouts = []; index = []; unnamed = 0; setRoutines([])
        Snapshot.clear(); WidgetCenter.shared.reloadAllTimelines()
    }
    /// Back in the app: what changed in Hevy meanwhile shows here too.
    func back() async { if away || synced.timeIntervalSinceNow < -600 { away = false; await sync() } }
    private static func slim(_ w: [String: Any]) -> [String: Any] {
        var out = w.filter { ["id", "title", "start_time", "end_time"].contains($0.key) }
        out["exercises"] = (w["exercises"] as? [[String: Any]] ?? []).map { e in ["title": e["title"] ?? "", "exercise_template_id": e["exercise_template_id"] ?? "", "sets": e["sets"] ?? []] }
        return out
    }
    @ObservationIgnored private var rawRoutines: [[String: Any]] = []
    /// What Hevy says about the person's plan. `full` and `plan` in bridge.js say what each word means.
    private var paid: String { get { store.string(forKey: "hevyPaid") ?? "" } set { store.set(newValue, forKey: "hevyPaid"); script.call("plan", [newValue, demo]) } }
    /// True only when Hevy says so, and in the demo.
    var pays: Bool { script.call("pays", []).toBool() }
    private var routinesFull: Bool { !demo && script.call("full", [routines.count, paid]).toBool() }
    /// Is there room for one more routine? Before saying no it asks Hevy again, in case the plan has changed.
    func room() async -> Bool { if routinesFull { await askPlan() }; return !routinesFull }
    /// Without permission to read the profile nothing is known; with no connection the last answer stays.
    private func askPlan() async {
        struct Info: Decodable { struct User: Decodable { var is_pro: Bool? }; var data: User?, is_pro: Bool? }
        do { let got = try JSONDecoder().decode(Info.self, from: try await Hevy.shared.call("user/info")), pro = got.data?.is_pro ?? got.is_pro; paid = pro.map { $0 ? "pro" : "free" } ?? "" }
        catch { if (error as? HevyError)?.status == 403 { paid = "" } }
    }
    private func setRoutines(_ list: [[String: Any]]) {
        rawRoutines = list; script.call("plan", [paid, demo])
        routines = list.enumerated().map { i, r in Routine(id: r["id"] as? String ?? "\(i)", title: r["title"] as? String ?? "", names: (r["exercises"] as? [[String: Any]] ?? []).map { about($0["title"] as? String ?? "").name }, titles: (r["exercises"] as? [[String: Any]] ?? []).map { $0["title"] as? String ?? "" }, json: Self.string(r)) }
    }
    static func string(_ value: Any) -> String { (try? JSONSerialization.data(withJSONObject: value)).map { String(decoding: $0, as: UTF8.self) } ?? "null" }
    private func saveCache() {
        guard !demo, let data = try? JSONSerialization.data(withJSONObject: ["at": Date.now.timeIntervalSince1970, "workouts": workouts, "routines": rawRoutines, "index": index, "unnamed": unnamed]) else { return }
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
            await Hevy.shared.signOut(); draft = nil; try? FileManager.default.removeItem(at: Self.cache); store.removeObject(forKey: "profile"); store.removeObject(forKey: "hevyPaid"); Snapshot.clear(); WidgetCenter.shared.reloadAllTimelines()
        }
        Diary.shared.wipe(); skipRest(); editing = nil; catalog = []; catalogNote = ""; templates = []; index = []; unnamed = 0; demo = false; draft = nil; overview = nil; workouts = []; routines = []; notice = ""; phase = .loading; await launch()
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
        let problem = await store(d); if problem == nil { editing = nil }; return problem
    }
    private func store(_ d: Draft) async -> String? {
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
        setRoutines(list); saveCache(); if !demo { Task { await sync() } }
        return nil
    }

    private func refused(_ e: HevyError, new: Bool) -> String {
        guard new, e.message.localizedCaseInsensitiveContains("limit") else { return T("noScope") }
        paid = "free"; return T("routineLimit")
    }

    // MARK: what can be done with a past workout or a routine

    /// The workout as Hevy keeps it, notes included. This phone only keeps the short version.
    private func whole(_ id: String) async throws -> String {
        let kept = workouts.first { $0["id"] as? String == id }
        if demo { return Self.string(kept ?? [:]) }
        let got = try JSONSerialization.jsonObject(with: try await Hevy.shared.call("workouts/\(id)")) as? [String: Any] ?? [:]
        return script.string("named", [Self.string(got["workout"] as? [String: Any] ?? got)])
    }
    private func why(_ error: Error) -> String { let s = (error as? HevyError)?.status; return T(s == 401 ? "signedOut" : s == 404 ? "fixGone" : s == 429 ? "rate" : s == -1 ? "offline" : "fixLoad") }
    func shareText(workout id: String) -> String { workouts.first { $0["id"] as? String == id }.map { script.string("shareText", [Self.string($0), true]) } ?? "" }
    func shareText(_ r: Routine) -> String { script.string("shareText", [r.json, false]) }
    /// Opens the routine editor with what was done in that workout.
    func asRoutine(_ id: String) async -> String? {
        do { let json = try await whole(id); if draft != nil { folded = true }; editing = script.decode("fork", [json, ""]); tab = .train; return nil } catch { return why(error) }
    }
    func again(_ id: String) async -> String? {
        do { guard let d: Draft = script.decode("again", [try await whole(id)]) else { return T("fixLoad") }; skipRest(); start(d); return nil } catch { return why(error) }
    }
    func past(_ id: String) async -> (Draft?, String?) {
        do { let d: Draft? = script.decode("workoutEdit", [try await whole(id)]); return (d, d == nil ? T("fixLoad") : nil) } catch { return (nil, why(error)) }
    }
    /// nil when saved, otherwise what to tell the person.
    func savePast(_ d: Draft) async -> String? {
        let name = d.title.trimmingCharacters(in: .whitespacesAndNewlines); guard let hidden = demo ? true : d.hidden else { return T("visWhy") }
        guard let body = try? JSONSerialization.jsonObject(with: Data(script.string("workoutBody", [json(d), name.isEmpty ? T("freeName") : name, hidden, d.start, d.mins ?? 1]).utf8)) as? [String: Any], let send = body["send"], let keep = body["keep"] as? [String: Any], let id = keep["id"] as? String else { return T("fixFail") }
        if (keep["exercises"] as? [Any])?.isEmpty != false { return T("needEx") }
        if !demo {
            do { _ = try await Hevy.shared.call("workouts/\(id)", method: "PUT", body: JSONSerialization.data(withJSONObject: send)) }
            catch let e as HevyError { return e.status == 401 ? T("signedOut") : e.status == 404 ? T("fixGone") : e.status == 400 || e.status == 403 ? T("saveBad", ["m": e.message.isEmpty ? "\(e.status)" : e.message]) : e.status == 429 ? T("rate") : T("fixFail") }
            catch { return T("fixFail") }
        }
        if let i = workouts.firstIndex(where: { $0["id"] as? String == id }) { workouts[i] = Self.slim(keep) }
        workouts.sort { ($0["start_time"] as? String ?? "") > ($1["start_time"] as? String ?? "") }; stamp += 1; saveCache(); compute(); return nil
    }
    /// A second routine like this one, saved in Hevy.
    func duplicate(_ r: Routine) async -> String? {
        guard let d: Draft = script.decode("fork", [r.json, T("copyOf", ["t": r.title])]) else { return T("routineFail") }
        return await store(d)
    }
    /// Hevy has no way for other apps to delete, so the person does it there. Only the demo deletes here.
    func deleteInDemo(workout id: String) { guard demo else { return }; workouts.removeAll { $0["id"] as? String == id }; stamp += 1; compute() }
    func deleteInDemo(_ r: Routine) { guard demo else { return }; setRoutines(rawRoutines.filter { Self.string($0) != r.json }) }
    /// `kind` is "workout" or "routine". place in bridge.js says why it goes to that very one.
    func openHevy(_ kind: String, _ id: String) {
        away = true
        Task { guard let url = URL(string: script.string("place", [kind, id, await Hevy.shared.username])) else { return }; await UIApplication.shared.open(url) }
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
    private struct Held: Decodable { var id = "", text = "" }
    private func landed(_ reply: Data, _ start: Date, _ sent: String) async -> (is: String, held: Held) {
        for i in 0..<2 {
            if i > 0 { try? await Task.sleep(for: .seconds(2)) }
            guard let page = try? await Hevy.shared.call("workouts?page=1&pageSize=10") else { return ("unsure", Held()) }
            let answer = script.string("landed", [String(decoding: reply, as: UTF8.self), String(decoding: page, as: UTF8.self), start.timeIntervalSince1970 * 1000])
            if answer != "no" { return (answer, script.decode("held", [String(decoding: reply, as: UTF8.self), String(decoding: page, as: UTF8.self), start.timeIntervalSince1970 * 1000, sent]) ?? Held()) }
        }
        return ("no", Held())
    }
    /// nil when saved, otherwise what to tell the person.
    func finish(title: String, hidden: Bool, start: Date, end: Date) async -> String? {
        guard let draft, let body = try? JSONSerialization.jsonObject(with: Data(script.string("payload", [json(draft), title, hidden, end.timeIntervalSince1970 * 1000, start.timeIntervalSince1970 * 1000]).utf8)) as? [String: Any], let send = body["send"], var keep = body["keep"] as? [String: Any] else { return T("saveFail") }
        saved = ""
        if !demo {
            do {
                let reply = try await Hevy.shared.call("workouts", body: JSONSerialization.data(withJSONObject: send)), (answer, held) = await landed(reply, start, Self.string(keep)), id = held.id.isEmpty ? script.string("idOf", [String(decoding: reply, as: UTF8.self)]) : held.id, user = await Hevy.shared.username
                fresh = id; if !id.isEmpty { keep["id"] = id }
                if answer == "no" { return T("saveGone") }
                saved = [T(answer == "yes" ? user.isEmpty ? "savedOk" : "savedIn" : "savedMaybe", ["u": user]), held.text, hidden ? T("savedMe") : ""].filter { !$0.isEmpty }.joined(separator: " ")
            }
            catch let e as HevyError { return e.status == 401 ? T("signedOut") : e.status == 400 || e.status == 403 ? T("saveBad", ["m": e.message.isEmpty ? "\(e.status)" : e.message]) : e.status == 429 ? T("rate") : T("saveFail") }
            catch { return T("saveFail") }
        }
        let old = overview; workouts.insert(Self.slim(keep), at: 0); workouts.sort { ($0["start_time"] as? String ?? "") > ($1["start_time"] as? String ?? "") }; saveCache(); self.draft = nil; skipRest(); Quests.shared.mark(); compute(); before = old
        return nil
    }
}
