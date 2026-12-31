import PhotosUI
import SwiftUI
import Vision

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
    @State private var photo: Photo?
    @State private var item: PhotosPickerItem?
    @State private var leaving = false
    @State private var blocked = false
    struct Edit: Identifiable { let id = UUID(); var face: FaceParts; var reference: UIImage? }
    struct Photo: Identifiable { let id = UUID(); var image: UIImage, marks: [CGPoint], found: Bool }

    var body: some View {
        let usePhoto = T("usePhoto")
        NavigationStack {
            ScrollViewReader { proxy in Form {
                if !settings { Section {
                    VStack(spacing: 14) {
                        Face(face: draft.face, size: 148)
                        HStack(spacing: 10) {
                            Button(T("editFace")) { editing = Edit(face: draft.face, reference: nil) }.buttonStyle(Big(fill: .raised, ink: .paper))
                            PhotosPicker(selection: $item, matching: .images) { Text(usePhoto).multilineTextAlignment(.center) }.buttonStyle(Big(fill: .raised, ink: .paper))
                        }.font(.subheadline)
                        if photoBad { Notice(text: T("photoBad")) }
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
        .fullScreenCover(item: $editing) { e in FaceEditor(face: e.face, reference: e.reference) { draft.face = $0 } }
        .fullScreenCover(item: $photo) { p in Marks(photo: p) { face, small in photo = nil; Task { try? await Task.sleep(for: .milliseconds(450)); editing = Edit(face: face, reference: small) } } }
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
        let k = min(1, 1600 / max(raw.size.width, raw.size.height)), size = CGSize(width: (raw.size.width * k).rounded(), height: (raw.size.height * k).rounded()), f = UIGraphicsImageRendererFormat(); f.scale = 1; f.opaque = true
        let image = UIGraphicsImageRenderer(size: size, format: f).image { _ in raw.draw(in: CGRect(origin: .zero, size: size)) }
        if let m = await findFace(image) { photo = Photo(image: image, marks: m, found: true) }
        else { let c = CGPoint(x: size.width / 2, y: size.height / 2), q = min(size.width, size.height); photo = Photo(image: image, marks: [CGPoint(x: c.x - q * 0.13, y: c.y - q * 0.08), CGPoint(x: c.x + q * 0.13, y: c.y - q * 0.08), CGPoint(x: c.x, y: c.y + q * 0.3)], found: false) }
    }
}

/// Finds both pupils and the chin of the largest face, on the device. Points are in image pixels from the top left.
private func findFace(_ image: UIImage) async -> [CGPoint]? {
    guard let cg = image.cgImage else { return nil }
    return await Task.detached {
        let request = VNDetectFaceLandmarksRequest()
        #if targetEnvironment(simulator)
        request.setValue(true, forKey: "usesCPUOnly") // the simulator has no neural engine
        #endif
        try? VNImageRequestHandler(cgImage: cg).perform([request])
        let size = CGSize(width: cg.width, height: cg.height)
        guard let face = request.results?.max(by: { $0.boundingBox.width < $1.boundingBox.width }), let marks = face.landmarks, let jaw = marks.faceContour?.pointsInImage(imageSize: size), let l = marks.leftPupil?.pointsInImage(imageSize: size).first ?? marks.leftEye.map({ mean($0.pointsInImage(imageSize: size)) }), let r = marks.rightPupil?.pointsInImage(imageSize: size).first ?? marks.rightEye.map({ mean($0.pointsInImage(imageSize: size)) }) else { return nil }
        let eyes = [l, r].sorted { $0.x < $1.x }, mid = CGPoint(x: (l.x + r.x) / 2, y: (l.y + r.y) / 2)
        guard let chin = jaw.max(by: { hypot($0.x - mid.x, $0.y - mid.y) < hypot($1.x - mid.x, $1.y - mid.y) }), eyes[1].x - eyes[0].x > 8 else { return nil }
        return [eyes[0], eyes[1], chin].map { CGPoint(x: $0.x, y: size.height - $0.y) }
    }.value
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
    var photo: CharacterForm.Photo, done: (FaceParts, UIImage) -> Void
    @State private var marks: [CGPoint] = []
    @State private var face: FaceParts = [:]
    @State private var zoom = 1.0
    @State private var center = CGPoint.zero
    @State private var held: (index: Int, from: CGPoint)?

    var body: some View {
        VStack(alignment: .leading, spacing: 16) {
            Text(T("photoT")).font(.loud(40))
            Text(T(photo.found ? "autoFace" : "photoHow")).foregroundStyle(Color.dim)
            GeometryReader { box in
                let s = box.size.width / max(photo.image.size.width, photo.image.size.height) * zoom
                let view = { (p: CGPoint) in CGPoint(x: (p.x - center.x) * s + box.size.width / 2, y: (p.y - center.y) * s + box.size.width / 2) }
                ZStack {
                    Color.card
                    Image(uiImage: photo.image).resizable().frame(width: photo.image.size.width * s, height: photo.image.size.height * s).position(view(CGPoint(x: photo.image.size.width / 2, y: photo.image.size.height / 2)))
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
                    let w = photo.image.size, move = { (p: CGPoint, k: CGFloat) in CGPoint(x: min(max(p.x + d.translation.width / s * k, 0), w.width), y: min(max(p.y + d.translation.height / s * k, 0), w.height)) }
                    if h.index < 0 { center = move(h.from, -1) } else { marks[h.index] = move(h.from, 1) }
                }.onEnded { _ in held = nil; read() })
            }.aspectRatio(1, contentMode: .fit)
            HStack { Image(systemName: "minus.magnifyingglass"); Slider(value: $zoom, in: 1...8).accessibilityLabel(T("zoom")); Image(systemName: "plus.magnifyingglass") }.foregroundStyle(Color.dim)
            Spacer(minLength: 0)
            Button(T("build")) { done(face, small()) }.buttonStyle(Big(fill: .mint))
            Button(T("cancel")) { dismiss() }.frame(maxWidth: .infinity, minHeight: 44)
        }.padding(20).background(Color.night).foregroundStyle(Color.paper)
            .onAppear {
                guard marks.isEmpty else { return }; marks = photo.marks; center = mean(marks)
                let span = hypot(marks[2].x - (marks[0].x + marks[1].x) / 2, marks[2].y - (marks[0].y + marks[1].y) / 2)
                zoom = photo.found ? min(8, max(1, max(photo.image.size.width, photo.image.size.height) / (span * 3.4))) : 1; if zoom == 1 { center = CGPoint(x: photo.image.size.width / 2, y: photo.image.size.height / 2) }
                read()
            }
    }
    private func read() { if let cg = photo.image.cgImage, let f = model.script.readFace(cg, marks: marks) { face = f } }
    private func small() -> UIImage {
        let c = mean(marks), q = hypot(marks[2].x - c.x, marks[2].y - c.y) * 5, f = UIGraphicsImageRendererFormat(); f.scale = 1
        return UIGraphicsImageRenderer(size: CGSize(width: 240, height: 240), format: f).image { _ in let k = 240 / max(q, 1); photo.image.draw(in: CGRect(x: 120 - c.x * k, y: 120 - c.y * k, width: photo.image.size.width * k, height: photo.image.size.height * k)) }
    }
}
private struct Smile: Shape { func path(in r: CGRect) -> Path { Path { $0.move(to: r.origin); $0.addQuadCurve(to: CGPoint(x: r.maxX, y: r.minY), control: CGPoint(x: r.midX, y: r.maxY * 1.6)) } } }

private struct FaceEditor: View {
    @Environment(Model.self) private var model
    @Environment(\.dismiss) private var dismiss
    @State var face: FaceParts
    var reference: UIImage?, done: (FaceParts) -> Void
    @State private var part: String
    @State private var options: Options?
    @State private var past: [FaceParts] = []
    @State private var settled: FaceParts
    @State private var picks = 0
    @State private var want: Quests.Prize?
    init(face: FaceParts, reference: UIImage?, done: @escaping (FaceParts) -> Void) {
        _face = State(initialValue: face); _settled = State(initialValue: face); _part = State(initialValue: reference == nil ? "look" : "hair"); self.reference = reference; self.done = done
    }

    /// Every change can be undone. A slider counts once, when it is let go.
    private func change(_ to: FaceParts) { guard to != settled else { return }; past = past.suffix(60) + [settled]; face = to; settled = to; picks += 1 }

    var body: some View {
        let all = options?.parts ?? [], now = all.first { $0.key == part }, group = now?.group ?? "look", mid = options?.mid ?? 10
        /* One row for the groups and, under it, what each one holds. */
        let groups = all.enumerated().filter { i, p in i == 0 || all[i - 1].group != p.group }.map(\.element), parts = all.filter { p in p.group == group && (p.needs.map { (face[$0] ?? 0) > 0 } ?? true) }
        /* What would cover the part being picked is taken off meanwhile. */
        let off = Dictionary(uniqueKeysWithValues: (now?.clear ?? []).map { ($0, 0) }), seen = face.merging(off) { $1 }, small = settled.merging(off) { $1 }
        let molds = ["hair", "beard", "glasses", "hat"].contains(part) && (face[part] ?? 0) == 0 ? [] : now?.molds ?? []
        VStack(alignment: .leading, spacing: 14) {
            if reference != nil { Text(T("fromPhoto")).font(.subheadline).foregroundStyle(Color.dim).padding(.horizontal, 20) }
            HStack(alignment: .bottom, spacing: -28) {
                TurningFace(face: seen)
                if let reference { Image(uiImage: reference).resizable().frame(width: 84, height: 84).clipShape(.circle).overlay(Circle().stroke(Color.night, lineWidth: 4)).accessibilityLabel(T("photoT")) }
                Spacer(minLength: 28)
                VStack(spacing: 8) {
                    Button { if let f: FaceParts = model.script.decode("random") { change(f); if let need = now?.needs, face[need] == 0 { part = need } } } label: { Label(T("shuffle"), systemImage: "dice.fill").pill() }
                    Button { if let f = past.popLast() { face = f; settled = f; picks += 1; if let need = now?.needs, face[need] == 0 { part = need } } } label: { Label(T("undo"), systemImage: "arrow.uturn.backward").pill() }.disabled(past.isEmpty).opacity(past.isEmpty ? 0.35 : 1)
                }.fixedSize()
            }.padding(.horizontal, 20).sensoryFeedback(.impact, trigger: picks)
            ScrollView(.horizontal) {
                HStack(spacing: 22) { ForEach(groups) { g in Button(g.groupName) { part = g.key }.font(.loud(26)).frame(minHeight: 44).foregroundStyle(g.group == group ? Color.paper : Color.dim).overlay(alignment: .bottom) { Rectangle().fill(g.group == group ? Color.pink : .clear).frame(height: 4) }.accessibilityAddTraits(g.group == group ? .isSelected : []) } }.padding(.horizontal, 20)
            }.scrollIndicators(.hidden)
            if parts.count > 1 {
                ScrollView(.horizontal) {
                    HStack(spacing: 8) { ForEach(parts) { p in Button(p.name) { part = p.key }.font(.subheadline.weight(.semibold)).padding(.horizontal, 14).frame(height: 44).background(p.key == part ? Color.paper : Color.raised, in: .capsule).foregroundStyle(p.key == part ? Color.night : Color.paper).accessibilityAddTraits(p.key == part ? .isSelected : []) } }.padding(.horizontal, 20)
                }.scrollIndicators(.hidden)
            }
            ScrollView {
                if !molds.isEmpty {
                    LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 20), count: 2), alignment: .leading, spacing: 6) {
                        ForEach(molds) { m in
                            VStack(alignment: .leading, spacing: 0) {
                                Text(m.name).font(.footnote).foregroundStyle(Color.dim).accessibilityHidden(true)
                                Slider(value: Binding(get: { Double(face[m.key] ?? mid) }, set: { face[m.key] = Int($0.rounded()) }), in: 0...Double(mid * 2)) { moving in if !moving { change(face) } }.tint(.pink).accessibilityLabel(m.name)
                            }
                        }
                        if molds.contains(where: { face[$0.key] ?? mid != mid }) { Button(T("unshape")) { change(face.merging(molds.map { ($0.key, mid) }) { $1 }) }.font(.subheadline.weight(.semibold)).underline().frame(minHeight: 44) }
                    }.padding(.horizontal, 20).padding(.bottom, 8)
                }
                LazyVGrid(columns: Array(repeating: GridItem(.flexible(), spacing: 12), count: (now?.colors.isEmpty ?? true) ? 3 : 5), spacing: 12) {
                    ForEach(now?.order ?? [], id: \.self) { i in
                        let whole = now.flatMap { $0.faces.indices.contains(i) ? $0.faces[i] : nil }, shut = Quests.shared.locked(part, i), on = whole.map { $0 == settled } ?? (face[part] == i)
                        Button { if let shut { want = shut } else { change(whole ?? face.merging([part: i]) { $1 }) } } label: {
                            Group {
                                if let c = now?.colors, c.indices.contains(i) { if c[i].isEmpty { Circle().strokeBorder(Color.dim, lineWidth: 2).overlay { Image(systemName: "slash.circle").foregroundStyle(Color.dim) } } else { Circle().fill(Color(hex: c[i])) } }
                                else if let whole { Option(face: whole, part: "") }
                                else { Option(face: small.merging([part: i]) { $1 }, part: part) }
                            }.aspectRatio(1, contentMode: .fit).padding(4).opacity(shut == nil ? 1 : 0.45).overlay(Circle().stroke(on ? Color.paper : .clear, lineWidth: 3))
                                .overlay(alignment: .bottomTrailing) { if shut != nil { Image(systemName: "lock.fill").font(.caption.weight(.bold)).frame(width: 26, height: 26).background(Color.raised, in: .circle) } }
                        }.accessibilityLabel("\(now?.name ?? ""), \(T("option", ["n": i + 1]))\(shut == nil ? "" : ", " + T("pz_lock"))").accessibilityAddTraits(on ? .isSelected : [])
                    }
                }.padding(.horizontal, 20).padding(.vertical, 4)
            }.id(part)
            HStack(spacing: 10) { Button(T("cancel")) { dismiss() }.buttonStyle(Big(fill: .raised, ink: .paper)); Button(T("done")) { done(face); dismiss() }.buttonStyle(Big()) }.padding(.horizontal, 20)
        }.padding(.vertical, 16).background(Color.night).foregroundStyle(Color.paper)
            .onAppear { if options == nil { options = model.script.decode("options") } }
            .sheet(item: $want) { PrizeSheet(prize: $0).presentationDetents([.height(430)]).presentationBackground(Color.card) }
    }
}
private extension View { func pill() -> some View { font(.subheadline.weight(.semibold)).padding(.horizontal, 14).frame(maxWidth: .infinity, minHeight: 44).background(Color.raised, in: .capsule) } }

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

/// The character in the creator. A finger turns the head, and it comes back on its own.
private struct TurningFace: View {
    let face: FaceParts
    @State private var turn: Double?
    @State private var back: Task<Void, Never>?
    var body: some View {
        let model = Model.shared
        Image(uiImage: turn.map { model.avatar(face, turn: $0) } ?? model.avatar(face, size: 400)).resizable().frame(width: 200, height: 200).clipShape(.circle).contentShape(.circle).accessibilityHidden(true)
            .gesture(DragGesture(minimumDistance: 4).onChanged { v in back?.cancel(); turn = max(-0.6, min(0.6, 0.2 - v.translation.width / 170)) }.onEnded { _ in
                back = Task { while let t = turn, abs(t - 0.2) > 0.02, !Task.isCancelled { turn = 0.2 + (t - 0.2) * 0.8; try? await Task.sleep(for: .milliseconds(16)) }; if !Task.isCancelled { turn = nil } }
            })
    }
}
