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
                .fullScreenCover(isPresented: Binding(get: { model.before != nil }, set: { if !$0 { model.before = nil } })) { Passed() }.accessibilityHidden(model.touring)
                if model.touring { Tour().transition(.move(edge: .bottom)).zIndex(1) }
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
    private let crowd: [(FaceParts, Color)] = [
        (["skin": 3, "hair": 5, "hc": 0, "top": 4, "tc": 3, "mood": 1, "build": 2], .pink), (["skin": 1, "hair": 9, "hc": 4, "hat": 5, "bg": 1, "mood": 3, "top": 1, "tc": 5], .mint),
        (["skin": 5, "hair": 1, "beard": 4, "glasses": 1, "top": 3, "tc": 4, "build": 2], .sun), (["skin": 0, "hair": 12, "hc": 7, "glasses": 4, "top": 2, "tc": 2], .lilac)]
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            GeometryReader { box in
                let w = box.size.width / 2, h = box.size.height / 2
                ForEach(crowd.indices, id: \.self) { i in
                    ZStack(alignment: .bottom) { crowd[i].1; Image(uiImage: model.avatar(crowd[i].0, bare: true, size: 700)).resizable().scaledToFit().frame(width: min(w * 1.05, h)) }
                        .frame(width: w, height: h).clipped().offset(x: i % 2 == 0 ? 0 : w, y: i < 2 ? 0 : h)
                }
            }.ignoresSafeArea(edges: .top).accessibilityHidden(true)
            VStack(alignment: .leading, spacing: 10) {
                Text("Fitmingo").font(.loud(52, .largeTitle))
                Text(T("tagline")).font(.title3).fixedSize(horizontal: false, vertical: true)
                if !model.notice.isEmpty { Notice(text: model.notice) }
                Button(T("connect")) { busy = true; Task { await model.connect(); busy = false } }.buttonStyle(Big()).disabled(busy).padding(.top, 8)
                Button(T("tryDemo")) { model.startDemo() }.buttonStyle(Big(fill: .raised, ink: .paper))
                Text(T("perms")).font(.footnote).foregroundStyle(Color.dim).padding(.top, 4)
                HStack(alignment: .top) {
                    Text(T("indie")).fixedSize(horizontal: false, vertical: true)
                    Spacer(minLength: 16)
                    VStack(alignment: .trailing, spacing: 8) {
                        Button(model.spanish ? "English" : "Español") { model.setLanguage(!model.spanish) }.underline()
                        Button(T("credits")) { credits = true }.underline()
                        if let site = Bundle.main.object(forInfoDictionaryKey: "ServerURL") as? String, !site.isEmpty, let url = URL(string: site + "/privacy.html") { Link(T("privacy"), destination: url).underline() }
                    }
                }.font(.footnote).foregroundStyle(Color.dim)
            }.fixedSize(horizontal: false, vertical: true).padding(20)
        }.sheet(isPresented: $credits) { Credits() }
    }
}

// MARK: small pieces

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
