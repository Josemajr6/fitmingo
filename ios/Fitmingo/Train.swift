import SwiftUI

struct Train: View {
    @Environment(Model.self) private var model
    var body: some View { if model.draft != nil, !model.folded { Active() } else { Pick() } }
}

private struct Pick: View {
    @Environment(Model.self) private var model
    @State private var open: Routine?
    /// What to start once the person agrees to drop the workout under way.
    @State private var clash: (() -> Void)?
    private func begin(_ go: @escaping () -> Void) { if model.draft == nil { go() } else { clash = go; clashing = true } }
    @State private var clashing = false
    @State private var full = false
    var body: some View {
        @Bindable var model = model
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 12) {
                    HStack(spacing: 12) {
                        tile("emptyW", "bolt.fill", .lilac) { begin { model.startEmpty() } }
                        tile("newRoutine", "plus", .mint) { Task { if await model.room() { model.edit(nil) } else { full = true } } }
                    }.fixedSize(horizontal: false, vertical: true)
                    Text(T("myRoutines")).font(.title3.weight(.semibold)).padding(.top, 12).accessibilityAddTraits(.isHeader)
                    ForEach(model.routines) { r in card(r) }
                    if model.routines.isEmpty { Text(T("noRoutines")).foregroundStyle(Color.dim) }
                }.padding(16)
            }.background(Color.night).navigationTitle(T("train")).refreshable { await model.sync() }
                .toolbar { if !model.demo { Button { Task { await model.sync() } } label: { if model.syncing { ProgressView() } else { Image(systemName: "arrow.clockwise") } }.accessibilityLabel(T("refresh")).disabled(model.syncing) } }
                .sheet(item: $open) { r in RoutinePage(routine: r) { begin { model.start(r) } } }
                .confirmationDialog(T("clashQ"), isPresented: $clashing, titleVisibility: .visible) {
                    Button(T("backTo")) { model.folded = false }
                    Button(T("clashNew"), role: .destructive) { model.skipRest(); model.draft = nil; clash?(); clash = nil }
                }
                .modifier(Full(on: $full))
                .fullScreenCover(isPresented: Binding(get: { model.editing != nil && open == nil }, set: { if !$0 { model.editing = nil } })) { RoutineEditor() }
        }
    }
    private func tile(_ key: String, _ icon: String, _ color: Color, _ go: @escaping () -> Void) -> some View {
        Button(action: go) {
            VStack(alignment: .leading, spacing: 18) {
                Image(systemName: icon).font(.title2.weight(.bold)).accessibilityHidden(true)
                Text(T(key)).font(.loud(28)).multilineTextAlignment(.leading).minimumScaleFactor(0.7).frame(maxHeight: .infinity, alignment: .bottom)
            }.padding(16).frame(maxWidth: .infinity, minHeight: 118, maxHeight: .infinity, alignment: .leading).background(color, in: .rect(cornerRadius: 18)).foregroundStyle(Color.night)
        }.buttonStyle(Press())
    }
    private func card(_ r: Routine) -> some View {
        VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .top) {
                Button { open = r } label: {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(r.title).font(.loud(28)).lineLimit(2)
                        Text(r.names.joined(separator: ", ")).font(.subheadline).foregroundStyle(Color.dim).lineLimit(2)
                    }.multilineTextAlignment(.leading).frame(maxWidth: .infinity, alignment: .leading).contentShape(.rect)
                }
                RoutineMenu(routine: r) { model.edit(r) }
            }
            HStack(spacing: 8) { ForEach(Array(r.titles.prefix(4).enumerated()), id: \.offset) { Figure(title: $0.element, size: 58) } }
            Button(T("startRoutine")) { begin { model.start(r) } }.buttonStyle(Big(fill: .pink))
        }.card()
    }
}

/// What a routine holds, before starting it.
private struct RoutinePage: View {
    @Environment(Model.self) private var model
    @Environment(\.dismiss) private var dismiss
    var routine: Routine, start: () -> Void
    @State private var how: String?
    var body: some View {
        let d: Draft? = model.script.decode("routineEdit", [routine.json])
        ScrollView {
            VStack(alignment: .leading, spacing: 18) {
                HStack { Button(T("close")) { dismiss() }; Spacer(); RoutineMenu(routine: routine, done: { dismiss() }) { dismiss(); model.edit(routine) } }.frame(minHeight: 44)
                Text(routine.title).font(.loud(44, .largeTitle))
                Button(T("startRoutine")) { dismiss(); start() }.buttonStyle(Big(fill: .pink))
                ForEach(Array((d?.ex ?? []).enumerated()), id: \.offset) { _, x in
                    Button { how = x.title } label: {
                        HStack(alignment: .top, spacing: 14) {
                            Figure(title: x.title, size: 60)
                            VStack(alignment: .leading, spacing: 4) {
                                Text(model.about(x.title).name).font(.headline)
                                ForEach(Array(x.sets.enumerated()), id: \.offset) { n, s in Text(line(n, s, x)).font(.subheadline).foregroundStyle(Color.dim).monospacedDigit() }
                            }.multilineTextAlignment(.leading); Spacer(minLength: 0)
                        }.contentShape(.rect)
                    }.buttonStyle(Press())
                }
            }.padding(20)
        }.background(Color.night).foregroundStyle(Color.paper).sheet(item: Binding(get: { how.map(Titled.init) }, set: { how = $0?.id })) { ExercisePage(title: $0.id) }
    }
    private func line(_ n: Int, _ s: Draft.Entry, _ x: Draft.Exercise) -> String {
        let c = x.c, a = s.a.isEmpty ? nil : s.a + " " + (c ? x.only == "a" ? "s" : "min" : model.profile.unit), b = s.b.isEmpty ? nil : c ? s.b + " km" : x.only == "b" ? s.b + " reps" : s.b
        return "\(n + 1).  " + ([a, b].compactMap { $0 }.joined(separator: c ? ", " : " × ")).ifEmpty("–")
    }
}
private extension String { func ifEmpty(_ other: String) -> String { isEmpty ? other : self } }
struct Titled: Identifiable { var id: String }

// MARK: the exercise block, used in a live workout and in the routine editor

@MainActor private func clock(_ s: Int) -> String { s == 0 ? T("restOff") : s < 60 ? "\(s) s" : s % 60 == 0 ? "\(s / 60) min" : "\(s / 60) min \(s % 60) s" }

private struct ExerciseBlock: View {
    @Environment(Model.self) private var model
    @Binding var draft: Draft
    var e: Int, live: Bool
    /// A workout already done has no rests.
    var past = false
    var focus: FocusState<String?>.Binding
    @State private var resting = false
    @State private var gold: Won?
    @State private var noting = false
    var info: (String) -> Void, swap: (Int) -> Void, tick: (Int, Int) -> Void = { _, _ in }

    var body: some View {
        if draft.ex.indices.contains(e) {
            let x = draft.ex[e], name = model.about(x.title).name
            VStack(alignment: .leading, spacing: 8) {
                HStack(spacing: 12) {
                    Button { info(x.title) } label: { HStack(spacing: 12) { Figure(title: x.title, size: 48); Text(name).font(.headline).foregroundStyle(Color.pink).multilineTextAlignment(.leading) } }.buttonStyle(Press()).accessibilityHint(T("howTo"))
                    Spacer(minLength: 0)
                    Menu {
                        Button { info(x.title) } label: { Label(T("howTo"), systemImage: "figure.strengthtraining.traditional") }
                        if !x.c { Button { draft.ex[e].sets.insert(.init(type: "warmup", prev: "", a: "", b: "", done: false), at: 0) } label: { Label(T("addWarm"), systemImage: "flame") } }
                        Button { swap(e) } label: { Label(T("replace"), systemImage: "arrow.triangle.2.circlepath") }
                        if e > 0 { Button { withAnimation { draft.ex.swapAt(e, e - 1) } } label: { Label(T("up"), systemImage: "arrow.up") } }
                        if e < draft.ex.count - 1 { Button { withAnimation { draft.ex.swapAt(e, e + 1) } } label: { Label(T("down"), systemImage: "arrow.down") } }
                        Button(role: .destructive) { focus.wrappedValue = nil; _ = withAnimation { draft.ex.remove(at: e) } } label: { Label(T("removeEx"), systemImage: "trash") }
                    } label: { Image(systemName: "ellipsis").frame(width: 44, height: 44).contentShape(.rect) }.accessibilityLabel("\(name), \(T("more"))")
                }
                HStack(spacing: 8) {
                    if !past { chip(x.rest == 0 ? T("restOff") : T("restOf", ["t": clock(x.rest)]), "timer") { resting = true } }
                    if canNote(x), !noting { chip(T("note"), "note.text.badge.plus") { noting = true } }
                }
                ForEach(x.pinned ?? [], id: \.self) { n in Label(n, systemImage: "pin.fill").font(.subheadline).foregroundStyle(Color.dim) }
                if canNote(x), noting || x.note?.isEmpty == false {
                    TextField(T("notePh"), text: Binding(get: { draft.ex.indices.contains(e) ? draft.ex[e].note ?? "" : "" }, set: { if draft.ex.indices.contains(e) { draft.ex[e].note = String($0.prefix(500)) } }), axis: .vertical).font(.subheadline).lineLimit(1...5).padding(12).background(Color.card, in: .rect(cornerRadius: 10)).focused(focus, equals: "\(e).note").onAppear { if noting, x.note?.isEmpty != false { let me = "\(e).note"; Task { try? await Task.sleep(for: .milliseconds(60)); focus.wrappedValue = me } } }.accessibilityLabel("\(name), \(T("note"))")
                }
                HStack(spacing: 8) {
                    Text(T("set")).frame(width: 40); if live { Text(T("prev")).frame(maxWidth: .infinity, alignment: .leading) } else { Spacer() }
                    if x.only != "b" { Text(x.c ? T(x.only == "a" ? "secs" : "minutes") : model.profile.unit).frame(width: live ? 72 : 100) }; if x.only != "a" { Text(x.c ? T("km") : T("reps")).frame(width: live ? 60 : 100) }; if live { Text("").frame(width: 44) }
                }.font(.caption).foregroundStyle(Color.dim).accessibilityHidden(true)
                ForEach(x.sets.indices, id: \.self) { s in row(s, x, name) }
                Button { var n = x.sets.last ?? .init(type: "normal", prev: "", a: "", b: "", done: false); n.type = "normal"; n.prev = ""; n.done = false; draft.ex[e].sets.append(n) } label: { Label(T("addSet"), systemImage: "plus").font(.subheadline.weight(.semibold)).frame(maxWidth: .infinity, minHeight: 44).background(Color.raised, in: .rect(cornerRadius: 10)) }.buttonStyle(Press())
            }.sheet(item: $gold) { MedalSheet(list: $0.list) }.sheet(isPresented: $resting) { RestWheel(name: name, seconds: Binding(get: { draft.ex.indices.contains(e) ? draft.ex[e].rest : 0 }, set: { if draft.ex.indices.contains(e) { draft.ex[e].rest = $0 } })) }
        }
    }
    /// Hevy keeps pinned notes apart; those are shown but not edited here.
    private func canNote(_ x: Draft.Exercise) -> Bool { live || x.pinned?.isEmpty != false }
    private func chip(_ text: String, _ icon: String, _ go: @escaping () -> Void) -> some View { Button(action: go) { Label(text, systemImage: icon).font(.subheadline).padding(.horizontal, 12).frame(height: 36).background(Color.raised, in: .capsule).frame(minHeight: 44).contentShape(.rect) }.buttonStyle(Press()) }

    private func row(_ s: Int, _ x: Draft.Exercise, _ name: String) -> some View {
        let set = x.sets[s], normal = set.type == "normal", number = x.sets.prefix(s + 1).filter { $0.type != "warmup" }.count, label = "\(name), \(T("set")) \(s + 1)"
        return HStack(spacing: 8) {
            if live, let won = model.medals["\(e).\(s)"] {
                Button { gold = Won(list: won) } label: { MedalMark().frame(width: 40, height: 44).contentShape(.rect) }.buttonStyle(Press()).accessibilityLabel("\(label), \(T("md_new"))")
            } else { Menu {
                ForEach(["normal", "warmup", "dropset", "failure"], id: \.self) { t in Button { put(s) { $0.type = t } } label: { if t == set.type { Label(T("t_" + t), systemImage: "checkmark") } else { Text(T("t_" + t)) } } }
                Divider()
                Button(role: .destructive) { focus.wrappedValue = nil; if draft.ex.indices.contains(e), draft.ex[e].sets.indices.contains(s) { draft.ex[e].sets.remove(at: s) } } label: { Label(T("removeSet"), systemImage: "trash") }
            } label: {
                Text(normal ? "\(number)" : T("tl_" + set.type)).fontWeight(.bold).foregroundStyle(set.type == "warmup" ? Color.sun : set.type == "dropset" ? Color.lilac : set.type == "failure" ? Color.pink : Color.paper).frame(width: 40, height: 44).contentShape(.rect)
            }.accessibilityLabel("\(label), \(T("t_" + set.type))") }
            if live { Text(set.prev.isEmpty ? "–" : set.prev).font(.subheadline).foregroundStyle(Color.dim).lineLimit(1).minimumScaleFactor(0.7).frame(maxWidth: .infinity, alignment: .leading) } else { Spacer() }
            if x.only != "b" { field(s, \.a, "a", live ? 72 : 100, "\(label), \(x.c ? T(x.only == "a" ? "secs" : "minutes") : model.profile.unit)", set.done) }
            if x.only != "a" { field(s, \.b, "b", live ? 60 : 100, "\(label), \(x.c ? T("km") : T("reps"))", set.done) }
            if live {
                Button { tick(e, s) } label: {
                    Image(systemName: "checkmark").fontWeight(.bold).frame(width: 44, height: 44).foregroundStyle(set.done ? Color.night : Color.dim).background(set.done ? Color.mint : Color.raised, in: .rect(cornerRadius: 10))
                }.accessibilityLabel(label).accessibilityRemoveTraits(set.done ? [] : .isSelected).accessibilityAddTraits(set.done ? .isSelected : [])
            }
        }.monospacedDigit().padding(.vertical, 3).background(set.done ? Color.mint.opacity(0.16) : .clear, in: .rect(cornerRadius: 10))
    }
    private func put(_ s: Int, _ change: (inout Draft.Entry) -> Void) { if draft.ex.indices.contains(e), draft.ex[e].sets.indices.contains(s) { change(&draft.ex[e].sets[s]) } }
    private func field(_ s: Int, _ key: WritableKeyPath<Draft.Entry, String>, _ tag: String, _ width: CGFloat, _ label: String, _ done: Bool) -> some View {
        NumberField(text: Binding(get: { draft.ex.indices.contains(e) && draft.ex[e].sets.indices.contains(s) ? draft.ex[e].sets[s][keyPath: key] : "" }, set: { v in put(s) { $0[keyPath: key] = v } }),
                    proposed: live && !done && draft.ex.indices.contains(e) && draft.ex[e].sets.indices.contains(s) && draft.ex[e].sets[s].own != true, live: live, id: "\(e).\(s).\(tag)", focus: focus) { put(s) { $0.own = true } }
            .frame(width: width, height: 44).background(done ? .clear : Color.raised, in: .rect(cornerRadius: 10)).accessibilityLabel(label)
    }
}

/// Weight, reps, time or distance of one set. In a workout the number that was there steps aside for the one being typed, and comes back if
/// nothing is typed. In the editors it is selected instead, so it can also be erased.
private struct NumberField: View {
    @Binding var text: String
    var proposed: Bool, live: Bool, id: String
    var focus: FocusState<String?>.Binding
    var typed: () -> Void
    @State private var now: String?
    @State private var was = ""
    private var on: Bool { live && focus.wrappedValue == id }
    var body: some View {
        TextField("", text: Binding(get: { on ? now ?? "" : text }, set: { v in
            let new = String(v.prefix(7))
            if !live { text = new } else if on, new != now ?? "" { now = new; text = new.isEmpty ? was : new; if !new.isEmpty { typed() } }
        }), prompt: Text(on ? was.isEmpty ? text : was : "").foregroundStyle(Color.dim))
        .keyboardType(.decimalPad).multilineTextAlignment(.center).font(.body.weight(.semibold)).foregroundStyle(proposed && !on ? Color.dim : Color.paper)
        .focused(focus, equals: id)
        .onChange(of: focus.wrappedValue == id) { _, here in was = here ? text : ""; now = nil }
        .onReceive(NotificationCenter.default.publisher(for: UITextField.textDidBeginEditingNotification)) { n in
            if !live, focus.wrappedValue == id, let field = n.object as? UITextField { DispatchQueue.main.async { field.selectAll(nil) } }
        }
    }
}

/// The way Hevy writes a length of time: 13s, 2min 30s, 1h 3min 5s.
@MainActor func span(_ seconds: Int, exact: Bool = true) -> String {
    let s = max(0, seconds), h = s / 3600, m = s / 60 % 60
    return [h > 0 ? "\(h)h" : nil, m > 0 || h > 0 || !exact ? "\(m)min" : nil, exact ? "\(s % 60)s" : nil].compactMap(\.self).joined(separator: " ")
}
/// The session's time, second by second.
private struct Elapsed: View {
    var start: Double
    var body: some View { TimelineView(.periodic(from: Date(timeIntervalSince1970: start / 1000), by: 1)) { c in Text(span(Int((c.date.timeIntervalSince1970 - start / 1000 + 0.05).rounded(.down)))).monospacedDigit() } }
}
/// Hours and minutes. While the workout is live it also says when it would have started.
private struct DurationWheel: View {
    @Environment(Model.self) private var model
    @Environment(\.dismiss) private var dismiss
    var minutes: Int, live: Bool, set: (Int) -> Void
    @State private var h: Int
    @State private var m: Int
    init(minutes: Int, live: Bool, set: @escaping (Int) -> Void) { let v = min(599, max(live ? 0 : 1, minutes)); self.minutes = v; self.live = live; self.set = set; _h = State(initialValue: v / 60); _m = State(initialValue: v % 60) }
    var body: some View {
        VStack(spacing: 6) {
            Text(T("editDur")).font(.headline).padding(.top, 22)
            if live {
                let at = Date.now.addingTimeInterval(Double(-(h * 60 + m)) * 60), today = Calendar.current.isDateInToday(at)
                Text(T(today ? "began" : "beganDay", ["t": at.formatted(Date.FormatStyle(date: today ? .omitted : .abbreviated, time: .shortened).locale(Locale(identifier: model.spanish ? "es" : "en")))]) + ". " + T("durNote")).font(.subheadline).foregroundStyle(Color.dim).multilineTextAlignment(.center)
            }
            HStack(spacing: 0) {
                Picker(T("hoursN"), selection: $h) { ForEach(0..<10, id: \.self) { Text("\($0) h").tag($0) } }
                Picker(T("minsN"), selection: $m) { ForEach(0..<60, id: \.self) { Text("\($0) min").tag($0) } }
            }.pickerStyle(.wheel)
            Button(T("done")) { let v = h * 60 + m; if v != minutes { set(live ? v : max(1, v)) }; dismiss() }.buttonStyle(Big(fill: .mint))
        }.padding(.horizontal, 20).padding(.bottom, 12).frame(maxWidth: .infinity, maxHeight: .infinity).background(Color.night).foregroundStyle(Color.paper).presentationDetents([.height(400)])
    }
}
/// A countdown started by hand, from the clock in the header.
private struct TimerWheel: View {
    @Environment(Model.self) private var model
    @Environment(\.dismiss) private var dismiss
    @AppStorage("timer") private var seconds = 90
    var body: some View {
        VStack(spacing: 6) {
            Text(T("timerT")).font(.headline).padding(.top, 22)
            Picker(T("timerT"), selection: $seconds) { ForEach(Array(stride(from: 15, through: 600, by: 15)), id: \.self) { Text(clock($0)).tag($0) } }.pickerStyle(.wheel)
            Button(T("timerGo")) { model.startRest(seconds); dismiss() }.buttonStyle(Big(fill: .mint))
        }.padding(.horizontal, 20).padding(.bottom, 12).frame(maxWidth: .infinity, maxHeight: .infinity).background(Color.night).foregroundStyle(Color.paper).presentationDetents([.height(360)])
    }
}

private struct RestWheel: View {
    @Environment(\.dismiss) private var dismiss
    var name: String
    @Binding var seconds: Int
    var body: some View {
        VStack(spacing: 6) {
            Text(T("rest")).font(.headline).padding(.top, 22); Text(name).font(.subheadline).foregroundStyle(Color.dim).lineLimit(1)
            Picker(T("rest"), selection: $seconds) { ForEach(Array(Set(Array(stride(from: 0, through: 600, by: 15)) + [seconds])).sorted(), id: \.self) { Text(clock($0)).tag($0) } }.pickerStyle(.wheel)
            Button(T("done")) { dismiss() }.buttonStyle(Big(fill: .mint))
        }.padding(.horizontal, 20).padding(.bottom, 12).frame(maxWidth: .infinity, maxHeight: .infinity).background(Color.night).foregroundStyle(Color.paper).presentationDetents([.height(380)])
    }
}

/// The body in the workout header. It lights up as sets are ticked, and is only worked out again then.
private struct MuscleThumb: View {
    @Environment(Model.self) private var model
    @State private var value: [String: Double] = [:]
    var body: some View {
        let done = model.draft?.ex.map { x in "\(x.title)\(x.sets.filter(\.done).map(\.type))" } ?? []
        BodyMap(value: value, sex: model.profile.sex ?? "m", small: 58).padding(.horizontal, 6).padding(.vertical, 5).background(Color.raised, in: .rect(cornerRadius: 10))
            .task(id: done) {
                let list: [Share] = model.draft.flatMap { model.script.decode("split", [json($0)]) } ?? []
                withAnimation { value = Dictionary(uniqueKeysWithValues: list.map { ($0.key, $0.value) }) }
            }
    }
}

private struct MuscleSheet: View {
    @Environment(Model.self) private var model
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        let list: [Share] = model.draft.flatMap { model.script.decode("split", [json($0)]) } ?? [], top = list.first?.value ?? 1
        ScrollView {
            VStack(alignment: .leading, spacing: 16) {
                HStack { Text(T(model.pays ? "muscleT" : "pf_shareM")).font(.loud(34)); Spacer(); Button(T("close")) { dismiss() }.fontWeight(.semibold).frame(minHeight: 44) }
                BodyMap(value: Dictionary(uniqueKeysWithValues: list.map { ($0.key, $0.value) }), sex: model.profile.sex ?? "m")
                if list.isEmpty { Text(T("muscleNone")).foregroundStyle(Color.dim) }
                ForEach(list, id: \.self) { m in
                    VStack(alignment: .leading, spacing: 6) {
                        HStack { Text(m.title); Spacer(); Text(m.text ?? "").fontWeight(.semibold).monospacedDigit() }
                        GeometryReader { g in Capsule().fill(Color.pink).frame(width: max(8, g.size.width * m.value / top)) }.frame(height: 8)
                    }.accessibilityElement(children: .combine)
                }
                if !list.isEmpty { Text(T("muscleHow")).font(.footnote).foregroundStyle(Color.dim) }
            }.padding(20)
        }.background(Color.night).foregroundStyle(Color.paper).presentationDetents([.large]).presentationDragIndicator(.visible)
    }
}

/// While a workout is minimised, or another tab is open, a bar leads back to it.
struct UnderWay: ViewModifier {
    @Environment(Model.self) private var model
    @State private var asking = false
    func body(content: Content) -> some View {
        content.safeAreaInset(edge: .bottom, spacing: 0) {
            if let d = model.draft, model.folded || model.tab != .train {
                HStack(spacing: 4) {
                    Button { model.folded = false; model.tab = .train } label: {
                        HStack(spacing: 12) { Image(systemName: "chevron.up").fontWeight(.bold); VStack(alignment: .leading, spacing: 0) { HStack(spacing: 6) { Text(T("inProgress")); Elapsed(start: d.start) }.fontWeight(.semibold); Text(d.title).font(.caption).lineLimit(1) }; Spacer(minLength: 0) }.frame(minHeight: 52).contentShape(.rect)
                    }.accessibilityHint(T("backTo"))
                    Button { asking = true } label: { Image(systemName: "trash").frame(width: 48, height: 52).contentShape(.rect) }.accessibilityLabel(T("discard"))
                }.buttonStyle(.plain).padding(.leading, 16).background(Color.mint, in: .rect(cornerRadius: 16)).foregroundStyle(Color.night).padding(.horizontal, 12).padding(.bottom, 8)
                    .alert(T("discardQ"), isPresented: $asking) { Button(T("cancel"), role: .cancel) {}; Button(T("discard"), role: .destructive) { model.skipRest(); model.draft = nil; model.folded = false } }
            }
        }
    }
}

/// Which sheet is open over a list of exercises.
private enum Panel: Identifiable { case how(String), add, swap(Int), muscles, time, timer; var id: String { switch self { case .muscles: "m"; case .time: "t"; case .timer: "c"; case .how(let t): "h" + t; case .add: "add"; case .swap(let i): "s\(i)" } } }
@MainActor private func put(_ items: [CatalogItem], in draft: inout Draft, at place: Int?, live: Bool) {
    let new = items.compactMap { Model.shared.make($0) }
    if let place, draft.ex.indices.contains(place) { if let one = new.first { draft.ex[place] = one } } else { draft.ex += new }
}

private struct Active: View {
    @Environment(Model.self) private var model
    @State private var warn = false
    @State private var asking = false
    @State private var saving: Date?
    @State private var buzz = 0
    @State private var chats = false
    @State private var panel: Panel?
    @FocusState private var focus: String?
    private var draft: Binding<Draft> { Binding(get: { model.draft ?? Draft(title: "", start: 0, ex: []) }, set: { if model.draft != nil { model.draft = $0 } }) }

    var body: some View {
        NavigationStack {
            ScrollViewReader { reader in
                ScrollView {
                    LazyVStack(alignment: .leading, spacing: 30) {
                        if let d = model.draft {
                            VStack(alignment: .leading, spacing: 12) {
                                Text(d.title).font(.loud(34)).lineLimit(2)
                                if warn { Notice(text: T("noSets")) }
                            }.id("top")
                            ForEach(d.ex.indices, id: \.self) { e in
                                ExerciseBlock(draft: draft, e: e, live: true, focus: $focus, info: { panel = .how($0) }, swap: { panel = .swap($0) }) { e, s in
                                    if model.tick(e, s) { warn = false; focus = nil; if model.draft?.ex[e].sets[s].done == true { buzz += 1 } } else if let x = model.draft?.ex[e] { focus = "\(e).\(s).\(x.only ?? (x.c ? "a" : "b"))" }
                                }
                            }
                            VStack(spacing: 4) {
                                Button { focus = nil; panel = .add } label: { Label(T("addEx"), systemImage: "plus") }.buttonStyle(Big(fill: .pink))
                                Button(role: .destructive) { asking = true } label: { Text(T("discard")).foregroundStyle(Color.pink).frame(maxWidth: .infinity, minHeight: 48).contentShape(.rect) }
                            }
                        }
                    }.padding(16)
                }
                .scrollDismissesKeyboard(.interactively).background(Color.night).safeAreaInset(edge: .top, spacing: 0) { header(reader) }.overlay(alignment: .top) { if let p = model.prize { Boast(prize: p).id(p.id).padding(.top, 80).transition(.move(edge: .top).combined(with: .opacity)) } }.animation(.snappy, value: model.prize).toolbar(.hidden, for: .navigationBar)
                .toolbar {
                    ToolbarItemGroup(placement: .keyboard) { Spacer(); Button(T("done")) { focus = nil } }
                }
            }
            .safeAreaInset(edge: .bottom) { if let until = model.restUntil { Rest(until: until).padding(.bottom, focus == nil ? 0 : 34) } }
        }
        .alert(T("discardQ"), isPresented: $asking) { Button(T("cancel"), role: .cancel) {}; Button(T("discard"), role: .destructive) { model.skipRest(); model.draft = nil } }
        .fullScreenCover(isPresented: $chats) { Chats().preferredColorScheme(.light) }
        .sheet(item: $saving) { SaveSheet(end: $0, volume: model.draft.map(volume) ?? "0") }
        .sheet(item: $panel) { p in
            switch p {
            case .how(let t): ExercisePage(title: t)
            case .add: ExercisePicker(single: false) { put($0, in: &draft.wrappedValue, at: nil, live: true); warn = false }
            case .swap(let i): ExercisePicker(single: true) { put($0, in: &draft.wrappedValue, at: i, live: true) }
            case .muscles: MuscleSheet()
            case .time: DurationWheel(minutes: Int((Date.now.timeIntervalSince1970 - (model.draft?.start ?? 0) / 1000) / 60), live: true) { model.draft?.start = (Date.now.timeIntervalSince1970 - Double($0) * 60) * 1000 }
            case .timer: TimerWheel()
            }
        }
        .sensoryFeedback(.success, trigger: buzz)
    }
    /// Stays put while the exercises scroll, so the time is always in sight.
    private func header(_ reader: ScrollViewProxy) -> some View {
        VStack(spacing: 0) {
            HStack(spacing: 12) {
                Button { focus = nil; model.folded = true } label: { round("chevron.down") }.accessibilityLabel(T("fold"))
                Text(T("session")).font(.headline)
                Spacer(minLength: 0)
                ChatButton { focus = nil; chats = true }
                Button { focus = nil; panel = .timer } label: { round("alarm") }.accessibilityLabel(T("timerT"))
                Button { focus = nil; if model.draft?.ticked == 0 { warn = true; withAnimation { reader.scrollTo("top") } } else { saving = .now } } label: { Text(T("finish")).fontWeight(.semibold).foregroundStyle(Color.night).padding(.horizontal, 18).frame(height: 44).background(Color.pink, in: .capsule) }
            }.buttonStyle(Press()).padding(.horizontal, 16).padding(.vertical, 8).background(Color.card.ignoresSafeArea(edges: .top))
            if let d = model.draft {
                HStack(alignment: .center, spacing: 10) {
                    Button { focus = nil; panel = .time } label: { number(T("dur")) { Elapsed(start: d.start).foregroundStyle(Color.mint) }.contentShape(.rect) }.buttonStyle(Press()).accessibilityHint(T("editDur")).frame(minWidth: 98)
                    number(T("volume")) { Text("\(volume(d)) \(model.profile.unit)") }
                    number(T("setsN")) { Text("\(d.ticked)") }
                    Button { focus = nil; panel = .muscles } label: { MuscleThumb() }.buttonStyle(Press()).accessibilityLabel(T("muscleT"))
                }.fixedSize(horizontal: false, vertical: true).padding(.horizontal, 16).padding(.vertical, 8).background(Color.night)
            }
            Rectangle().fill(Color.raised).frame(height: 1)
        }
    }
    private func round(_ name: String) -> some View { Image(systemName: name).font(.body.weight(.semibold)).frame(width: 44, height: 44).background(Color.raised, in: .circle) }
    private func number(_ name: String, @ViewBuilder _ value: () -> some View) -> some View { VStack(alignment: .leading, spacing: 2) { Text(name).font(.caption).foregroundStyle(Color.dim); value().font(.headline).monospacedDigit().lineLimit(1).minimumScaleFactor(0.7) }.frame(maxWidth: .infinity, alignment: .leading).accessibilityElement(children: .combine) }
    private func volume(_ d: Draft) -> String {
        func v(_ s: String) -> Double { Double(s.replacingOccurrences(of: ",", with: ".")) ?? 0 }
        let sum = d.ex.filter { !$0.c }.flatMap(\.sets).filter { $0.done && $0.type != "warmup" }.reduce(0) { $0 + v($1.a) * v($1.b) }
        return sum.formatted(.number.precision(.fractionLength(0)).locale(Locale(identifier: model.spanish ? "es" : "en")))
    }
}

private struct RoutineEditor: View {
    @Environment(Model.self) private var model
    @State private var panel: Panel?
    @State private var first: Draft?
    @State private var problem: String?
    @State private var busy = false
    @State private var asking = false
    @FocusState private var focus: String?
    private var draft: Binding<Draft> { Binding(get: { model.editing ?? Draft(title: "", start: 0, ex: []) }, set: { if model.editing != nil { model.editing = $0 } }) }
    var body: some View {
        NavigationStack {
            ScrollViewReader { reader in
                ScrollView {
                    LazyVStack(alignment: .leading, spacing: 30) {
                        VStack(alignment: .leading, spacing: 14) {
                            TextField(T("routineAsk"), text: draft.title, axis: .vertical).font(.loud(44, .largeTitle)).lineLimit(1...3).focused($focus, equals: "title").submitLabel(.done).accessibilityLabel(T("routineName"))
                                .onChange(of: draft.wrappedValue.title) { _, t in if t.contains("\n") { draft.wrappedValue.title = t.replacingOccurrences(of: "\n", with: ""); focus = nil } }
                            if draft.wrappedValue.title.isEmpty {
                                ScrollView(.horizontal) { HStack(spacing: 8) { ForEach(T("routineIdeas").split(separator: "|").map(String.init), id: \.self) { name in Button(name) { draft.wrappedValue.title = name; focus = nil }.font(.subheadline.weight(.semibold)).padding(.horizontal, 14).frame(height: 44).background(Color.raised, in: .capsule) } }.padding(.horizontal, 16) }.scrollIndicators(.hidden).padding(.horizontal, -16)
                            }
                            if let problem { Notice(text: problem) }
                        }.id("top")
                        ForEach(draft.wrappedValue.ex.indices, id: \.self) { e in ExerciseBlock(draft: draft, e: e, live: false, focus: $focus, info: { panel = .how($0) }, swap: { panel = .swap($0) }) }
                        if model.editing?.raw == nil { offers }
                        Button { focus = nil; panel = .add } label: { Label(T(model.editing?.raw == nil && !ideas.isEmpty ? "allEx" : "addEx"), systemImage: "plus") }.buttonStyle(Big(fill: .pink))
                    }.padding(16)
                }
                .scrollDismissesKeyboard(.interactively).background(Color.night).navigationTitle(T(model.editing?.raw == nil ? "newRoutine" : "editRoutine")).navigationBarTitleDisplayMode(.inline)
                .toolbar {
                    ToolbarItem(placement: .cancellationAction) { Button(T("cancel")) { if model.editing == first { model.editing = nil } else { asking = true } }.disabled(busy) }
                    ToolbarItem(placement: .confirmationAction) { Button(T(busy ? "saving" : "save")) { focus = nil; busy = true; problem = nil; Task { problem = await model.saveRoutine(); busy = false; if problem != nil { withAnimation { reader.scrollTo("top") } } } }.fontWeight(.semibold).disabled(busy) }
                    ToolbarItemGroup(placement: .keyboard) { Spacer(); Button(T("done")) { focus = nil } }
                }
            }
        }
        .foregroundStyle(Color.paper).onAppear { if first == nil { first = model.editing } }.task { if model.catalog.isEmpty { await model.loadCatalog() } }
        .confirmationDialog(T("leaveEdit"), isPresented: $asking, titleVisibility: .visible) { Button(T("leaveYes"), role: .destructive) { model.editing = nil } }
        .sheet(item: $panel) { p in
            switch p {
            case .how(let t): ExercisePage(title: t)
            case .add: ExercisePicker(single: false) { put($0, in: &draft.wrappedValue, at: nil, live: false) }
            case .swap(let i): ExercisePicker(single: true) { put($0, in: &draft.wrappedValue, at: i, live: false) }
            case .muscles, .time, .timer: EmptyView()
            }
        }
    }
    /// The favourites that are not in yet, or a few classics for whoever has none: one tap adds them.
    private var ideas: [CatalogItem] {
        let taken = Set(draft.wrappedValue.ex.map(\.title)), used = model.catalog.filter { $0.used > 0 }.sorted { $0.used > $1.used }, classics: [String] = model.script.decode("starters") ?? []
        return Array((used.isEmpty ? classics.compactMap { t in model.catalog.first { $0.title == t } } : used).filter { !taken.contains($0.title) }.prefix(6))
    }
    @ViewBuilder private var offers: some View {
        if !ideas.isEmpty {
            VStack(alignment: .leading, spacing: 4) {
                Text(T(model.catalog.contains { $0.used > 0 } ? "oftenEx" : "startEx")).font(.title3.weight(.semibold)).padding(.bottom, 6).accessibilityAddTraits(.isHeader)
                ForEach(ideas) { x in
                    Button { focus = nil; withAnimation(.snappy) { put([x], in: &draft.wrappedValue, at: nil, live: false) } } label: {
                        HStack(spacing: 14) {
                            Figure(title: x.title, size: 56)
                            VStack(alignment: .leading, spacing: 2) { Text(x.name).font(.headline); Text(x.muscleName).font(.subheadline).foregroundStyle(Color.dim) }.multilineTextAlignment(.leading)
                            Spacer(minLength: 0); Image(systemName: "plus").font(.body.weight(.bold)).foregroundStyle(Color.night).frame(width: 36, height: 36).background(Color.mint, in: .circle)
                        }.frame(minHeight: 68).contentShape(.rect)
                    }.buttonStyle(Press())
                }
            }
        }
    }
}

/// What Hevy offers for a routine: share, duplicate, edit and delete.
private struct RoutineMenu: View {
    @Environment(Model.self) private var model
    var routine: Routine, done: () -> Void = {}, edit: () -> Void
    @State private var busy = false
    @State private var full = false
    @State private var gone = false
    @State private var trouble: String?
    var body: some View {
        Menu {
            ShareLink(item: model.shareText(routine)) { Label(T("shareR"), systemImage: "square.and.arrow.up") }
            Button(action: copy) { Label(T("copyR"), systemImage: "plus.square.on.square") }
            Button(action: edit) { Label(T("editRoutine"), systemImage: "pencil") }
            Button(role: .destructive) { gone = true } label: { Label(T("delR"), systemImage: "trash") }
        } label: { Dots(busy: busy) }.disabled(busy).accessibilityLabel("\(routine.title), \(T("more"))")
        .modifier(Full(on: $full))
        .modifier(Trouble(text: $trouble)).modifier(Deleting(on: $gone, title: "delR", kind: "routine", id: routine.id) { done(); model.deleteInDemo(routine) })
    }
    private func copy() { busy = true; Task { defer { busy = false }; guard await model.room() else { full = true; return }; trouble = await model.duplicate(routine); if trouble == nil { done() } } }
}
/// What Hevy offers for a past workout: share, save as routine, copy, edit and delete.
struct WorkoutMenu: View {
    @Environment(Model.self) private var model
    var id: String, title: String, done: () -> Void = {}
    @State private var busy = false
    @State private var full = false
    @State private var gone = false
    @State private var clash = false
    @State private var trouble: String?
    @State private var past: Past?
    private struct Past: Identifiable { let id = UUID(); var draft: Draft }
    var body: some View {
        Menu {
            ShareLink(item: model.shareText(workout: id)) { Label(T("shareW"), systemImage: "square.and.arrow.up") }
            Button { run { if await model.room() { return await model.asRoutine(id) }; full = true; return nil } } label: { Label(T("asRoutine"), systemImage: "list.clipboard") }
            Button { if model.draft == nil { run { await model.again(id) } } else { clash = true } } label: { Label(T("copyW"), systemImage: "plus.square.on.square") }
            Button { run { let got = await model.past(id); past = got.0.map { Past(draft: $0) }; return got.1 } } label: { Label(T("editW"), systemImage: "pencil") }
            Button(role: .destructive) { gone = true } label: { Label(T("delW"), systemImage: "trash") }
        } label: { Dots(busy: busy) }.disabled(busy).accessibilityLabel("\(title), \(T("more"))")
        .modifier(Full(on: $full))
        .alert(T("clashQ"), isPresented: $clash) { Button(T("backTo")) { model.folded = false; model.tab = .train }; Button(T("clashNew"), role: .destructive) { run { await model.again(id) } }; Button(T("cancel"), role: .cancel) {} }
        .modifier(Trouble(text: $trouble)).modifier(Deleting(on: $gone, title: "delW", kind: "workout", id: id) { done(); model.deleteInDemo(workout: id) })
        .fullScreenCover(item: $past) { PastEditor(draft: $0.draft, first: $0.draft) }
    }
    private func run(_ go: @escaping () async -> String?) { busy = true; Task { trouble = await go(); busy = false } }
}
private struct Dots: View {
    var busy: Bool
    var body: some View { ZStack { if busy { ProgressView() } else { Image(systemName: "ellipsis") } }.frame(width: 44, height: 44).contentShape(.rect) }
}
/// Hevy says the account is free and already has its four routines.
private struct Full: ViewModifier {
    @Environment(Model.self) private var model
    @Environment(\.openURL) private var visit
    @Binding var on: Bool
    func body(content: Content) -> some View {
        content.alert(T("routineMax", ["n": model.routines.count]), isPresented: $on) { Button(T("seePro")) { visit(URL(string: "https://hevy.com/plans")!) }; Button(T("cancel"), role: .cancel) {} } message: { Text(T("routineMaxT")) }
    }
}
private struct Trouble: ViewModifier {
    @Binding var text: String?
    func body(content: Content) -> some View { content.alert(text ?? "", isPresented: Binding(get: { text != nil }, set: { if !$0 { text = nil } })) { Button("OK") {} } }
}
private struct Deleting: ViewModifier {
    @Environment(Model.self) private var model
    @Binding var on: Bool
    var title: String, kind: String, id: String, demo: () -> Void
    @State private var user = ""
    func body(content: Content) -> some View {
        content.alert(T(model.demo ? "delDemo" : "delHevy"), isPresented: $on) {
            if model.demo { Button(T("del"), role: .destructive, action: demo) } else { Button(T("openHevy")) { model.openHevy(kind, id) } }
            Button(T("cancel"), role: .cancel) {}
        } message: { if !model.demo { Text(T("delHevyT") + (user.isEmpty ? "" : " " + T("delWho", ["u": user]))) } }
        .task { user = await Hevy.shared.username }
    }
}

/// A past workout, changed in place and saved back to Hevy.
private struct PastEditor: View {
    @Environment(Model.self) private var model
    @Environment(\.dismiss) private var dismiss
    @State var draft: Draft
    var first: Draft
    @State private var panel: Panel?
    @State private var problem: String?
    @State private var busy = false
    @State private var asking = false
    @State private var timing = false
    @FocusState private var focus: String?
    var body: some View {
        NavigationStack {
            ScrollViewReader { reader in
                ScrollView {
                    LazyVStack(alignment: .leading, spacing: 30) {
                        VStack(alignment: .leading, spacing: 14) {
                            TextField(T("wname"), text: $draft.title, axis: .vertical).font(.loud(38, .largeTitle)).lineLimit(1...3).focused($focus, equals: "title").accessibilityLabel(T("wname"))
                            if let problem { Notice(text: problem) }
                            TextField(T("descHint"), text: Binding(get: { draft.desc ?? "" }, set: { draft.desc = $0 }), axis: .vertical).lineLimit(2...10).focused($focus, equals: "desc").padding(14).background(Color.raised, in: .rect(cornerRadius: 12)).accessibilityLabel(T("descName"))
                            VStack(spacing: 0) {
                                DatePicker(T("whenT"), selection: Binding(get: { Date(timeIntervalSince1970: draft.start / 1000) }, set: { draft.start = $0.timeIntervalSince1970 * 1000 }), in: ...Date.now).frame(minHeight: 54); line
                                Button { focus = nil; timing = true } label: { HStack { Text(T("dur")); Spacer(); Text(span((draft.mins ?? 1) * 60, exact: false)).monospacedDigit().foregroundStyle(Color.mint) }.frame(minHeight: 54).contentShape(.rect) }.buttonStyle(.plain).accessibilityHint(T("editDur"))
                                if !model.demo {
                                    line
                                    HStack { Text(T("visT")); Spacer(); Picker(T("visT"), selection: $draft.hidden) { if draft.hidden == nil { Text(T("visPick")).tag(Bool?.none) }; Text(T("visAll")).tag(Bool?.some(false)); Text(T("visMe")).tag(Bool?.some(true)) }.labelsHidden() }.frame(minHeight: 54)
                                }
                            }.padding(.horizontal, 14).background(Color.card, in: .rect(cornerRadius: 14))
                            if !model.demo, first.hidden == nil { Text(T("visWhy")).font(.footnote).foregroundStyle(Color.dim) }
                        }.id("top")
                        ForEach(draft.ex.indices, id: \.self) { e in ExerciseBlock(draft: $draft, e: e, live: false, past: true, focus: $focus, info: { panel = .how($0) }, swap: { panel = .swap($0) }) }
                        Button { focus = nil; panel = .add } label: { Label(T("addEx"), systemImage: "plus") }.buttonStyle(Big(fill: .pink))
                    }.padding(16)
                }
                .scrollDismissesKeyboard(.interactively).background(Color.night).navigationTitle(T("editW")).navigationBarTitleDisplayMode(.inline)
                .toolbar {
                    ToolbarItem(placement: .cancellationAction) { Button(T("cancel")) { if draft == first { dismiss() } else { asking = true } }.disabled(busy) }
                    ToolbarItem(placement: .confirmationAction) { Button(T(busy ? "saving" : "save")) { focus = nil; busy = true; problem = nil; Task { problem = await model.savePast(draft); busy = false; if problem == nil { dismiss() } else { withAnimation { reader.scrollTo("top", anchor: .top) } } } }.fontWeight(.semibold).disabled(busy) }
                    ToolbarItemGroup(placement: .keyboard) { Spacer(); Button(T("done")) { focus = nil } }
                }
            }
        }
        .foregroundStyle(Color.paper).environment(\.locale, Locale(identifier: model.spanish ? "es" : "en")).task { if model.catalog.isEmpty { await model.loadCatalog() } }
        .confirmationDialog(T("leaveEdit"), isPresented: $asking, titleVisibility: .visible) { Button(T("leaveYes"), role: .destructive) { dismiss() } }
        .sheet(isPresented: $timing) { DurationWheel(minutes: draft.mins ?? 1, live: false) { draft.mins = $0 } }
        .sheet(item: $panel) { p in
            switch p {
            case .how(let t): ExercisePage(title: t)
            case .add: ExercisePicker(single: false) { put($0, in: &draft, at: nil, live: false) }
            case .swap(let i): ExercisePicker(single: true) { put($0, in: &draft, at: i, live: false) }
            case .muscles, .time, .timer: EmptyView()
            }
        }
    }
    private var line: some View { Rectangle().fill(Color.raised).frame(height: 1) }
}

extension Date: @retroactive Identifiable { public var id: TimeInterval { timeIntervalSince1970 } }

private struct Rest: View {
    @Environment(Model.self) private var model
    var until: Date
    @State private var over = false
    var body: some View {
        HStack(spacing: 6) {
            Button { model.addRest(-15) } label: { Text("−15").frame(minWidth: 52, minHeight: 44).background(.black.opacity(0.12), in: .rect(cornerRadius: 10)) }.accessibilityLabel(T("less15"))
            Text(timerInterval: Date.now...max(until, .now + 0.1), countsDown: true).font(.loud(30)).monospacedDigit().multilineTextAlignment(.center).frame(maxWidth: .infinity).accessibilityLabel(T("rest"))
            Button { model.addRest(15) } label: { Text("+15").frame(minWidth: 52, minHeight: 44).background(.black.opacity(0.12), in: .rect(cornerRadius: 10)) }.accessibilityLabel(T("more15"))
            Button { model.skipRest() } label: { Text(T("skipRest")).frame(minWidth: 72, minHeight: 44).background(Color.night, in: .rect(cornerRadius: 10)).foregroundStyle(Color.paper) }
        }.fontWeight(.semibold).padding(.horizontal, 14).padding(.vertical, 8).background(Color.lilac, in: .rect(cornerRadius: 18)).foregroundStyle(Color.night).padding(.horizontal, 12).padding(.bottom, 6)
            .task(id: until) { try? await Task.sleep(for: .seconds(max(0, until.timeIntervalSinceNow))); if !Task.isCancelled { over = true; try? await Task.sleep(for: .milliseconds(300)); if model.restUntil == until { model.restUntil = nil } } }
            .sensoryFeedback(.warning, trigger: over)
    }
}

/// What Hevy asks for at the end: name, notes, when, how long and who sees it.
private struct SaveSheet: View {
    @Environment(Model.self) private var model
    @Environment(\.dismiss) private var dismiss
    var end: Date, volume: String
    /// "all" or "me". Empty until the person chooses: Hevy keeps private workouts out of its Home, and they looked lost.
    @AppStorage("sees") private var sees = ""
    @State private var choosing = false
    @State private var start = Date.now
    @State private var minutes = 1
    @State private var timing = false
    @State private var busy = false
    @State private var problem: String?
    @FocusState private var typing: Bool
    private var title: Binding<String> { Binding(get: { model.draft?.title ?? "" }, set: { model.draft?.title = $0 }) }
    private var desc: Binding<String> { Binding(get: { model.draft?.desc ?? "" }, set: { model.draft?.desc = $0 }) }
    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 18) {
                    TextField(T("wname"), text: title, axis: .vertical).font(.loud(38)).focused($typing).accessibilityLabel(T("wname"))
                    if let d = model.draft {
                        HStack(alignment: .top) { number(T("dur"), span(minutes * 60, exact: false)); number(T("volume"), "\(volume) \(model.profile.unit)"); number(T("setsN"), "\(d.ticked)") }
                    }
                    let gold = model.gold
                    if !gold.isEmpty {
                        VStack(alignment: .leading, spacing: 12) {
                            Text(T(gold.count == 1 ? "md_n1" : "md_n", ["n": gold.count])).font(.headline)
                            ForEach(gold.prefix(6), id: \.self) { MedalLine(medal: $0, named: true) }
                        }.padding(14).background(Color.card, in: .rect(cornerRadius: 14))
                    }
                    TextField(T("descHint"), text: desc, axis: .vertical).lineLimit(3...10).focused($typing).padding(14).background(Color.raised, in: .rect(cornerRadius: 12)).accessibilityLabel(T("descName"))
                    VStack(spacing: 0) {
                        DatePicker(T("whenT"), selection: $start, in: ...Date.now).frame(minHeight: 54); line
                        Button { typing = false; timing = true } label: { HStack { Text(T("dur")); Spacer(); Text(span(minutes * 60, exact: false)).monospacedDigit().foregroundStyle(Color.mint) }.frame(minHeight: 54).contentShape(.rect) }.buttonStyle(.plain).accessibilityHint(T("editDur"))
                    }.padding(.horizontal, 14).background(Color.card, in: .rect(cornerRadius: 14))
                    if !model.demo {
                        VStack(alignment: .leading, spacing: 0) {
                            Text(T("visT")).font(.headline).padding(.top, 14).accessibilityAddTraits(.isHeader)
                            who("all", "visAll", "visAllT"); line; who("me", "visMe", "visMeT")
                        }.padding(.horizontal, 14).background(Color.card, in: .rect(cornerRadius: 14))
                    }
                    if !model.demo { Text(T("photoNote")).font(.footnote).foregroundStyle(Color.dim) }
                    VStack(alignment: .leading, spacing: 14) {
                        ForEach(Array((model.draft?.ex ?? []).enumerated()), id: \.offset) { _, x in
                            let n = x.sets.filter(\.done).count
                            if n > 0 { HStack(spacing: 14) { Figure(title: x.title, size: 48); Text(model.about(x.title).name).font(.headline); Spacer(); Text("\(n)").font(.loud(26)).monospacedDigit().accessibilityLabel("\(n) " + T("setsN")) } }
                        }
                    }.padding(.top, 4)
                }.padding(20)
            }
            .scrollDismissesKeyboard(.interactively).background(Color.night).navigationTitle(T("saveT")).navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .topBarLeading) { Button(T("back")) { dismiss() }.disabled(busy) }
                ToolbarItemGroup(placement: .keyboard) { Spacer(); Button(T("done")) { typing = false } }
            }
            .safeAreaInset(edge: .bottom, spacing: 0) {
                VStack(spacing: 10) {
                    if let problem { Notice(text: problem) }
                    Button(busy ? T("saving") : T(model.demo ? "saveDemo" : "saveTo")) { if sees.isEmpty, !model.demo { typing = false; choosing = true } else { save() } }.buttonStyle(Big(fill: .mint)).disabled(busy)
                }.padding(.horizontal, 20).padding(.vertical, 10).background(Color.night)
            }
            .confirmationDialog(T("visT"), isPresented: $choosing, titleVisibility: .visible) {
                Button(T("visAll")) { sees = "all"; save() }
                Button(T("visMe")) { sees = "me"; save() }
                Button(T("cancel"), role: .cancel) {}
            } message: { Text(T("visAskT")) }
        }
        .foregroundStyle(Color.paper).environment(\.locale, Locale(identifier: model.spanish ? "es" : "en")).interactiveDismissDisabled(busy)
        .sheet(isPresented: $timing) { DurationWheel(minutes: minutes, live: false) { minutes = $0 } }
        .onAppear { if let d = model.draft { start = Date(timeIntervalSince1970: d.start / 1000); minutes = min(600, max(1, Int((end.timeIntervalSince(start) / 60).rounded()))) } }
    }
    private var line: some View { Rectangle().fill(Color.raised).frame(height: 1) }
    private func who(_ key: String, _ name: String, _ why: String) -> some View {
        Button { sees = key } label: {
            HStack(spacing: 12) {
                VStack(alignment: .leading, spacing: 2) { Text(T(name)); Text(T(why)).font(.footnote).foregroundStyle(Color.dim) }.multilineTextAlignment(.leading)
                Spacer(minLength: 0); Image(systemName: sees == key ? "checkmark.circle.fill" : "circle").font(.title3).foregroundStyle(sees == key ? Color.mint : Color.dim)
            }.padding(.vertical, 10).frame(minHeight: 54).contentShape(.rect)
        }.buttonStyle(.plain).accessibilityAddTraits(sees == key ? .isSelected : [])
    }
    private func number(_ name: String, _ value: String) -> some View { VStack(alignment: .leading, spacing: 2) { Text(name).font(.subheadline).foregroundStyle(Color.dim); Text(value).font(.headline).monospacedDigit() }.frame(maxWidth: .infinity, alignment: .leading).accessibilityElement(children: .combine) }
    private func save() {
        busy = true; problem = nil; typing = false
        Task {
            let name = title.wrappedValue.trimmingCharacters(in: .whitespacesAndNewlines)
            problem = await model.finish(title: name.isEmpty ? T("freeName") : name, hidden: sees != "all", start: start, end: start.addingTimeInterval(Double(minutes) * 60)); busy = false; if problem == nil { dismiss() }
        }
    }
}

/// Shown after a saved workout: the rings travel from the old score to the new one.
struct Passed: View {
    @Environment(Model.self) private var model
    @State private var after = false
    /// The weekly mission this workout pushed forward, if any.
    private var moved: Overview.Mission? { model.overview?.missions.first { m in (model.before?.missions.first { $0.title == m.title }?.now ?? 0) < m.now } }
    var body: some View {
        let old = model.before?.stats ?? [], new = model.overview?.stats ?? [], up = zip(old, new).contains { $1.level > $0.level }
        ScrollView {
            VStack(alignment: .leading, spacing: 10) {
            Text(T(up ? "levelUp" : "passed")).font(.loud(64, .largeTitle)).lineLimit(1).minimumScaleFactor(0.5).padding(.top, 12)
            if !model.saved.isEmpty { Text(model.saved).font(.body).fixedSize(horizontal: false, vertical: true); Button { model.openHevy("workout", model.fresh) } label: { Label(T("seeHevy"), systemImage: "arrow.up.forward.app").fontWeight(.semibold).frame(minHeight: 44).contentShape(.rect) }.buttonStyle(.plain).padding(.bottom, 2) }
            ForEach(Array(zip(old, new)), id: \.0.key) { a, b in
                HStack {
                    VStack(alignment: .leading) {
                        Text(b.name).font(.headline); HStack(alignment: .firstTextBaseline) {
                            Text("\(Int((after ? b : a).score.rounded()))").font(.loud(48)).contentTransition(.numericText())
                            if b.score - a.score > 0.05 { Text("+" + (b.score - a.score).formatted(.number.precision(.fractionLength(0...1)).locale(Locale(identifier: model.spanish ? "es" : "en")))).font(.headline) }
                        }
                        Text(b.levelText)
                    }
                    Spacer(); Ring(value: (after ? b : a).ring, key: b.key, size: 72).padding(9).background(Color.night, in: .circle)
                }.padding(.horizontal, 16).padding(.vertical, 8).background(Color.stat(b.key), in: .rect(cornerRadius: 18)).foregroundStyle(Color.night)
            }
            let quest = Quests.shared.moved
            if !quest.isEmpty { VStack(alignment: .leading, spacing: 12) { ForEach(quest.prefix(2), id: \.self) { GoalRow(goal: $0, tint: Phone.shared.person(Quests.shared.board?.card?.coach ?? "")?.tint ?? .sun) } }.card() }
            else if let m = moved { MissionRow(m: m).card() }
            }.padding(20)
        }.scrollBounceBehavior(.basedOnSize).safeAreaInset(edge: .bottom) { VStack(spacing: 4) {
            Button(T("makeReel")) { model.reelKind = "char"; model.tab = .video; model.before = nil }.buttonStyle(Big())
            Button(T("close")) { model.tab = Quests.shared.moved.isEmpty ? .home : .quest; model.before = nil }.frame(maxWidth: .infinity, minHeight: 48)
        }.padding(.horizontal, 20).padding(.top, 8).background(Color.night) }.background(Color.night).foregroundStyle(Color.paper)
            .task { try? await Task.sleep(for: .milliseconds(450)); (moved?.done == true ? Sound.mission : .finish).play(); withAnimation(.easeOut(duration: 1.1)) { after = true } }.sensoryFeedback(.success, trigger: after)
    }
}
