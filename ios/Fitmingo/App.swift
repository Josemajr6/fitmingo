import SwiftUI

@main struct FitmingoApp: App {
    @State private var model = Model.shared
    var body: some Scene {
        WindowGroup {
            Root().environment(model).preferredColorScheme(Phone.shared.lit > 0 ? .light : .dark).tint(.paper).id(model.spanish)
        }
    }
}

struct Root: View {
    @Environment(Model.self) private var model
    @Environment(\.scenePhase) private var scene
    @State private var began = false
    var body: some View {
        @Bindable var model = model
        ZStack {
            Color.night.ignoresSafeArea()
            switch model.phase {
            case .landing: Landing()
            case .loading: Loading()
            case .failed(let why): Failed(why: why)
            case .hello: CharacterForm(first: true)
            case .ready:
                TabView(selection: $model.tab) {
                    Home().modifier(UnderWay()).modifier(Arrive(tab: .home)).tabItem { Label(T("navFit"), systemImage: "chart.bar.fill") }.tag(Model.Tab.home)
                    Train().modifier(UnderWay()).modifier(Arrive(tab: .train)).tabItem { Label(T("navTrain"), systemImage: "dumbbell.fill") }.tag(Model.Tab.train)
                    QuestScreen().modifier(UnderWay()).modifier(Arrive(tab: .quest)).tabItem { Label(T("navQuest"), systemImage: "flag.checkered") }.badge(Phone.shared.unread).tag(Model.Tab.quest)
                    if model.profile.meals { FoodScreen().modifier(UnderWay()).modifier(Arrive(tab: .food)).tabItem { Label(T("navFood"), systemImage: "fork.knife") }.tag(Model.Tab.food) }
                    VideoScreen().modifier(UnderWay()).modifier(Arrive(tab: .video)).tabItem { Label(T("navReel"), systemImage: "video.fill") }.tag(Model.Tab.video)
                }
                .fullScreenCover(isPresented: Binding(get: { model.before != nil }, set: { if !$0 { model.before = nil } })) { Passed() }.accessibilityHidden(model.touring || Phone.shared.moment != nil)
                if model.touring { Tour().transition(.move(edge: .bottom)).zIndex(1).accessibilityHidden(Phone.shared.moment != nil) }
                if let m = Phone.shared.moment, model.before == nil { MomentScreen(moment: m).transition(.move(edge: .bottom)).zIndex(2) }
            }
        }
        .foregroundStyle(Color.paper)
        .onChange(of: model.phase, initial: true) { if model.phase == .ready, !UserDefaults.standard.bool(forKey: "toured") { model.touring = true } }
        .task { if !began { began = true; Brain.forget(); Pager.shared.start(); if model.phase == .loading, model.overview == nil { await model.launch() } } }
        .onAppear { TapAway.shared.attach() }
        .onReceive(NotificationCenter.default.publisher(for: UIResponder.keyboardWillShowNotification)) { _ in TapAway.shared.attach() }
        .onChange(of: scene) { _, now in if now == .active, model.phase == .ready { model.compute(); Task { await model.back() } } }
    }
}

struct Failed: View {
    @Environment(Model.self) private var model
    var why: String
    var body: some View {
        VStack(spacing: 14) {
            Text(why).multilineTextAlignment(.center)
            Button(T("retry")) { model.phase = .loading; Task { await model.sync() } }.buttonStyle(Big())
            Button(T("logout"), role: .destructive) { Task { await model.leave() } }.padding(.top, 6)
        }.padding(24)
    }
}

struct Landing: View {
    @Environment(Model.self) private var model
    @State private var busy = false
    @State private var credits = false
    @State private var turn = 0
    @State private var held = false
    @Environment(\.accessibilityReduceMotion) private var still
    private let cast = ["travis", "charly", "goran"]
    /// A trainer talking about somebody's numbers, which is what the app does. A tap brings the next one.
    private func stage(_ p: Phone.Person) -> some View {
        Button { held = true; turn += 1 } label: {
            VStack(spacing: 0) {
                Say(text: T("say_\(p.key)"), small: "\(p.name). \(T("example"))")
                Talker(face: p.face, say: T("say_\(p.key)")).padding(.top, -16).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .bottom).accessibilityHidden(true)
            }.id(p.key).transition(.opacity).padding(.horizontal, 20).padding(.top, 8).frame(maxWidth: .infinity, maxHeight: .infinity).contentShape(.rect)
        }.buttonStyle(.plain).background { Rays(tint: p.tint).ignoresSafeArea() }
    }
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            if let p = model.cast(cast[turn % cast.count]) { stage(p).animation(still ? nil : .snappy, value: turn) }
            VStack(alignment: .leading, spacing: 10) {
                Text("Fitmingo").font(.headline)
                Text(T("pitch")).font(.loud(46, .largeTitle)).modifier(Tight()).minimumScaleFactor(0.6).fixedSize(horizontal: false, vertical: true).accessibilityAddTraits(.isHeader)
                Text(T("tagline")).font(.body).padding(.top, 6).fixedSize(horizontal: false, vertical: true)
                if !model.notice.isEmpty { Notice(text: model.notice) }
                Button(T("connect")) { busy = true; Task { await model.connect(); busy = false } }.buttonStyle(Big()).disabled(busy).padding(.top, 8)
                Button(T("tryDemo")) { model.startDemo() }.buttonStyle(Big(fill: .raised, ink: .paper))
                Text(T("perms") + " " + T("indie")).font(.footnote).foregroundStyle(Color.dim).fixedSize(horizontal: false, vertical: true).padding(.top, 4)
                HStack(spacing: 20) {
                    Button(model.spanish ? "English" : "Español") { model.setLanguage(!model.spanish) }.underline()
                    Button(T("credits")) { credits = true }.underline()
                    if let site = Bundle.main.object(forInfoDictionaryKey: "ServerURL") as? String, !site.isEmpty, let url = URL(string: site + "/privacy.html") { Link(T("privacy"), destination: url).underline() }
                }.font(.footnote).foregroundStyle(Color.dim).frame(minHeight: 32)
            }.fixedSize(horizontal: false, vertical: true).padding([.horizontal, .top], 20).padding(.bottom, 2)
        }.sheet(isPresented: $credits) { Credits() }
            .task(id: held) { while !held, !still, (try? await Task.sleep(for: .seconds(5.5))) != nil { turn += 1 } }
    }
}

// MARK: small pieces

/// What somebody says, over their head.
struct Say: View {
    var text: String, small = "", size: CGFloat = 26
    var body: some View {
        VStack(alignment: .leading, spacing: 3) {
            if !small.isEmpty { Text(small).font(.footnote.weight(.semibold)) }
            Text(text).font(.loud(size, .title2)).modifier(Tight()).fixedSize(horizontal: false, vertical: true)
        }.multilineTextAlignment(.leading).padding(.horizontal, 16).padding(.top, 14).padding(.bottom, 20).frame(maxWidth: .infinity, alignment: .leading).foregroundStyle(Color.night)
            .background { RoundedRectangle(cornerRadius: 22).fill(.white).strokeBorder(Color.inked, lineWidth: 4) }
            .overlay(alignment: .bottom) {
                let tail = Path { p in p.move(to: CGPoint(x: 0, y: 0)); p.addLine(to: CGPoint(x: 9, y: 22)); p.addLine(to: CGPoint(x: 26, y: 0)) }
                ZStack { tail.stroke(Color.inked, style: StrokeStyle(lineWidth: 8, lineJoin: .round)).mask(Rectangle().padding(.horizontal, -10).padding(.bottom, -30).padding(.top, 2)); tail.fill(.white); Rectangle().fill(.white).frame(width: 25, height: 6).offset(y: -12) }.frame(width: 26, height: 24).offset(y: 20)
            }.padding(.bottom, 14)
            .accessibilityElement(children: .combine)
    }
}

struct Big: ButtonStyle {
    var fill = Color.paper, ink = Color.night
    @Environment(\.isEnabled) private var on
    func makeBody(configuration c: Configuration) -> some View {
        c.label.font(.body.weight(.semibold)).minimumScaleFactor(0.8).padding(.horizontal, 10).frame(maxWidth: .infinity, minHeight: 52).background(fill, in: .rect(cornerRadius: 14)).foregroundStyle(ink).opacity(on ? c.isPressed ? 0.75 : 1 : 0.5)
    }
}
struct Press: ButtonStyle { func makeBody(configuration c: Configuration) -> some View { c.label.scaleEffect(c.isPressed ? 0.98 : 1).animation(.snappy(duration: 0.15), value: c.isPressed) } }

struct Notice: View {
    var text: String
    var body: some View { Text(text).font(.subheadline).frame(maxWidth: .infinity, alignment: .leading).padding(12).background(Color.sun, in: .rect(cornerRadius: 10)).foregroundStyle(Color.night) }
}
struct Face: View {
    @Environment(Model.self) private var model
    var face: FaceParts?, size: CGFloat = 48
    var body: some View { Image(uiImage: model.avatar(face, size: size > 90 ? 400 : 200)).resizable().frame(width: size, height: size).clipShape(.circle).accessibilityHidden(true) }
}
struct Meter: View {
    var value: Double, color: Color, height: CGFloat = 7
    var body: some View { GeometryReader { g in ZStack(alignment: .leading) { Capsule().fill(.black.opacity(0.45)); Capsule().fill(.white.opacity(0.08)); if value > 0.01 { Capsule().fill(color).frame(width: max(height, g.size.width * min(1, value))) } } }.frame(height: height).accessibilityHidden(true) }
}
struct DemoTag: View { var body: some View { Text("DEMO").font(.caption.weight(.bold)).padding(.horizontal, 7).padding(.vertical, 3).background(Color.night, in: .rect(cornerRadius: 5)).foregroundStyle(Color.sun) } }
extension View {
    func card() -> some View { frame(maxWidth: .infinity, alignment: .leading).padding(16).background(Color.card, in: .rect(cornerRadius: 16)) }
}
