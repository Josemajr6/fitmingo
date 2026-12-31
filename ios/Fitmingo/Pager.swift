import Intents
import SwiftUI
import UserNotifications

/// Every alert is an iPhone notification sent by one of the characters, with their picture. The app draws none of its own.
@MainActor @Observable final class Pager: NSObject, UNUserNotificationCenterDelegate {
    static let shared = Pager()
    /// The switch, and whether meals are logged at all.
    var hungers: Bool { hungry && Model.shared.profile.meals }
    var hungry = !UserDefaults.standard.bool(forKey: "noHungry") { didSet { UserDefaults.standard.set(!hungry, forKey: "noHungry"); plan() } }
    var missions = !UserDefaults.standard.bool(forKey: "noMissions") { didSet { UserDefaults.standard.set(!missions, forKey: "noMissions"); plan() } }
    /// Your trainer's comments. Off means nothing new is written, not only silence.
    var coach = !UserDefaults.standard.bool(forKey: "noCoach") { didSet { UserDefaults.standard.set(!coach, forKey: "noCoach"); Phone.shared.refresh() } }
    var training = !UserDefaults.standard.bool(forKey: "noTraining") { didSet { UserDefaults.standard.set(!training, forKey: "noTraining"); plan(); live() } }
    @ObservationIgnored private var living: Task<Void, Never>?
    @ObservationIgnored private var inside: Task<Void, Never>?
    @ObservationIgnored private var planning: Task<Void, Never>?
    private let center = UNUserNotificationCenter.current()

    func start() { center.delegate = self }
    @discardableResult func ask() async -> Bool { (try? await center.requestAuthorization(options: [.alert, .sound])) == true }
    var blocked: Bool { get async { await center.notificationSettings().authorizationStatus == .denied } }

    /// With the app open they look the same as outside it.
    nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter, willPresent n: UNNotification, withCompletionHandler done: @escaping (UNNotificationPresentationOptions) -> Void) { done([.banner, .list, .sound]) }
    /// Not the async version of this method: iOS would get its answer outside the main thread, and closes the app for it.
    nonisolated func userNotificationCenter(_ center: UNUserNotificationCenter, didReceive r: UNNotificationResponse, withCompletionHandler done: @escaping () -> Void) {
        let id = r.notification.request.identifier
        DispatchQueue.main.async { MainActor.assumeIsolated { Pager.open(id) }; done() }
    }
    private static func open(_ id: String) {
        if id.hasPrefix("chat_") { Phone.shared.wanted = String(id.dropFirst(5)); Model.shared.tab = .quest; return }
        Model.shared.tab = id == "hungry" ? .food : ["mission", "quest"].contains(id) ? .quest : id.hasPrefix("w_") || id == "week" ? .home : .train; if id == "live" || id == "rest" { Model.shared.folded = false }
    }

    func rest(at date: Date) async {
        inside?.cancel()
        if await ask() { if date.timeIntervalSinceNow > 1 { await add("rest", from: "tito", text: T("restDone") + ". " + T("restNext"), at: date) }; return }
        /* Without permission only the sound is left, while the app is open. */
        inside = Task { try? await Task.sleep(for: .seconds(max(0, date.timeIntervalSinceNow))); if !Task.isCancelled { Sound.rest.play() } }
    }
    /// A new message in the chats. Without permission there is only the number on the tab.
    func chat(_ m: Phone.Message) async {
        guard await center.notificationSettings().authorizationStatus == .authorized else { return }; await add("chat_" + m.from, from: m.from, text: m.text, at: .now)
    }
    func cancelRest() { inside?.cancel(); center.removePendingNotificationRequests(withIdentifiers: ["rest"]) }
    private func line(_ key: String, _ values: [String: Any] = [:]) -> String { Model.shared.script.string("line", [key, Double.random(in: 0..<1000), values]) }
    private func add(_ id: String, from who: String, title: String = "", text: String, at date: Date) async {
        #if DEBUG
        let date = UserDefaults.standard.bool(forKey: "soon") ? Date.now + (id.hasPrefix("w_") && !id.hasSuffix("1") ? 600 : id == "w_open1" ? 18 : id == "w_gone1" ? 24 : 12) : date // -soon YES: every notification at once, to try them
        #endif
        let c = UNMutableNotificationContent(), p = Phone.shared.person(who), name = p?.name ?? "Fitmingo"
        c.title = name; c.subtitle = title; c.body = text; c.threadIdentifier = who
        if id.hasPrefix("w_gone") { c.interruptionLevel = .passive } // it runs out at midnight: waiting on the lock screen, without lighting it up
        c.sound = Sound.on && !id.hasPrefix("w_gone") ? UNNotificationSound(named: .init((id == "rest" ? "rest" : "message") + ".caf")) : nil
        let wait = max(1, date.timeIntervalSinceNow), content = portrait(c, who, p)
        try? await center.add(UNNotificationRequest(identifier: id, content: content, trigger: UNTimeIntervalNotificationTrigger(timeInterval: wait, repeats: false)))
    }
    /// The way iOS shows who writes: their picture in front, our icon small in its corner.
    private func portrait(_ c: UNMutableNotificationContent, _ who: String, _ p: Phone.Person?) -> UNNotificationContent {
        guard let p, let data = Model.shared.avatar(p.face, size: 400).pngData() else { return c }
        let image = INImage(imageData: data), sender = INPerson(personHandle: INPersonHandle(value: who, type: .unknown), nameComponents: nil, displayName: p.name, image: image, contactIdentifier: nil, customIdentifier: who)
        let intent = INSendMessageIntent(recipients: nil, outgoingMessageType: .outgoingMessageText, content: c.body, speakableGroupName: nil, conversationIdentifier: who, serviceName: nil, sender: sender, attachments: nil)
        intent.setImage(image, forParameterNamed: \.sender)
        return (try? c.updating(from: intent)) ?? c
    }

    /// An hour without touching the workout under way.
    func live() {
        living?.cancel()
        living = Task {
            try? await Task.sleep(for: .seconds(1)); guard !Task.isCancelled else { return }
            center.removePendingNotificationRequests(withIdentifiers: ["live"])
            let model = Model.shared; guard training, let d = model.draft, await center.notificationSettings().authorizationStatus == .authorized, !Task.isCancelled else { return }
            let since = Date(timeIntervalSince1970: d.start / 1000).formatted(Date.FormatStyle(date: .omitted, time: .shortened).locale(Locale(identifier: model.spanish ? "es_ES" : "en_GB")))
            await add("live", from: "desk", title: d.title, text: T("p_live", ["h": since]), at: .now + 3600)
        }
    }

    /// Sets the hunger and mission reminders again from what is known now. Never asks for permission.
    func plan() {
        Phone.shared.refresh()
        planning?.cancel()
        planning = Task {
            let old = await center.pendingNotificationRequests().map(\.identifier).filter { !["rest", "live"].contains($0) && !$0.hasPrefix("chat_") }; guard !Task.isCancelled else { return }
            center.removePendingNotificationRequests(withIdentifiers: old)
            let model = Model.shared
            #if DEBUG
            let real = !model.demo || UserDefaults.standard.bool(forKey: "soon")
            #else
            let real = !model.demo
            #endif
            guard real, model.phase == .ready, await center.notificationSettings().authorizationStatus == .authorized, !Task.isCancelled else { return }
            if hungers, let last = Diary.shared.last {
                let at = Date(timeIntervalSince1970: model.script.call("remindAt", [last.timeIntervalSince1970 * 1000]).toDouble() / 1000)
                if at > .now { await add("hungry", from: "gran", text: T("p_hungry" + (model.profile.sex == "f" ? "f" : "")), at: at) }
            }
            /* The daily window, a week ahead. Training today, or a workout under way, takes today's away. */
            if training {
                struct Note: Decodable { var id: String, kind: String, at: Double, text: String }
                for n in (model.script.decode("windowPlan", [Date.now.timeIntervalSince1970 * 1000, model.draft != nil]) as [Note]?) ?? [] {
                    guard !Task.isCancelled else { return }; await add(n.id, from: "tito", text: n.text, at: Date(timeIntervalSince1970: n.at / 1000))
                }
            }
            /* Monday at ten the week's verdict is ready. */
            if coach, !Task.isCancelled, model.overview?.status != "new", let at = Calendar.current.nextDate(after: .now, matching: DateComponents(hour: 10, minute: 0, weekday: 2), matchingPolicy: .nextTime) {
                await add("week", from: model.script.string("trainer", [at.timeIntervalSince1970 * 1000]), text: T("p_week"), at: at)
            }
            /* The trainer: the evening before the last day, or the next one if a mission waits to be accepted. */
            var asked = false // one reminder about missions, not two
            if missions, !Task.isCancelled, let q = Quests.shared.board?.card, q.phase == "on" || q.phase == "offer" {
                let c = Calendar.current, day = q.phase == "on" ? Date(timeIntervalSince1970: q.until / 1000 - 86400) : c.date(byAdding: .day, value: 1, to: .now) ?? .now
                if let at = c.date(bySettingHour: 18, minute: 30, second: 0, of: day), at > .now { asked = true; await add("quest", from: q.coach, title: q.title, text: q.nudge, at: at) }
            }
            if missions, !asked, !Task.isCancelled, let m = model.overview?.missions.first(where: { !$0.done }), let at = Calendar.current.nextDate(after: .now, matching: DateComponents(hour: 11, weekday: 7), matchingPolicy: .nextTime), Calendar(identifier: .iso8601).isDate(at, equalTo: .now, toGranularity: .weekOfYear) {
                await add("mission", from: "boss", title: T("mission"), text: line("n_mission", ["m": m.title]), at: at)
            }
        }
    }
}
