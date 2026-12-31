import SwiftUI

/// The character's phone. inbox.js writes the messages from the log; here we only keep what was read and answered.
@MainActor @Observable final class Phone {
    static let shared = Phone()
    struct Person: Decodable, Identifiable { var key: String, name: String, face: FaceParts?, color: String, about: String; var id: String { key }; @MainActor var tint: Color { Color(hex: color) } }
    struct Message: Decodable, Identifiable, Equatable { var id: String, from: String, t: Double, text: String, action: String, share: Bool?, replies: [String], retorts: [String]; var date: Date { Date(timeIntervalSince1970: t / 1000) } }
    struct Mood: Decodable, Identifiable { var key: String, text: String, icon: String, mood: Int; var id: String { key } }
    private struct Kept: Codable { var seen: Set<String> = [], told: Set<String> = [], answers: [String: Int] = [:], times: [String: Double]?, said: String?, joined: Double?, shown: [String]? }

    private(set) var people: [Person] = []
    private(set) var messages: [Message] = []
    private(set) var moods: [Mood] = []
    /// What your trainer has to say on the whole screen now, from moment.js.
    private(set) var moment: Moment?
    /// The message whose answer is still being typed.
    private(set) var typing: String?
    /// Messages screens on show. They are light, so the clock above turns dark.
    var lit = 0
    /// Set to open someone's messages.
    var wanted: String?
    private var kept = Kept()
    @ObservationIgnored private var demo = false
    @ObservationIgnored private var fresh = false

    func open(demo: Bool) {
        self.demo = demo; messages = []; moment = nil; typing = nil
        let old = demo ? nil : UserDefaults.standard.data(forKey: "phone").flatMap { try? JSONDecoder().decode(Kept.self, from: $0) }
        kept = old ?? Kept(); fresh = old == nil
        /* The day they joined: from there on people write little by little, and never about what came before. */
        if !demo, kept.joined == nil { kept.joined = Date.now.timeIntervalSince1970 * 1000; kept.said = nil }
    }
    func wipe() { if !demo { UserDefaults.standard.removeObject(forKey: "phone") }; messages = []; moods = []; moment = nil; kept = Kept(); fresh = true; demo = false; typing = nil; wanted = nil }
    private func save() { if !demo { UserDefaults.standard.set(try? JSONEncoder().encode(kept), forKey: "phone") } }

    func refresh() {
        let model = Model.shared, now = Date.now.timeIntervalSince1970 * 1000, meal = !model.profile.meals ? 0 : (Diary.shared.last?.timeIntervalSince1970 ?? 0) * 1000
        people = model.script.decode("people") ?? []
        guard model.overview != nil else { return }
        Quests.shared.refresh()
        if Pager.shared.coach { kept.said = model.script.string("tell", [kept.said ?? "", now, model.draft.map { json($0) } ?? "", kept.joined ?? 0]) }
        messages = model.script.decode("inbox", [now, meal, Pager.shared.hungers, Pager.shared.missions, kept.said ?? "", kept.joined ?? 0]) ?? []
        moods = model.script.decode("moods", [now, Diary.shared.hunger(), meal, model.profile.sex ?? "m"]) ?? []
        if fresh, !messages.isEmpty { fresh = false; kept.seen = Set(messages.filter { $0.t < now - 2 * 864e5 }.map(\.id)); kept.told = kept.seen }
        let ids = Set(messages.map(\.id)); if !ids.isEmpty { kept.seen.formIntersection(ids); kept.told.formIntersection(ids); kept.answers = kept.answers.filter { ids.contains($0.key) }; kept.times = kept.times?.filter { ids.contains($0.key) } }
        moment = model.draft == nil && Pager.shared.coach ? model.script.decode("moment", [kept.said ?? "", now, json(kept.shown ?? []), demo]) : nil
        save(); announce()
    }
    /// Shown once. Two in a row would be one too many, so the first one also counts for that week's.
    func dismiss(_ m: Moment) {
        kept.shown = Array(((kept.shown ?? []) + [m.id] + (m.kind == "first" ? messages.filter { $0.id.hasPrefix("k") }.map(\.id) : [])).suffix(20))
        kept.seen.insert(m.id); kept.told.insert(m.id); moment = nil; save()
    }
    /// Sends the newest message nobody has been told about, once, as an iPhone notification.
    private func announce() {
        /* Mid-workout, only what is about it. */
        let model = Model.shared, new = messages.filter { !kept.told.contains($0.id) && !kept.seen.contains($0.id) && model.script.call("rings", [$0.id, model.draft != nil]).toBool() }
        #if DEBUG
        let quiet = demo && !UserDefaults.standard.bool(forKey: "soon")
        #else
        let quiet = demo
        #endif
        guard !quiet, model.phase == .ready, lit == 0, let m = new.last else { return }
        kept.told.formUnion(new.map(\.id)); save(); Task { await Pager.shared.chat(m) }
    }
    func person(_ key: String) -> Person? { people.first { $0.key == key } }
    func thread(_ key: String) -> [Message] { messages.filter { $0.from == key } }
    func isNew(_ m: Message) -> Bool { !kept.seen.contains(m.id) }
    /// What your trainer has said so far, as coach.js keeps it.
    var said: String { kept.said ?? "" }
    var unread: Int { messages.filter(isNew).count }
    var newest: Message? { messages.last(where: isNew) ?? messages.last }
    func read(_ key: String) { let new = thread(key).map(\.id).filter { !kept.seen.contains($0) }; if !new.isEmpty { kept.seen.formUnion(new); kept.told.formUnion(new); save() } }
    func answer(_ m: Message) -> Int? { kept.answers[m.id].flatMap { m.replies.indices.contains($0) ? $0 : nil } }
    /// A chat in order. An answer goes where it was sent, never in between older messages.
    struct Line: Identifiable { var m: Message, mine: Bool, t: Double; var id: String { (mine ? "r_" : "") + m.id }; var date: Date { Date(timeIntervalSince1970: t / 1000) } }
    func lines(_ key: String) -> [Line] {
        let list = thread(key)
        return (list.map { Line(m: $0, mine: false, t: $0.t) } + list.filter { answer($0) != nil }.map { Line(m: $0, mine: true, t: kept.times?[$0.id] ?? $0.t + 1) }).sorted { $0.t < $1.t }
    }
    func reply(_ m: Message, _ i: Int) {
        guard kept.answers[m.id] == nil else { return }
        withAnimation(.snappy) { kept.answers[m.id] = i; kept.times = (kept.times ?? [:]).merging([m.id: Date.now.timeIntervalSince1970 * 1000]) { $1 }; typing = m.id }; save(); Sound.reply.play()
        Task { try? await Task.sleep(for: .seconds(1.3)); if typing == m.id { withAnimation(.snappy) { typing = nil }; Sound.message.play() } }
    }
}

/// When a message was sent, the way a phone says it.
@MainActor private func sent(_ d: Date, clock: Bool = true) -> String {
    let c = Calendar.current, l = Locale(identifier: Model.shared.spanish ? "es_ES" : "en_GB")
    if c.isDateInToday(d) { return clock ? d.formatted(Date.FormatStyle(date: .omitted, time: .shortened).locale(l)) : T("today") }
    if c.isDateInYesterday(d) { return T("yesterday") }
    if let n = c.dateComponents([.day], from: c.startOfDay(for: d), to: c.startOfDay(for: .now)).day, n < 7 { let w = d.formatted(Date.FormatStyle().weekday(.wide).locale(l)); return w.prefix(1).uppercased() + w.dropFirst() }
    return d.formatted(Date.FormatStyle().day().month(.abbreviated).locale(l))
}

/// The messages app is the one light screen: white bars, square bubbles, indigo ink.
private extension Color {
    static let chatBar = Color(hex: 0xf5f4f8), chat = Color(hex: 0xe4e3e9), chatInk = Color(hex: 0x1c1b22), chatSoft = Color(hex: 0x5f5d69)
    static let indigo2 = Color(hex: 0x3a39a3), send = Color(hex: 0x2430a8), mine = Color(hex: 0xc5caf2)
}

/// Our own doodles behind the chat.
private struct Doodles: View {
    private static let path = Path(svgPath("M16 30L16 50M24 24L24 56M24 40L56 40M56 24L56 56M64 30L64 50M108 26L140 26L136 66L112 66ZM106 26L142 26M114 26L116 16L132 16L134 26M42 96C52 96 60 112 60 122C60 132 52 138 42 138C32 138 24 132 24 122C24 112 32 96 42 96ZM104 92L92 112L102 112L96 130L112 106L102 106ZM146 160L150 122M150 122C140 114 130 116 126 124M150 122C152 110 144 104 136 104M150 122C160 114 170 116 174 124M150 122C150 110 158 104 166 106M84 158C74 150 70 144 76 140C80 138 84 142 84 144C84 142 88 138 92 140C98 144 94 150 84 158Z"))
    var body: some View {
        SwiftUI.Canvas { c, size in
            for (row, y) in stride(from: 0, to: size.height, by: 90).enumerated() { for x in stride(from: row % 2 == 0 ? 0 : -45, to: size.width, by: 90) {
                c.stroke(Self.path.applying(.init(scaleX: 0.5, y: 0.5).concatenating(.init(translationX: x, y: y))), with: .color(Color(hex: 0xd7d5de)), style: .init(lineWidth: 1, lineCap: .round, lineJoin: .round))
            } }
        }.background(Color.chat).ignoresSafeArea().accessibilityHidden(true)
    }
}
/// A square bubble with a small tail at the foot.
private struct Bubble: Shape {
    var mine = false
    func path(in r: CGRect) -> Path {
        var p = Path(); let x = mine ? r.maxX : r.minX, d: CGFloat = mine ? 1 : -1
        p.move(to: CGPoint(x: x, y: r.maxY - 16)); p.addLine(to: CGPoint(x: x + 7 * d, y: r.maxY)); p.addLine(to: CGPoint(x: x - 9 * d, y: r.maxY)); p.closeSubpath(); return Path(roundedRect: r, cornerRadius: 5).union(p)
    }
}
private struct Count: View { var n: Int; var body: some View { Text("\(n)").font(.footnote.weight(.bold)).monospacedDigit().padding(.horizontal, 6).frame(minWidth: 24, minHeight: 24).background(Color.send, in: .capsule).foregroundStyle(.white).accessibilityLabel(T("inboxNew", ["n": n])) } }

/// One conversation in a list.
private struct ChatRow: View {
    var p: Phone.Person, m: Phone.Message, n: Int
    var body: some View {
        HStack(spacing: 12) {
            Face(face: p.face, size: 54)
            VStack(alignment: .leading, spacing: 3) {
                HStack(alignment: .firstTextBaseline) { Text(p.name).font(.headline).foregroundStyle(Color.chatInk).lineLimit(1); Spacer(minLength: 8); Text(sent(m.date)).font(.footnote).foregroundStyle(n > 0 ? Color.indigo2 : .chatSoft) }
                HStack(alignment: .top, spacing: 8) { Text(m.text).font(.subheadline.weight(n > 0 ? .semibold : .regular)).foregroundStyle(n > 0 ? Color.chatInk : .chatSoft).lineLimit(2).multilineTextAlignment(.leading).frame(maxWidth: .infinity, alignment: .leading); if n > 0 { Count(n: n) } }
            }
        }.contentShape(.rect)
    }
}

/// The way in from the first screen and from a workout, with what is unread on top.
struct ChatButton: View {
    private var phone = Phone.shared
    var size: CGFloat, act: () -> Void
    init(size: CGFloat = 44, act: @escaping () -> Void) { self.size = size; self.act = act }
    var body: some View {
        Button(action: act) {
            Image(systemName: "message.fill").font(.body.weight(.semibold)).frame(width: size, height: size).background(Color.raised, in: .circle).contentShape(.circle)
                .overlay(alignment: .topTrailing) { if phone.unread > 0 { Text("\(phone.unread)").font(.caption.weight(.bold)).monospacedDigit().padding(.horizontal, 5).frame(minWidth: 20, minHeight: 20).background(Color.red, in: .capsule).foregroundStyle(.white).offset(x: 5, y: -4) } }
        }.buttonStyle(Press()).accessibilityLabel(T("inbox")).accessibilityValue(phone.unread > 0 ? T("inboxNew", ["n": phone.unread]) : "")
    }
}
/// The messages over a workout, open at whoever wrote last.
struct Chats: View {
    @Environment(\.dismiss) private var dismiss
    @State private var path: [QuestScreen.Page] = Phone.shared.newest.map { [.thread($0.from)] } ?? []
    var body: some View {
        NavigationStack(path: $path) {
            Inbox().navigationDestination(for: QuestScreen.Page.self) { page in if case .thread(let who) = page { Thread(who: who) { Model.shared.folded = true; Model.shared.tab = .quest; dismiss() } } }
        }
    }
}

/// On the missions tab: the message that matters now.
struct InboxCard: View {
    private var phone = Phone.shared
    init() {}
    var body: some View {
        if let m = phone.newest, let p = phone.person(m.from) { ChatRow(p: p, m: m, n: phone.unread).padding(12).background(Color.chatBar, in: .rect(cornerRadius: 12)) } else { Text(T("inboxNone")).card() }
    }
}

struct Inbox: View {
    private var phone = Phone.shared
    init() {}
    var body: some View {
        let list = phone.people.compactMap { p in phone.thread(p.key).last.map { (p, $0) } }.sorted { $0.1.t > $1.1.t }
        ScrollView {
            VStack(spacing: 0) {
                ForEach(list, id: \.0.key) { p, m in
                    NavigationLink(value: QuestScreen.Page.thread(p.key)) { ChatRow(p: p, m: m, n: phone.thread(p.key).filter(phone.isNew).count).padding(.horizontal, 16).padding(.vertical, 12) }.buttonStyle(Press())
                    Rectangle().fill(Color.chat).frame(height: 1).padding(.leading, 82)
                }
                if list.isEmpty { Text(T("inboxNone")).foregroundStyle(Color.chatSoft).padding(24) }
            }
        }.background(Color.chatBar).modifier(ChatBar(title: T("inbox")))
    }
}
/// A plain light bar: a bare arrow, the name in the middle and a small picture.
private struct ChatBar: ViewModifier {
    @Environment(\.dismiss) private var dismiss
    var title: String, face: FaceParts? = nil
    func body(content: Content) -> some View {
        content.safeAreaInset(edge: .top, spacing: 0) {
            ZStack {
                Text(title).font(.headline).foregroundStyle(Color.chatInk).lineLimit(1).padding(.horizontal, 56).accessibilityAddTraits(.isHeader)
                HStack {
                    Button { dismiss() } label: { Image(systemName: "chevron.left").font(.title3.weight(.medium)).foregroundStyle(Color.indigo2).frame(width: 48, height: 48).contentShape(.rect) }.accessibilityLabel(T("back"))
                    Spacer()
                    if let face { Face(face: face, size: 30).padding(.trailing, 14) }
                }
            }.frame(height: 48).background(Color.chatBar.ignoresSafeArea(edges: .top)).overlay(alignment: .bottom) { Rectangle().fill(Color(hex: 0xd3d1da)).frame(height: 1) }
        }
        .toolbar(.hidden, for: .navigationBar, .tabBar).onAppear { Phone.shared.lit += 1 }.onDisappear { Phone.shared.lit -= 1 }
    }
}
/// Sliding from the edge still goes back on screens that draw their own bar.
extension UINavigationController: @retroactive UIGestureRecognizerDelegate {
    override open func viewDidLoad() { super.viewDidLoad(); interactivePopGestureRecognizer?.delegate = self }
    public func gestureRecognizerShouldBegin(_ gestureRecognizer: UIGestureRecognizer) -> Bool { viewControllers.count > 1 }
}

/// Opens at the last message. A chat that fits on the screen starts at the top, without a hole above it.
private struct Newest: ViewModifier {
    func body(content: Content) -> some View { if #available(iOS 18, *) { content.defaultScrollAnchor(.bottom, for: .initialOffset).defaultScrollAnchor(.bottom, for: .sizeChanges).defaultScrollAnchor(.top, for: .alignment) } else { content.defaultScrollAnchor(.bottom) } }
}

struct Thread: View {
    @Environment(Model.self) private var model
    var who: String, missions: () -> Void
    /// The first message that was unread on opening.
    @State private var fresh: String?
    /// The answer marked to send.
    @State private var pick = 0
    private var phone: Phone { .shared }
    var body: some View {
        let p = phone.person(who), list = phone.thread(who), lines = phone.lines(who), ask = list.last { !$0.replies.isEmpty }.flatMap { phone.answer($0) == nil ? $0 : nil }
        ScrollViewReader { reader in
            ScrollView {
                VStack(alignment: .leading, spacing: 9) {
                    pill(T("inboxLock"), icon: "lock").padding(.top, 14)
                    ForEach(Array(lines.enumerated()), id: \.element.id) { n, l in
                        let m = l.m
                        if n == 0 || !Calendar.current.isDate(lines[n - 1].date, inSameDayAs: l.date) { pill(sent(l.date, clock: false)) }
                        if !l.mine {
                            if m.id == fresh { pill(T("inboxFresh")) }
                            HStack(alignment: .bottom, spacing: 0) {
                                bubble(m.text, action: m.id == list.last?.id ? m.action : "")
                                if m.share == true { ShareLink(item: Postcard(m), preview: SharePreview(m.text, image: Image(uiImage: model.avatar(p?.face)))) { Image(systemName: "square.and.arrow.up").font(.body.weight(.medium)).foregroundStyle(Color.indigo2).frame(width: 44, height: 44).contentShape(.rect) }.accessibilityLabel(T("mo_shareT")) }
                            }
                        } else if let i = phone.answer(m) {
                            bubble(m.replies[i], mine: true, quote: lines[n - 1].id == m.id ? "" : m.text).transition(.move(edge: .trailing).combined(with: .opacity))
                            if phone.typing == m.id {
                                HStack(spacing: 8) { Image(systemName: "ellipsis").font(.title3.weight(.black)).foregroundStyle(Color.indigo2).symbolEffect(.variableColor.iterative); Text(T("typingT")).foregroundStyle(Color.chatInk) }.padding(.horizontal, 12).frame(height: 40).background(Color.chatBar, in: .rect(cornerRadius: 5))
                            } else { bubble(m.retorts[i]) }
                        }
                    }
                    /* The answers wait at the foot of the chat, saying what they answer when it is not the last message. */
                    if let ask {
                        VStack(alignment: .trailing, spacing: 8) {
                            if ask.id != list.last?.id { quoted(ask.text).frame(maxWidth: 270, alignment: .leading) }
                            ForEach(ask.replies.indices, id: \.self) { i in answer(ask, i) }
                        }.frame(maxWidth: .infinity, alignment: .trailing).padding(.top, 4)
                    }
                    Color.clear.frame(height: 1).id("end")
                }.padding(.horizontal, 16).padding(.bottom, 14)
            }
            .modifier(Newest())
            .onChange(of: phone.typing) { withAnimation { reader.scrollTo("end", anchor: .bottom) } }
            /* The bars change size as the chat slides in, so it settles at the end once they have. */
            .task { reader.scrollTo("end", anchor: .bottom); try? await Task.sleep(for: .milliseconds(60)); reader.scrollTo("end", anchor: .bottom) }
        }
        .background(Doodles()).modifier(ChatBar(title: p?.name ?? "", face: p?.face))
        .onAppear { if fresh == nil { fresh = list.first(where: phone.isNew)?.id }; phone.read(who) }.onChange(of: list.count) { phone.read(who) }
    }
    /// One tap marks an answer, the next one sends it.
    private func answer(_ m: Phone.Message, _ i: Int) -> some View {
        let on = i == pick
        return Button { if on { phone.reply(m, i); pick = 0 } else { withAnimation(.snappy(duration: 0.18)) { pick = i } } } label: {
            HStack(spacing: 8) {
                Text(m.replies[i]).multilineTextAlignment(.leading).padding(.horizontal, 15).padding(.vertical, 8).frame(minHeight: 38).background(Color.send, in: .rect(cornerRadius: 19)).padding(3).overlay { if on { RoundedRectangle(cornerRadius: 22).stroke(Color.send, lineWidth: 1.5) } }
                if on { Image(systemName: "paperplane.fill").font(.caption).frame(width: 28, height: 28).background(Color(hex: 0x2f86b5), in: .circle).transition(.scale.combined(with: .opacity)).accessibilityHidden(true) }
            }.foregroundStyle(.white).contentShape(.rect)
        }.buttonStyle(Press()).accessibilityAddTraits(on ? .isSelected : []).accessibilityHint(on ? T("sendT") : "")
    }
    private func pill(_ text: String, icon: String? = nil) -> some View {
        HStack(spacing: 6) { if let icon { Image(systemName: icon).accessibilityHidden(true) }; Text(text).multilineTextAlignment(.center) }.font(.subheadline).foregroundStyle(Color.indigo2).padding(.horizontal, 10).padding(.vertical, 5).background(Color.chatBar, in: .rect(cornerRadius: 6)).frame(maxWidth: .infinity)
    }
    /// The message being answered, in small.
    private func quoted(_ text: String) -> some View {
        Text(text).font(.footnote).foregroundStyle(Color.chatSoft).lineLimit(2).multilineTextAlignment(.leading).padding(.leading, 11).padding(.trailing, 9).padding(.vertical, 6).background(Color.chatBar).overlay(alignment: .leading) { Rectangle().fill(Color.indigo2).frame(width: 3) }.clipShape(.rect(cornerRadius: 4))
    }
    /// What the message asks for sits inside it, as a card.
    private func bubble(_ text: String, mine: Bool = false, action: String = "", quote: String = "") -> some View {
        VStack(alignment: .leading, spacing: 9) {
            if !quote.isEmpty { quoted(quote) }
            Text(text).foregroundStyle(Color.chatInk).accessibilityLabel((mine ? T("you") + ": " : "") + text)
            if !action.isEmpty {
                Button { go(action) } label: { HStack(spacing: 10) { Image(systemName: ["missions": "flag.checkered", "food": "fork.knife", "roast": "video.fill"][action] ?? "dumbbell.fill").font(.subheadline).foregroundStyle(.white).frame(width: 34, height: 34).background(Color.send, in: .circle); Text(T("go_" + action)).font(.body.weight(.bold)).foregroundStyle(Color.chatInk).multilineTextAlignment(.leading); Spacer(minLength: 0) }.padding(8).frame(maxWidth: 250, minHeight: 50).background(Color.chat, in: .rect(cornerRadius: 6)) }.buttonStyle(Press())
            }
        }
        .padding(.horizontal, 12).padding(.vertical, 10).background(mine ? Color.mine : .chatBar, in: Bubble(mine: mine)).overlay { if !action.isEmpty { Bubble().stroke(Color.indigo2, lineWidth: 1.5) } }
        .frame(maxWidth: 290, alignment: mine ? .trailing : .leading).frame(maxWidth: .infinity, alignment: mine ? .trailing : .leading)
    }
    private func go(_ a: String) {
        switch a { case "missions": missions(); case "food": model.tab = .food; case "roast": model.reelKind = "roast"; model.tab = .video; default: model.tab = .train }
    }
}

// MARK: moving between screens

/// First load: a full-colour screen and a tip, like a game.
struct Loading: View {
    @Environment(Model.self) private var model
    @State private var n = Int.random(in: 0..<4)
    /// Saved data opens at once, so this waits a moment before showing.
    @State private var slow = false
    var body: some View {
        let tips = T("tips").split(separator: "|").map(String.init)
        ZStack(alignment: .bottomLeading) {
            VStack(spacing: 0) { Rays(tint: .pink); Color.night.frame(height: 230) }.ignoresSafeArea()
            Image(uiImage: model.avatar(nil, bare: true, size: 1200)).resizable().scaledToFit().frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottom).padding(.bottom, 210).ignoresSafeArea().accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 12) {
                HStack { Text(T("loading")).font(.loud(34)); Spacer(); ProgressView().controlSize(.large).tint(.paper) }
                Text(tips[n % tips.count]).font(.title3).fixedSize(horizontal: false, vertical: true).id(n).transition(.opacity)
                Spacer(minLength: 0)
            }.padding(22).frame(maxWidth: .infinity, alignment: .leading).frame(height: 210).background(Color.night)
        }
        .opacity(slow ? 1 : 0)
        .task { try? await Task.sleep(for: .milliseconds(350)); slow = !Task.isCancelled; while !Task.isCancelled { try? await Task.sleep(for: .seconds(4)); if !Task.isCancelled { withAnimation(.snappy) { n += 1 } } } }
    }
}

/// A tab opens like an app on a phone: it grows into place.
struct Arrive: ViewModifier {
    @Environment(Model.self) private var model
    @Environment(\.accessibilityReduceMotion) private var still
    var tab: Model.Tab
    @State private var open = true
    func body(content: Content) -> some View {
        content.scaleEffect(open ? 1 : 0.9).opacity(open ? 1 : 0).onChange(of: model.tab) { _, now in
            guard now == tab, !still else { return }
            open = false; withAnimation(.spring(duration: 0.32, bounce: 0.22)) { open = true }
        }
    }
}
/// A card grows into its page. Before iOS 18 the page slides in as usual.
struct Opens<ID: Hashable>: ViewModifier {
    var id: ID, space: Namespace.ID
    func body(content: Content) -> some View { if #available(iOS 18, *) { content.matchedTransitionSource(id: id, in: space) } else { content } }
}
struct Opened<ID: Hashable>: ViewModifier {
    var id: ID, space: Namespace.ID
    func body(content: Content) -> some View { if #available(iOS 18, *) { content.navigationTransition(.zoom(sourceID: id, in: space)) } else { content } }
}
