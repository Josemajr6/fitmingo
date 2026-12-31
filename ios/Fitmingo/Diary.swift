import Foundation
import Observation

struct Meal: Codable, Identifiable, Hashable { var id = UUID(), at = Date.now, name = "", kcal = 0, protein = 0, carbs = 0, fat = 0, grams: Int? = nil }
struct FoodItem: Decodable, Identifiable, Hashable {
    var id: Int, name: String, kcal: Double, protein: Double, carbs: Double, fat: Double, grams: Int, treat: Bool?
    func meal(_ g: Int) -> Meal { let k = Double(g) / 100, r = { (v: Double) in Int((v * k).rounded()) }; return Meal(name: name, kcal: r(kcal), protein: r(protein), carbs: r(carbs), fat: r(fat), grams: g) }
}
/// The answers behind the daily target.
struct Plan: Codable, Equatable { var goal = "keep", fast = false, job = 0, age = 30, cm = 175 }
struct Target: Decodable { var kcal: Int, protein: Int, carbs: Int, fat: Int, live: Int, train: Int, change: Int, held: Bool }

/// Meals and target. Kept only on this phone.
@MainActor @Observable final class Diary {
    static let shared = Diary()
    private(set) var meals: [Meal] = []
    private(set) var plan: Plan?
    var minor: Bool { plan.map { $0.age < 18 } ?? false }
    var hours = 0.0
    @ObservationIgnored private var demo = false
    private struct Saved: Codable { var meals: [Meal], plan: Plan? }
    private static let file = URL.applicationSupportDirectory.appending(path: "food.json")
    private var script: Script { Model.shared.script }

    func open(demo: Bool) {
        self.demo = demo; Phone.shared.open(demo: demo); Quests.shared.open(demo: demo)
        if demo { plan = Plan(goal: "gain", fast: false, job: 0, age: 29, cm: 181); meals = sample() }
        else { let s = (try? Data(contentsOf: Self.file)).flatMap { try? JSONDecoder().decode(Saved.self, from: $0) }; meals = s?.meals ?? []; plan = s?.plan }
        Pager.shared.plan()
    }
    func wipe() { Phone.shared.wipe(); Quests.shared.wipe(); if !demo { try? FileManager.default.removeItem(at: Self.file) }; meals = []; plan = nil; demo = false; Pager.shared.plan() }
    private func save() {
        if !demo, let data = try? JSONEncoder().encode(Saved(meals: meals, plan: plan)) {
            try? FileManager.default.createDirectory(at: .applicationSupportDirectory, withIntermediateDirectories: true)
            try? data.write(to: Self.file, options: [.atomic, .completeFileProtectionUntilFirstUserAuthentication])
        }
        Pager.shared.plan()
    }

    func put(_ list: [Meal]) { for m in list { if let i = meals.firstIndex(where: { $0.id == m.id }) { meals[i] = m } else { meals.append(m) } }; meals.sort { $0.at < $1.at }; save() }
    func remove(_ m: Meal) { meals.removeAll { $0.id == m.id }; save() }
    func set(_ p: Plan) { plan = p; save() }

    func day(_ d: Date) -> [Meal] { meals.filter { Calendar.current.isDate($0.at, inSameDayAs: d) } }
    /// The last different things eaten, newest first.
    var recent: [Meal] { var seen = Set<String>(); return Array(meals.reversed().filter { seen.insert($0.name).inserted }.prefix(8)) }
    var last: Date? { meals.last { $0.at <= .now }?.at }
    var target: Target? { plan.flatMap(target(for:)) }
    func target(for p: Plan) -> Target? {
        let who = Model.shared.profile
        let d: [String: Any] = ["sex": who.sex ?? "m", "kg": who.bw, "age": p.age, "cm": p.cm, "goal": p.goal, "fast": p.fast, "job": p.job]
        return script.decode("target", [Model.string(d), hours])
    }
    /// Where the weight is heading: the last week's full days against what the body burns.
    var balance: String {
        guard let t = target else { return "cal_plan" }
        let days = (1...7).compactMap { Calendar.current.date(byAdding: .day, value: -$0, to: .now) }.map(day).filter { $0.count > 1 }
        guard days.count >= 3 else { return "cal_few" }
        let eaten = Double(days.joined().reduce(0) { $0 + $1.kcal }) / Double(days.count), burnt = Double(t.live + t.train)
        return eaten > burnt * 1.05 ? "cal_gain" : eaten < burnt * 0.95 ? "cal_lose" : "cal_keep"
    }
    /// 0 fine, 1 hungry, 2 starving.
    func hunger(_ now: Date = .now) -> Int {
        guard Pager.shared.hungers, let last else { return 0 }
        return Int(script.call("hunger", [last.timeIntervalSince1970 * 1000, now.timeIntervalSince1970 * 1000]).toInt32())
    }
    func hungerText(_ level: Int) -> String { T("hungry\(level)" + (Model.shared.profile.sex == "f" ? "f" : "")) }

    private func sample() -> [Meal] {
        let list: [FoodItem] = script.decode("foods", [""]) ?? [], es = Model.shared.spanish, cal = Calendar.current
        func food(_ a: String, _ b: String, _ g: Int, _ t: Date) -> Meal? { guard var m = list.first(where: { $0.name == (es ? a : b) })?.meal(g) else { return nil }; m.at = t; return m }
        var out: [Meal?] = []
        for d in 1...6 {
            guard let day = cal.date(byAdding: .day, value: -d, to: .now) else { continue }
            let at = { (h: Int) in cal.date(bySettingHour: h, minute: 10 + d * 3, second: 0, of: day) ?? day }, k = 100 + [18, 0, 30, -22, 12, 5][d - 1]
            out += [food("Copos de avena", "Rolled oats", k, at(8)), food("Leche entera", "Whole milk", 3 * k, at(8)), food("Plátano", "Banana", 120, at(8)), food("Pasta cocida", "Pasta, cooked", 3 * k, at(14)), food("Pechuga de pollo a la plancha", "Grilled chicken breast", 2 * k, at(14)), food("Yogur griego", "Greek yogurt, whole", 2 * k, at(18)), food("Almendras", "Almonds", 40, at(18)), food("Arroz blanco cocido", "White rice, cooked", 3 * k, at(21)), food("Huevo frito", "Fried egg", 150, at(21)), food("Aguacate", "Avocado", 100, at(21))]
        }
        let late = Date.now - 7 * 3600, early = late - 3 * 3600 // a breakfast and a lunch: hungry again by now
        out += [food("Copos de avena", "Rolled oats", 80, early), food("Leche entera", "Whole milk", 250, early), food("Plátano", "Banana", 120, early), food("Arroz blanco cocido", "White rice, cooked", 250, late), food("Pechuga de pollo a la plancha", "Grilled chicken breast", 180, late)]
        return out.compactMap { $0 }.sorted { $0.at < $1.at }
    }
}
