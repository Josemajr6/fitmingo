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
    @State private var editing: Edit?
    @State private var leaving = false
    @State private var blocked = false
    struct Edit: Identifiable { let id = UUID(); var face: FaceParts }

    var body: some View {
        NavigationStack {
            ScrollViewReader { proxy in Form {
                if !settings { Section {
                    VStack(spacing: 14) {
                        Face(face: draft.face, size: 148).onTapGesture { editing = Edit(face: draft.face) }.accessibilityHidden(true)
                        Button(T("faceEdit")) { editing = Edit(face: draft.face) }.buttonStyle(Big())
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
        .fullScreenCover(item: $editing) { e in FaceEditor(face: e.face) { draft.face = $0 } }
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
}

private struct FaceEditor: View {
    @Environment(Model.self) private var model
    @Environment(\.dismiss) private var dismiss
    @Environment(\.dynamicTypeSize) private var type
    @State var face: FaceParts
    var done: (FaceParts) -> Void
    @State private var part: String
    @State private var options: Options?
    @State private var past: [FaceParts] = []
    @State private var settled: FaceParts
    @State private var picks = 0
    @State private var want: Quests.Prize?
    @State private var shaping = false
    init(face: FaceParts, done: @escaping (FaceParts) -> Void) {
        _face = State(initialValue: face); _settled = State(initialValue: face); _part = State(initialValue: "look"); self.done = done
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
                Spacer(minLength: 28)
                VStack(spacing: 8) {
                    Button { if let f: FaceParts = model.script.decode("random") { change(f); fit(now); told() } } label: { Label(T("shuffle"), systemImage: "dice.fill").pill() }
                    Button { if let f = past.popLast() { show(f); fit(now); told() } } label: { Label(T("undo"), systemImage: "arrow.uturn.backward").pill() }.disabled(past.isEmpty).opacity(past.isEmpty ? 0.35 : 1)
                }.fixedSize()
            }.padding(.horizontal, 20).sensoryFeedback(.impact, trigger: picks)
            Text(T("tapFace")).font(.subheadline).foregroundStyle(Color.dim).padding(.horizontal, 20)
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
        .accessibilityElement(children: .ignore).accessibilityLabel(name).accessibilityAdjustableAction { step($0 == .increment ? 1 : -1) }
        .accessibilityValue(Text(verbatim: value == mid ? T("centered") : (value > mid ? "+" : "−") + String(abs(value - mid))))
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
