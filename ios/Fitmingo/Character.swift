import AVFoundation
import PhotosUI
import SwiftUI

private let pounds = 2.2046226218

struct CharacterForm: View {
    @Environment(Model.self) private var model
    @Environment(\.dismiss) private var dismiss
    var first: Bool
    /// The gear's half: units, rest days, alerts, language, credits and leaving. The other half is the character.
    var settings = false
    @State private var draft = Profile()
    @State private var weight = ""
    @State private var ready = false
    @State private var bad = false
    @State private var noBody = false
    /// Where the form has to scroll to show what is missing.
    @State private var missing: (at: String, n: Int) = ("", 0)
    @State private var photoBad = false
    @State private var editing: Edit?
    @State private var camera = false
    @State private var shot: UIImage?
    @State private var noCamera = false
    @State private var item: PhotosPickerItem?
    @State private var leaving = false
    @State private var blocked = false
    struct Edit: Identifiable { let id = UUID(); var face: FaceParts, photo: UIImage? }

    var body: some View {
        let hasCamera = UIImagePickerController.isSourceTypeAvailable(.camera), choose = T(hasCamera ? "fromLibrary" : "tryPhoto")
        NavigationStack {
            ScrollViewReader { proxy in Form {
                if !settings { Section {
                    VStack(spacing: 14) {
                        Face(face: draft.face, size: 148)
                        /* A photo does all the work, so it goes first. */
                        if hasCamera { Button { snap() } label: { Label(T("selfie"), systemImage: "camera.fill") }.buttonStyle(Big(fill: .pink)) }
                        ViewThatFits(in: .horizontal) {
                            HStack(spacing: 10) { ways(choose, hasCamera) }
                            VStack(spacing: 10) { ways(choose, hasCamera) }
                        }
                        Text(T("readingT")).font(.footnote).foregroundStyle(Color.dim)
                        if photoBad { Notice(text: T("photoBad")) }
                        if noCamera { Notice(text: T("camNo")); Link(T("ntOpen"), destination: URL(string: UIApplication.openSettingsURLString)!).underline().frame(minHeight: 44) }
                    }.frame(maxWidth: .infinity)
                }.listRowBackground(Color.clear).listRowInsets(EdgeInsets()) }
                Group {
                if !settings { Section {
                    TextField(T("name"), text: $draft.name).autocorrectionDisabled().onChange(of: draft.name) { _, v in if v.count > 18 { draft.name = String(v.prefix(18)) } }
                    HStack { Text(T("weight")); Spacer(); TextField(draft.unit, text: $weight).keyboardType(.decimalPad).multilineTextAlignment(.trailing).frame(width: 90).accessibilityLabel(T("weight")); Text(draft.unit).foregroundStyle(Color.dim) }.id("weight")
                } footer: { VStack(alignment: .leading) { Text(T("weightWhy")); if bad { Notice(text: T("badWeight", ["a": draft.unit == "lb" ? 77 : 35, "b": draft.unit == "lb" ? 551 : 250])) } } }
                Section {
                    Picker(T("bodyPick"), selection: $draft.sex) { Text(T("bodyM")).tag(String?.some("m")); Text(T("bodyF")).tag(String?.some("f")) }.pickerStyle(.segmented).id("body")
                } header: { Text(T("bodyPick")) } footer: { VStack(alignment: .leading) { Text(T("bodyWhy")); if noBody, draft.sex == nil { Notice(text: T("bodyNeed")) } } } }
                if first || settings { Section {
                    Picker(T("units"), selection: Binding(get: { draft.unit }, set: { u in if u != draft.unit, let w = number { weight = show(u == "lb" ? w * pounds : w / pounds) }; draft.unit = u })) { Text("kg").tag("kg"); Text("lb").tag("lb") }
                    Picker(T("scale"), selection: $draft.scale) { Text(T("sc1")).tag(1.0); Text(T("sc2")).tag(0.72) }
                }
                Section {
                    /* Minutes since midnight. Until they choose, nine in the morning, as in bridge.js. */
                    DatePicker(T("trainAt"), selection: Binding(get: { Calendar.current.date(bySettingHour: (draft.hour ?? 540) / 60, minute: (draft.hour ?? 540) % 60, second: 0, of: .now) ?? .now }, set: { let c = Calendar.current.dateComponents([.hour, .minute], from: $0); draft.hour = (c.hour ?? 9) * 60 + (c.minute ?? 0) }), displayedComponents: .hourAndMinute).tint(.pink)
                } footer: { Text(T("trainAtT")) }
                Section {
                    HStack(spacing: 6) {
                        ForEach([1, 2, 3, 4, 5, 6, 0], id: \.self) { d in
                            let name = T("days7").split(separator: "|").map(String.init)[d], on = draft.rest?.contains(d) == true
                            Button { draft.rest = on ? draft.rest?.filter { $0 != d } : (draft.rest ?? []) + [d] } label: { Text(name.prefix(2)).font(.subheadline.weight(.semibold)).frame(maxWidth: .infinity, minHeight: 44).foregroundStyle(on ? Color.night : Color.paper).background(on ? Color.pink : Color.raised, in: .rect(cornerRadius: 10)) }
                                .buttonStyle(.plain).accessibilityLabel(name).accessibilityAddTraits(on ? .isSelected : [])
                        }
                    }.padding(.vertical, 4)
                } header: { Text(T("restDays")) } footer: { Text(model.script.string("restNote")) } }
                if settings {
                    Section { Toggle(isOn: Binding(get: { draft.meals }, set: { draft.food = $0 })) { VStack(alignment: .leading) { Text(T("mealsSet")); Text(T("mealsSetT")).font(.footnote).foregroundStyle(Color.dim) } } } footer: { if draft.meals { Text(T(Brain.local ? "mealsPhone" : "mealsHand")) } }.tint(.pink)
                    Section {
                        if draft.meals { Toggle(isOn: Binding(get: { Pager.shared.hungry }, set: { Pager.shared.hungry = $0; if $0 { allow() } })) { VStack(alignment: .leading) { Text(T("ntHungry")); Text(T("ntHungryT")).font(.footnote).foregroundStyle(Color.dim) } } }
                        Toggle(isOn: Binding(get: { Pager.shared.training }, set: { Pager.shared.training = $0; if $0 { allow() } })) { VStack(alignment: .leading) { Text(T("ntTrain")); Text(T("ntTrainT")).font(.footnote).foregroundStyle(Color.dim) } }
                        Toggle(isOn: Binding(get: { Pager.shared.coach }, set: { Pager.shared.coach = $0; if $0 { allow() } })) { VStack(alignment: .leading) { Text(T("ntCoach")); Text(T("ntCoachT")).font(.footnote).foregroundStyle(Color.dim) } }
                        Toggle(isOn: Binding(get: { Pager.shared.missions }, set: { Pager.shared.missions = $0; if $0 { allow() } })) { VStack(alignment: .leading) { Text(T("ntMission")); Text(T("ntMissionT")).font(.footnote).foregroundStyle(Color.dim) } }
                        Toggle(isOn: Binding(get: { Sound.on }, set: { Sound.on = $0; Sound.message.play() })) { VStack(alignment: .leading) { Text(T("sounds")); Text(T("soundsT")).font(.footnote).foregroundStyle(Color.dim) } }
                    } header: { Text(T("notes")) } footer: { if blocked { VStack(alignment: .leading, spacing: 8) { Notice(text: T("ntOff")); Link(T("ntOpen"), destination: URL(string: UIApplication.openNotificationSettingsURLString)!).underline().frame(minHeight: 32) } } }.tint(.pink).task { blocked = await Pager.shared.blocked }
                    Section { Button(T("ttAgain")) { dismiss(); model.tab = .home; withAnimation(.snappy) { model.touring = true } } }
                    Section {
                        Picker(T("lang"), selection: Binding(get: { model.language }, set: { l in dismiss(); model.setLanguage(l) })) { Text(T("langAuto")).tag(Bool?.none); Text("Español").tag(Bool?.some(true)); Text("English").tag(Bool?.some(false)) }
                    }
                    Section { Text(T("creditT")).font(.footnote); Link(T("creditSrc"), destination: URL(string: "https://github.com/laurentwu/open-exercises-dataset")!); Link(T("creditLic"), destination: URL(string: "https://creativecommons.org/licenses/by/4.0/")!); Text(T("creditBody")).font(.footnote); Link(T("creditBodyLic"), destination: URL(string: "https://github.com/HichamELBSI/react-native-body-highlighter")!); Text(T("creditFood")).font(.footnote); Link("FoodData Central", destination: URL(string: "https://fdc.nal.usda.gov")!) } header: { Text(T("credits")) }
                    Section { Button(T(model.demo ? "exitDemo" : "logout"), role: .destructive) { if model.demo { leave() } else { leaving = true } } } footer: { if !model.demo { Text(T("logoutWhy")) } }
                }
                }.listRowBackground(Color.card)
            }.onChange(of: missing.n) { withAnimation { proxy.scrollTo(missing.at, anchor: .center) } } }
            .scrollContentBackground(.hidden).background(Color.night).scrollDismissesKeyboard(.interactively)
            .navigationTitle(T(first ? "hello" : settings ? "settings" : "pf_edit")).navigationBarTitleDisplayMode(.inline)
            .toolbar {
                if !first { ToolbarItem(placement: .cancellationAction) { Button(T("cancel")) { dismiss() } } }
                ToolbarItem(placement: .confirmationAction) { Button(T("save"), action: save).fontWeight(.semibold) }
            }
        }
        .foregroundStyle(Color.paper)
        .confirmationDialog(T("logout"), isPresented: $leaving, titleVisibility: .visible) { Button(T("logout"), role: .destructive, action: leave) }
        .fullScreenCover(item: $editing) { e in Studio(face: e.face, photo: e.photo) { draft.face = $0 } }
        .fullScreenCover(isPresented: $camera, onDismiss: { if let shot { editing = Edit(face: draft.face, photo: shot) }; shot = nil }) { Camera(selfie: true) { shot = $0.map(Self.small); camera = false }.ignoresSafeArea() }
        .onChange(of: item) { _, new in guard let new else { return }; item = nil; Task { await load(new) } }
        .task {
            guard !ready else { return }; ready = true; draft = model.profile; if first { draft.food = false } // the food tab is there for whoever turns it on
            if draft.bw > 0 { weight = show(draft.unit == "lb" ? draft.bw * pounds : draft.bw) } else if Locale.current.measurementSystem != .metric { draft.unit = "lb" }
            draft.face = model.script.decode("fix", [json(draft.face)]) ?? [:]
            if draft.name.isEmpty { draft.name = String(await Hevy.shared.username.prefix(18)) }
        }
    }
    private var number: Double? { Double(weight.replacingOccurrences(of: ",", with: ".")) }
    private func show(_ v: Double) -> String { v.formatted(.number.precision(.fractionLength(0...1)).grouping(.never)) }
    private func save() {
        if settings { model.save(draft); dismiss(); return }
        let kg = (number ?? 0) / (draft.unit == "lb" ? pounds : 1), was = model.profile.bw; bad = !(35...250).contains(kg); noBody = draft.sex == nil; guard !bad, !noBody else { missing = (bad ? "weight" : "body", missing.n + 1); return }
        draft.bw = kg; draft.name = draft.name.trimmingCharacters(in: .whitespaces); if draft.name.isEmpty { draft.name = "Player 1" }
        if abs(kg - was) > 0.06 || draft.log == nil { model.save(draft); model.weigh(kg) } else { draft.bw = was; model.save(draft) }
        if !first { dismiss() }
    }
    private func allow() { guard !model.demo else { return }; Task { blocked = !(await Pager.shared.ask()); Pager.shared.plan() } }
    private func leave() { dismiss(); Task { await model.leave() } }
    private func load(_ item: PhotosPickerItem) async {
        photoBad = false
        guard let data = try? await item.loadTransferable(type: Data.self), let raw = UIImage(data: data) else { photoBad = true; return }
        editing = Edit(face: draft.face, photo: Self.small(raw))
    }
    @ViewBuilder private func ways(_ choose: String, _ hasCamera: Bool) -> some View {
        PhotosPicker(selection: $item, matching: .images) { Text(choose) }.buttonStyle(Big(fill: hasCamera ? .raised : .pink, ink: hasCamera ? .paper : .night))
        Button(T("faceHand")) { editing = Edit(face: draft.face, photo: nil) }.buttonStyle(Big(fill: .raised, ink: .paper))
    }
    private func snap() {
        let state = AVCaptureDevice.authorizationStatus(for: .video)
        noCamera = state == .denied || state == .restricted; if !noCamera { camera = true }
    }
    /// Redrawn upright, so no place or date travels with it.
    private static func small(_ raw: UIImage) -> UIImage {
        let k = min(1, 1600 / max(raw.size.width, raw.size.height)), size = CGSize(width: (raw.size.width * k).rounded(), height: (raw.size.height * k).rounded()), f = UIGraphicsImageRendererFormat(); f.scale = 1; f.opaque = true
        return UIGraphicsImageRenderer(size: size, format: f).image { _ in raw.draw(in: CGRect(origin: .zero, size: size)) }
    }
}

/// From a photo to a finished character with nothing to press. The marks only come out when no face is found.
private struct Studio: View {
    @Environment(Model.self) private var model
    @Environment(\.dismiss) private var dismiss
    var face: FaceParts, photo: UIImage?, done: (FaceParts) -> Void
    private enum Stage { case reading, marks([CGPoint]), ready(FaceParts, UIImage?) }
    @State private var stage: Stage?
    @State private var work: Task<Void, Never>?

    var body: some View {
        Group {
            switch stage {
            case .none: Color.night
            case .reading: reading
            case .marks(let m): if let photo { Marks(image: photo, start: m) { draw(photo, $0, [:]) } }
            case .ready(let f, let ref): FaceEditor(face: f, reference: ref, done: done)
            }
        }.background(Color.night).foregroundStyle(Color.paper)
            .onAppear { guard stage == nil else { return }; if let photo { find(photo) } else { stage = .ready(face, nil) } }
            .onDisappear { work?.cancel() }
    }
    private var reading: some View {
        VStack(spacing: 18) {
            Spacer()
            if let photo { Image(uiImage: photo).resizable().scaledToFill().frame(width: 220, height: 220).clipShape(.circle).accessibilityHidden(true) }
            Text(T("reading")).font(.loud(40)).multilineTextAlignment(.center)
            ProgressView().tint(.pink).controlSize(.large)
            Text(T("readingT")).foregroundStyle(Color.dim).multilineTextAlignment(.center)
            Spacer()
            Button(T("cancel")) { dismiss() }.buttonStyle(Big(fill: .raised, ink: .paper))
        }.padding(20).frame(maxWidth: .infinity)
    }
    private func find(_ photo: UIImage) {
        stage = .reading
        work = Task {
            guard let cg = photo.cgImage else { dismiss(); return }
            if let m = await Task.detached(operation: { Likeness.measure(cg) }).value { if !Task.isCancelled { draw(photo, m.marks, m.shape) }; return }
            let c = CGPoint(x: photo.size.width / 2, y: photo.size.height / 2), q = min(photo.size.width, photo.size.height)
            if !Task.isCancelled { stage = .marks([CGPoint(x: c.x - q * 0.13, y: c.y - q * 0.08), CGPoint(x: c.x + q * 0.13, y: c.y - q * 0.08), CGPoint(x: c.x, y: c.y + q * 0.3)]) }
        }
    }
    /// Colors come from the pixels; with Apple Intelligence, the haircut, the beard and the rest come from what it sees.
    private func draw(_ photo: UIImage, _ marks: [CGPoint], _ shape: [String: Double]) {
        stage = .reading; work?.cancel()
        work = Task {
            guard let cg = photo.cgImage, let colors = model.script.readFace(cg, marks: marks) else { dismiss(); return }
            var like = Likeness(); like.shape = shape
            if #available(iOS 27, *), Brain.local, let near = Self.crop(photo, marks, 768, wide: 5).cgImage {
                like.words = await withTaskGroup(of: [String: String].self) { g in
                    g.addTask { await Likeness.words(near) }; g.addTask { try? await Task.sleep(for: .seconds(20)); return [:] }
                    let first = await g.next() ?? [:]; g.cancelAll(); return first
                }
            }
            guard !Task.isCancelled else { return }
            let f: FaceParts = model.script.decode("faceLike", [json(like), json(colors)]) ?? colors
            stage = .ready(f, Self.crop(photo, marks, 240)); AccessibilityNotification.Announcement(T("yours") + " " + model.script.string("faceWords", [json(f)])).post()
        }
    }
    /// A square around the head. Wide enough, long hair and clothes fit too.
    private static func crop(_ photo: UIImage, _ marks: [CGPoint], _ size: CGFloat, wide: CGFloat = 3.2) -> UIImage {
        let eyes = mean(Array(marks.prefix(2))), d = max(hypot(marks[2].x - eyes.x, marks[2].y - eyes.y), hypot(marks[1].x - marks[0].x, marks[1].y - marks[0].y) * 1.5), c = CGPoint(x: eyes.x, y: eyes.y + d * (wide > 4 ? 0.5 : 0.1)), k = size / max(d * wide, 1), f = UIGraphicsImageRendererFormat(); f.scale = 1; f.opaque = true
        return UIGraphicsImageRenderer(size: CGSize(width: size, height: size), format: f).image { _ in photo.draw(in: CGRect(x: size / 2 - c.x * k, y: size / 2 - c.y * k, width: photo.size.width * k, height: photo.size.height * k)) }
    }
}
private func mean(_ p: [CGPoint]) -> CGPoint { CGPoint(x: p.map(\.x).reduce(0, +) / CGFloat(max(1, p.count)), y: p.map(\.y).reduce(0, +) / CGFloat(max(1, p.count))) }

extension Script {
    /// Reads skin, hair, beard, glasses and clothes from a photo whose eyes and chin are marked.
    func readFace(_ image: CGImage, marks: [CGPoint]) -> FaceParts? {
        guard let m = call("matrix", [marks.map { [$0.x, $0.y] }]).toArray() as? [Double], m.count == 6, m.allSatisfy(\.isFinite), let g = bitmap(300, 300), let e = bitmap(100, 100) else { return nil }
        g.interpolationQuality = .high; g.translateBy(x: 0, y: 300); g.scaleBy(x: 1, y: -1)
        g.concatenate(CGAffineTransform(a: m[0], b: m[1], c: m[2], d: m[3], tx: m[4], ty: m[5]))
        g.translateBy(x: 0, y: CGFloat(image.height)); g.scaleBy(x: 1, y: -1); g.draw(image, in: CGRect(x: 0, y: 0, width: image.width, height: image.height))
        e.interpolationQuality = .high; e.draw(image, in: CGRect(x: 0, y: 0, width: 100, height: 100))
        guard let a = g.data, let b = e.data else { return nil }
        return decode("readFace", [bytes(Data(bytes: a, count: 360_000)), bytes(Data(bytes: b, count: 40_000))])
    }
}

private struct Marks: View {
    @Environment(Model.self) private var model
    @Environment(\.dismiss) private var dismiss
    var image: UIImage, start: [CGPoint], done: ([CGPoint]) -> Void
    @State private var marks: [CGPoint] = []
    @State private var face: FaceParts = [:]
    @State private var zoom = 1.0
    @State private var center = CGPoint.zero
    @State private var held: (index: Int, from: CGPoint)?

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text(T("photoT")).font(.loud(40))
            Text(T("noFace")).foregroundStyle(Color.dim)
            GeometryReader { box in
                let s = box.size.width / max(image.size.width, image.size.height) * zoom
                let view = { (p: CGPoint) in CGPoint(x: (p.x - center.x) * s + box.size.width / 2, y: (p.y - center.y) * s + box.size.width / 2) }
                ZStack {
                    Color.card
                    Image(uiImage: image).resizable().frame(width: image.size.width * s, height: image.size.height * s).position(view(CGPoint(x: image.size.width / 2, y: image.size.height / 2)))
                    ForEach(marks.indices, id: \.self) { i in
                        Group { if i < 2 { Circle().stroke(.black, lineWidth: 6); Circle().stroke(.white, lineWidth: 3) } else { Smile().stroke(.black, style: StrokeStyle(lineWidth: 7, lineCap: .round)); Smile().stroke(Color.mint, style: StrokeStyle(lineWidth: 4, lineCap: .round)) } }
                            .frame(width: i < 2 ? 28 : 52, height: i < 2 ? 28 : 16).position(view(marks[i])).allowsHitTesting(false)
                    }
                    Face(face: face, size: 104).overlay(Circle().stroke(Color.night, lineWidth: 4)).position(x: box.size.width - 62, y: box.size.width - 62).allowsHitTesting(false)
                }
                .clipShape(.rect(cornerRadius: 18)).contentShape(.rect)
                .gesture(DragGesture(minimumDistance: 2).onChanged { d in
                    if held == nil {
                        let near = marks.indices.min { hypot(view(marks[$0]).x - d.startLocation.x, view(marks[$0]).y - d.startLocation.y) < hypot(view(marks[$1]).x - d.startLocation.x, view(marks[$1]).y - d.startLocation.y) } ?? 0
                        let hit = hypot(view(marks[near]).x - d.startLocation.x, view(marks[near]).y - d.startLocation.y) < 48
                        held = hit ? (near, marks[near]) : (-1, center)
                    }
                    guard let h = held else { return }
                    let w = image.size, move = { (p: CGPoint, k: CGFloat) in CGPoint(x: min(max(p.x + d.translation.width / s * k, 0), w.width), y: min(max(p.y + d.translation.height / s * k, 0), w.height)) }
                    if h.index < 0 { center = move(h.from, -1) } else { marks[h.index] = move(h.from, 1) }
                }.onEnded { _ in held = nil; read() })
            }.aspectRatio(1, contentMode: .fit)
            HStack { Image(systemName: "minus.magnifyingglass"); Slider(value: $zoom, in: 1...8).accessibilityLabel(T("zoom")); Image(systemName: "plus.magnifyingglass") }.foregroundStyle(Color.dim)
            Spacer(minLength: 0)
            Button(T("build")) { done(marks) }.buttonStyle(Big(fill: .mint))
            Button(T("cancel")) { dismiss() }.frame(maxWidth: .infinity, minHeight: 44)
        }.padding(20).background(Color.night).foregroundStyle(Color.paper)
            .onAppear {
                guard marks.isEmpty else { return }; marks = start; center = CGPoint(x: image.size.width / 2, y: image.size.height / 2); read()
            }
    }
    private func read() { if let cg = image.cgImage, let f = model.script.readFace(cg, marks: marks) { face = f } }
}
private struct Smile: Shape { func path(in r: CGRect) -> Path { Path { $0.move(to: r.origin); $0.addQuadCurve(to: CGPoint(x: r.maxX, y: r.minY), control: CGPoint(x: r.midX, y: r.maxY * 1.6)) } } }

private struct FaceEditor: View {
    @Environment(Model.self) private var model
    @Environment(\.dismiss) private var dismiss
    @Environment(\.dynamicTypeSize) private var type
    @State var face: FaceParts
    var reference: UIImage?, done: (FaceParts) -> Void
    @State private var part: String
    @State private var options: Options?
    @State private var past: [FaceParts] = []
    @State private var settled: FaceParts
    @State private var picks = 0
    @State private var want: Quests.Prize?
    @State private var shaping = false
    init(face: FaceParts, reference: UIImage?, done: @escaping (FaceParts) -> Void) {
        _face = State(initialValue: face); _settled = State(initialValue: face); _part = State(initialValue: reference == nil ? "look" : "hair"); self.reference = reference; self.done = done
    }

    /// Every change can be undone. A slider counts once, when it is let go.
    private func change(_ to: FaceParts) { guard to != settled else { return }; past = past.suffix(60) + [settled]; show(to) }
    private func show(_ f: FaceParts) { face = f; settled = f; picks += 1 }
    private func told() { AccessibilityNotification.Announcement(model.script.string("faceWords", [json(face)])).post() }

    var body: some View {
        let all = options?.parts ?? [], now = all.first { $0.key == part }, group = now?.group ?? "look", mid = options?.mid ?? 10
        /* One row for the groups and, under it, what each one holds. Colors go over what they paint, not on a page of their own. */
        let groups = all.enumerated().filter { i, p in i == 0 || all[i - 1].group != p.group }.map(\.element), parts = all.filter { p in p.group == group && !p.hidden && (p.needs.map { (face[$0] ?? 0) > 0 } ?? true) }
        /* What would cover the part being picked is taken off meanwhile. */
        let off = Dictionary(uniqueKeysWithValues: (now?.clear ?? []).map { ($0, 0) }), seen = face.merging(off) { $1 }, small = settled.merging(off) { $1 }
        let molds = ["hair", "beard", "glasses", "hat"].contains(part) && (face[part] ?? 0) == 0 ? [] : now?.molds ?? []
        let tint = now.flatMap { n in n.dull.contains(face[part] ?? 0) ? nil : all.first { $0.key == n.tint } }
        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .bottom, spacing: -28) {
                TurningFace(face: seen, size: type.isAccessibilitySize ? 130 : 190) { x, y in let k = model.script.string("faceAt", [x, y, json(seen)]); if all.contains(where: { $0.key == k }) { part = k } }
                if let reference { Image(uiImage: reference).resizable().frame(width: 76, height: 76).clipShape(.circle).overlay(Circle().stroke(Color.night, lineWidth: 4)).accessibilityLabel(T("photoT")) }
                Spacer(minLength: 28)
                VStack(spacing: 8) {
                    Button { if let f: FaceParts = model.script.decode("random") { change(f); fit(now); told() } } label: { Label(T("shuffle"), systemImage: "dice.fill").pill() }
                    Button { if let f = past.popLast() { show(f); fit(now); told() } } label: { Label(T("undo"), systemImage: "arrow.uturn.backward").pill() }.disabled(past.isEmpty).opacity(past.isEmpty ? 0.35 : 1)
                }.fixedSize()
            }.padding(.horizontal, 20).sensoryFeedback(.impact, trigger: picks)
            Text(T(reference != nil && past.isEmpty ? "yours" : "tapFace")).font(.subheadline).foregroundStyle(Color.dim).padding(.horizontal, 20)
            row(part) { ForEach(groups) { g in Button(g.groupName) { part = g.key }.font(.loud(26)).frame(minHeight: 44).foregroundStyle(g.group == group ? Color.paper : Color.dim).overlay(alignment: .bottom) { Rectangle().fill(g.group == group ? Color.pink : .clear).frame(height: 4) }.accessibilityAddTraits(g.group == group ? .isSelected : []).id(g.group) } } to: { group }
            if parts.count > 1 {
                row(part) { ForEach(parts) { p in Button(p.name) { part = p.key }.font(.subheadline.weight(.semibold)).padding(.horizontal, 14).frame(minHeight: 44).background(p.key == part ? Color.paper : Color.raised, in: .capsule).foregroundStyle(p.key == part ? Color.night : Color.paper).accessibilityAddTraits(p.key == part ? .isSelected : []).id(p.key) } } to: { part }
            }
            ScrollView {
                if let tint {
                    row(tint.key) { ForEach(tint.order, id: \.self) { i in
                        Button { change(face.merging([tint.key: i]) { $1 }) } label: { Swatch(hex: tint.colors[i]).frame(width: 38, height: 38).padding(4).overlay(Circle().stroke(face[tint.key] == i ? Color.paper : .clear, lineWidth: 3)) }
                            .accessibilityLabel("\(tint.name): \(tint.names[i])").accessibilityAddTraits(face[tint.key] == i ? .isSelected : []).id(i)
                    } } to: { face[tint.key] ?? 0 }
                }
                if !molds.isEmpty {
                    DisclosureGroup(isExpanded: $shaping) {
                        VStack(spacing: 4) {
                            ForEach(molds) { m in Mold(name: m.name, value: Binding(get: { face[m.key] ?? mid }, set: { face[m.key] = $0 }), mid: mid) { change(face) } }
                            if molds.contains(where: { face[$0.key] ?? mid != mid }) { Button(T("unshape")) { change(face.merging(molds.map { ($0.key, mid) }) { $1 }) }.font(.subheadline.weight(.semibold)).underline().frame(minHeight: 44) }
                        }
                    } label: { Label(T("adjust"), systemImage: "slider.horizontal.3").font(.subheadline.weight(.semibold)).frame(minHeight: 44) }
                        .tint(.paper).padding(.horizontal, 14).padding(.vertical, 2).background(Color.card, in: .rect(cornerRadius: 14)).padding(.horizontal, 20).padding(.bottom, 8)
                }
                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 12), count: type.isAccessibilitySize ? 2 : (now?.colors.isEmpty ?? true) ? 3 : 5), spacing: 12) {
                    ForEach(now?.order ?? [], id: \.self) { i in
                        let whole = now.flatMap { $0.faces.indices.contains(i) ? $0.faces[i] : nil }, shut = Quests.shared.locked(part, i), on = whole.map { $0 == settled } ?? (face[part] == i)
                        Button { if let shut { want = shut } else { change(whole ?? face.merging([part: i]) { $1 }) } } label: {
                            Group {
                                if let c = now?.colors, c.indices.contains(i) { Swatch(hex: c[i]) }
                                else if let whole { Option(face: whole, part: "") }
                                else { Option(face: small.merging([part: i]) { $1 }, part: part) }
                            }.aspectRatio(1, contentMode: .fit).padding(4).opacity(shut == nil ? 1 : 0.45).overlay(Circle().stroke(on ? Color.paper : .clear, lineWidth: 3))
                                .overlay(alignment: .bottomTrailing) { if shut != nil { Image(systemName: "lock.fill").font(.caption.weight(.bold)).frame(width: 26, height: 26).background(Color.raised, in: .circle) } }
                        }.accessibilityLabel((now?.names.indices.contains(i) == true ? now!.names[i] : "") + (shut == nil ? "" : ", " + T("pz_lock"))).accessibilityAddTraits(on ? .isSelected : [])
                    }
                }.padding(.horizontal, 20).padding(.vertical, 4)
            }.id(part)
            HStack(spacing: 10) { Button(T("cancel")) { dismiss() }.buttonStyle(Big(fill: .raised, ink: .paper)); Button(T("done")) { done(face); dismiss() }.buttonStyle(Big()) }.padding(.horizontal, 20)
        }.padding(.vertical, 12).background(Color.night).foregroundStyle(Color.paper)
            .onAppear { if options == nil { options = model.script.decode("options") } }
            .sheet(item: $want) { PrizeSheet(prize: $0).presentationDetents([.height(430)]).presentationBackground(Color.card) }
    }
    /// A page that no longer applies, like the highlights of a shaved head, gives way to the one it hangs from.
    private func fit(_ now: Options.Part?) { if let need = now?.needs, face[need] == 0 { part = need } }
    /// A row that scrolls sideways and keeps the chosen one in sight.
    private func row<C: View, ID: Hashable>(_ watch: String, @ViewBuilder _ content: () -> C, to chosen: () -> ID) -> some View {
        let at = chosen(), content = content()
        return ScrollViewReader { proxy in
            ScrollView(.horizontal) { HStack(spacing: 8) { content }.padding(.horizontal, 20).padding(.vertical, 2) }.scrollIndicators(.hidden)
                .onChange(of: at) { _, to in withAnimation(.snappy) { proxy.scrollTo(to, anchor: .center) } }.onAppear { proxy.scrollTo(at, anchor: .center) }
        }
    }
}
private extension View { func pill() -> some View { font(.subheadline.weight(.semibold)).padding(.horizontal, 14).frame(maxWidth: .infinity, minHeight: 44).background(Color.raised, in: .capsule) } }
private struct Swatch: View {
    let hex: String
    var body: some View { if hex.isEmpty { Circle().strokeBorder(Color.dim, lineWidth: 2).overlay { Image(systemName: "slash.circle").foregroundStyle(Color.dim) } } else { Circle().fill(Color(hex: hex)).overlay(Circle().strokeBorder(.white.opacity(0.18))) } }
}
/// A shape: drag it, or press minus and plus for one step at a time.
private struct Mold: View {
    let name: String
    @Binding var value: Int
    let mid: Int, done: () -> Void
    private func step(_ by: Int) { let to = min(mid * 2, max(0, value + by)); if to != value { value = to; done() } }
    var body: some View {
        VStack(alignment: .leading, spacing: 0) {
            Text(name).font(.footnote).foregroundStyle(Color.dim)
            HStack(spacing: 6) {
                Button { step(-1) } label: { Image(systemName: "minus").frame(width: 44, height: 44).contentShape(.rect) }.buttonRepeatBehavior(.enabled)
                Slider(value: Binding(get: { Double(value) }, set: { value = Int($0.rounded()) }), in: 0...Double(mid * 2)) { moving in if !moving { done() } }.tint(.pink)
                Button { step(1) } label: { Image(systemName: "plus").frame(width: 44, height: 44).contentShape(.rect) }.buttonRepeatBehavior(.enabled)
            }.font(.body.weight(.semibold))
        }
        /* One control for VoiceOver: swipe up or down to change it. */
        .accessibilityElement(children: .ignore).accessibilityLabel(name).accessibilityValue(value == mid ? T("centered") : (value > mid ? "+" : "−") + String(abs(value - mid)))
        .accessibilityAdjustableAction { step($0 == .increment ? 1 : -1) }
    }
}

/// One choice of the creator, drawn when it comes into view.
private struct Option: View {
    let face: FaceParts, part: String
    @State private var image: UIImage?
    var body: some View {
        let model = Model.shared
        ZStack { Circle().fill(Color.raised); if let image { Image(uiImage: image).resizable().clipShape(.circle) } }
            .task(id: "\(face)\(part)\(model.sculpted)") { let i = await model.avatar(later: face, size: 300, close: part); if !Task.isCancelled { image = i } }
    }
}

/// The character in the creator. A finger turns the head, and it comes back on its own. A tap opens what was touched.
private struct TurningFace: View {
    let face: FaceParts, size: CGFloat, touched: (Double, Double) -> Void
    @Environment(\.accessibilityReduceMotion) private var still
    @State private var turn: Double?
    @State private var back: Task<Void, Never>?
    var body: some View {
        let model = Model.shared
        Image(uiImage: turn.map { model.avatar(face, turn: $0) } ?? model.avatar(face, size: 400)).resizable().frame(width: size, height: size).clipShape(.circle).contentShape(.circle)
            .accessibilityLabel(model.script.string("faceWords", [json(face)])).accessibilityAddTraits(.isImage)
            .onTapGesture(coordinateSpace: .local) { p in touched(p.x / size * 100, p.y / size * 100) }
            .gesture(DragGesture(minimumDistance: 6).onChanged { v in back?.cancel(); turn = max(-0.6, min(0.6, 0.2 - v.translation.width / 170)) }.onEnded { _ in
                if still { turn = nil; return }
                back = Task { while let t = turn, abs(t - 0.2) > 0.02, !Task.isCancelled { turn = 0.2 + (t - 0.2) * 0.8; try? await Task.sleep(for: .milliseconds(16)) }; if !Task.isCancelled { turn = nil } }
            })
    }
}
