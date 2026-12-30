import Charts
import PhotosUI
import SwiftUI

@MainActor private func n(_ v: Int) -> String { v.formatted(.number.locale(Locale(identifier: Model.shared.spanish ? "es_ES" : "en_US"))) }
@MainActor private func words(_ d: Date, _ style: Date.FormatStyle) -> String { d.formatted(style.locale(Locale(identifier: Model.shared.spanish ? "es_ES" : "en_GB"))) }

struct FoodScreen: View {
    @Environment(Model.self) private var model
    @State private var back = 0
    @State private var adding = false
    @State private var scanning = false
    @State private var asking = false
    @State private var editing: Meal?
    private var diary: Diary { .shared }

    var body: some View {
        let day = Calendar.current.date(byAdding: .day, value: -back, to: .now) ?? .now, meals = diary.day(day), eaten = meals.reduce(0) { $0 + $1.kcal }, target = diary.target
        ScrollView {
            VStack(alignment: .leading, spacing: 10) {
                top(day, eaten, target)
                VStack(alignment: .leading, spacing: 10) {
                    if back == 0, diary.hunger() > 0 { hungry }
                    HStack(spacing: 10) {
                        macro("protein", .pink, meals.reduce(0) { $0 + $1.protein }, target?.protein)
                        macro("carbs", .lilac, meals.reduce(0) { $0 + $1.carbs }, target?.carbs)
                        macro("fat", .mint, meals.reduce(0) { $0 + $1.fat }, target?.fat)
                    }
                    Button { scanning = true } label: { Label(T("scan"), systemImage: "camera.fill") }.buttonStyle(Big())
                    Button(T("byHand")) { adding = true }.underline().foregroundStyle(Color.paper).frame(maxWidth: .infinity, minHeight: 44)
                    if diary.plan == nil {
                        VStack(alignment: .leading, spacing: 8) {
                            Text(T("planAsk")).font(.loud(32)); Text(T("planAskT")).foregroundStyle(Color.dim)
                            Button(T("planGo")) { asking = true }.buttonStyle(Big(fill: .sun)).padding(.top, 6)
                        }.card()
                    }
                    if meals.isEmpty { Text(T("fdNone")).foregroundStyle(Color.dim).card() }
                    else { VStack(spacing: 0) { ForEach(meals.reversed()) { m in row(m); if m.id != meals.first?.id { Divider().overlay(Color.raised) } } }.padding(.vertical, 4).background(Color.card, in: .rect(cornerRadius: 16)) }
                    week(target)
                    if let target { why(target) }
                    if diary.plan != nil, target == nil { VStack(alignment: .leading, spacing: 10) { Text(T("planMinor")); Button(T("planEdit")) { asking = true }.underline() }.card() }
                }.padding(.horizontal, 16)
            }.padding(.bottom, 24)
        }
        .ignoresSafeArea(edges: .top).background(Color.night).scrollIndicators(.hidden).modifier(CleanTop())
        .sheet(isPresented: $adding) { AddFood(day: day) }
        .sheet(isPresented: $scanning) { AddFood(day: day, scan: true) }
        .sheet(item: $editing) { MealForm(meal: $0, new: false) }
        .fullScreenCover(isPresented: $asking) { PlanForm() }
    }

    private func top(_ day: Date, _ eaten: Int, _ target: Target?) -> some View {
        let left = target.map { $0.kcal - eaten }
        return VStack(alignment: .leading, spacing: 0) {
            HStack {
                Button { back += 1 } label: { Image(systemName: "chevron.left").frame(width: 44, height: 44) }.accessibilityLabel(T("dayBefore")).disabled(back >= 60)
                Spacer(); Text(back == 0 ? T("today") : back == 1 ? T("yesterday") : words(day, .dateTime.weekday(.wide).day().month())).font(.headline); Spacer()
                Button { back -= 1 } label: { Image(systemName: "chevron.right").frame(width: 44, height: 44) }.accessibilityLabel(T("dayAfter")).disabled(back == 0).opacity(back == 0 ? 0.3 : 1)
            }.padding(.horizontal, -12)
            if model.demo { DemoTag().padding(.top, 6) }
            Text(n(abs(left ?? eaten))).font(.loud(112, .largeTitle)).lineLimit(1).minimumScaleFactor(0.5).contentTransition(.numericText()).padding(.vertical, -14)
            Text(T(left == nil ? "fdEaten" : left! >= 0 ? "fdLeft" : "fdOver")).font(.title3.weight(.semibold))
            if let target {
                GeometryReader { g in ZStack(alignment: .leading) { Rectangle().fill(Color.night.opacity(0.18)); Rectangle().fill(Color.night).frame(width: g.size.width * min(1, Double(eaten) / Double(target.kcal))) } }.frame(height: 10).padding(.top, 12).accessibilityHidden(true)
                Text(T("fdOf", ["a": n(eaten), "b": n(target.kcal)])).font(.subheadline).padding(.top, 6)
            }
        }.padding(.horizontal, 20).padding(.top, 58).padding(.bottom, 20).frame(maxWidth: .infinity, alignment: .leading).background(Color.sun).foregroundStyle(Color.night).animation(.snappy, value: eaten)
    }
    private var hungry: some View {
        HStack(spacing: 12) {
            Face(face: model.profile.face.merging(["mood": 2]) { $1 }, size: 60)
            VStack(alignment: .leading, spacing: 0) {
                Text(diary.hungerText(diary.hunger())).font(.loud(30))
                Text(T("hungryT", ["n": Int(Date.now.timeIntervalSince(diary.last ?? .now) / 3600)])).font(.subheadline)
            }
            Spacer()
        }.padding(14).background(Color.pink, in: .rect(cornerRadius: 16)).foregroundStyle(Color.night).accessibilityElement(children: .combine)
    }
    private func macro(_ key: String, _ color: Color, _ now: Int, _ goal: Int?) -> some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(T(key)).font(.subheadline).foregroundStyle(color)
            Text("\(now) g").font(.loud(32)).lineLimit(1).minimumScaleFactor(0.6)
            if let goal { Meter(value: Double(now) / Double(max(1, goal)), color: color); Text(T("ofG", ["n": goal])).font(.footnote).foregroundStyle(Color.dim).padding(.top, 2) }
        }.frame(maxWidth: .infinity, alignment: .leading).padding(12).background(Color.card, in: .rect(cornerRadius: 16)).accessibilityElement(children: .combine)
    }
    private func row(_ m: Meal) -> some View {
        Button { editing = m } label: {
            HStack(spacing: 12) {
                VStack(alignment: .leading, spacing: 2) {
                    Text(m.name).font(.headline).multilineTextAlignment(.leading)
                    Text([words(m.at, .dateTime.hour().minute()), m.grams.map { "\($0) g" }].compactMap { $0 }.joined(separator: ", ")).font(.subheadline).foregroundStyle(Color.dim)
                }
                Spacer(); Text("\(n(m.kcal)) kcal").monospacedDigit()
            }.padding(.horizontal, 16).padding(.vertical, 11).contentShape(.rect)
        }.buttonStyle(Press())
    }
    private func week(_ target: Target?) -> some View {
        let cal = Calendar.current, days = (0..<7).reversed().compactMap { cal.date(byAdding: .day, value: -$0, to: cal.startOfDay(for: .now)) }
        return VStack(alignment: .leading, spacing: 12) {
            HStack { Text(T("fdWeek")).font(.headline); Spacer(); if let target { Rectangle().fill(Color.paper).frame(width: 18, height: 2); Text("\(T("fdGoalLine")) \(n(target.kcal))").font(.subheadline) } }
            Chart {
                ForEach(days, id: \.self) { d in
                    BarMark(x: .value("d", String(Int(d.timeIntervalSince1970))), y: .value("kcal", diary.day(d).reduce(0) { $0 + $1.kcal }), width: .ratio(0.7)).foregroundStyle(cal.isDateInToday(d) ? Color.sun : Color.sun.opacity(0.45)).cornerRadius(4)
                        .accessibilityLabel(words(d, .dateTime.weekday(.wide))).accessibilityValue("\(diary.day(d).reduce(0) { $0 + $1.kcal }) kcal")
                }
                if let target { RuleMark(y: .value("kcal", target.kcal)).foregroundStyle(Color.paper).lineStyle(StrokeStyle(lineWidth: 2)) }
            }
            .chartYAxis(.hidden).chartXAxis { AxisMarks { v in AxisValueLabel { if let t = v.as(String.self).flatMap(Double.init) { Text(words(Date(timeIntervalSince1970: t), .dateTime.weekday(.narrow))).foregroundStyle(Color.dim) } } } }
            .chartYScale(domain: 0...Double(max((target?.kcal ?? 0) * 5 / 4, days.map { diary.day($0).reduce(0) { $0 + $1.kcal } }.max() ?? 0, 1000))).frame(height: 150)
        }.card()
    }
    private func why(_ t: Target) -> some View {
        let sign = { (v: Int) in (v > 0 ? "+" : v < 0 ? "−" : "") + n(abs(v)) }
        return VStack(alignment: .leading, spacing: 10) {
            Text(T("whyT", ["n": n(t.kcal)])).font(.headline)
            line(T("whyLive"), n(t.live)); line(T("whyTrain", ["h": diary.hours.formatted(.number.precision(.fractionLength(0...1)).locale(Locale(identifier: model.spanish ? "es_ES" : "en_US")))]), sign(t.train), .pink)
            if t.change != 0 { line(T(t.held ? "whyKeep" : diary.plan?.goal == "lose" ? "whyLose" : diary.plan?.goal == "gain" ? "whyGain" : "whyKeep"), sign(t.change), .mint) }
            Button(T("planEdit")) { asking = true }.underline().frame(minHeight: 44)
        }.card()
    }
    private func line(_ a: String, _ b: String, _ color: Color = .paper) -> some View { HStack(alignment: .firstTextBaseline) { Text(a).foregroundStyle(Color.dim); Spacer(); Text(b).font(.loud(24)).foregroundStyle(color) }.accessibilityElement(children: .combine) }
}

// MARK: the questions

private struct PlanForm: View {
    @Environment(Model.self) private var model
    @Environment(\.dismiss) private var dismiss
    @State private var plan = Plan()
    @State private var step = 0
    private var steps: [String] { ["goal"] + (plan.goal == "keep" ? [] : ["pace"]) + ["job", "body", "done"] }
    var body: some View {
        let now = steps[min(step, steps.count - 1)]
        VStack(alignment: .leading, spacing: 14) {
            HStack {
                Button { if step == 0 { dismiss() } else { withAnimation(.snappy) { step -= 1 } } } label: { Image(systemName: step == 0 ? "xmark" : "chevron.left").font(.title3.weight(.semibold)).frame(width: 44, height: 44) }.accessibilityLabel(T(step == 0 ? "cancel" : "back"))
                HStack(spacing: 5) { ForEach(steps.indices, id: \.self) { i in Rectangle().fill(i <= step ? Color.sun : Color.raised).frame(height: 6) } }.accessibilityHidden(true)
            }
            switch now {
            case "goal": ask("qGoal"); pick("gLose", nil, .pink) { plan.goal = "lose" }; pick("gKeep", nil, .mint) { plan.goal = "keep"; plan.fast = false }; pick("gGain", nil, .sun) { plan.goal = "gain" }
            case "pace": ask("qPace"); pick("paceSlow", "paceSlowT", .mint) { plan.fast = false }; pick("paceFast", plan.goal == "lose" ? "paceFastL" : "paceFastG", .pink) { plan.fast = true }
            case "job": ask("qJob"); pick("job0", nil, .lilac) { plan.job = 0 }; pick("job1", nil, .mint) { plan.job = 1 }; pick("job2", nil, .sun) { plan.job = 2 }
            case "body":
                ask("qBody"); Text(T("qBodyT")).foregroundStyle(Color.dim)
                HStack(spacing: 0) {
                    wheel("age") { Picker(T("age"), selection: $plan.age) { ForEach(13...99, id: \.self) { Text(T("years", ["n": $0])).tag($0) } } }
                    wheel("height") { Picker(T("height"), selection: $plan.cm) { ForEach(130...220, id: \.self) { Text(tall($0)).tag($0) } } }
                }
                Spacer(); Button(T("next")) { withAnimation(.snappy) { step += 1 } }.buttonStyle(Big())
            default: result
            }
            if now != "body", now != "done" { Spacer(minLength: 0) }
        }.padding(20).frame(maxWidth: .infinity, alignment: .leading).background(Color.night).foregroundStyle(Color.paper)
            .onAppear { if let p = Diary.shared.plan { plan = p } }
    }
    @ViewBuilder private var result: some View {
        if let t = Diary.shared.target(for: plan) {
            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    VStack(alignment: .leading, spacing: 0) {
                        Text(T("planT")).font(.headline); Text(n(t.kcal)).font(.loud(120, .largeTitle)).lineLimit(1).minimumScaleFactor(0.5).padding(.vertical, -14); Text("kcal").font(.title3.weight(.semibold))
                    }.padding(18).frame(maxWidth: .infinity, alignment: .leading).background(Color.sun, in: .rect(cornerRadius: 20)).foregroundStyle(Color.night)
                    HStack(spacing: 10) { part("protein", t.protein, .pink); part("carbs", t.carbs, .lilac); part("fat", t.fat, .mint) }
                    if t.held { Notice(text: T("planHeld")) }
                    alerts
                    Text(T("planNote")).font(.footnote).foregroundStyle(Color.dim)
                }
            }.scrollIndicators(.hidden)
        } else { ask("planAsk"); Text(T("planMinor")).font(.title3); alerts; Spacer() }
        Button(T("save")) { Diary.shared.set(plan); if Pager.shared.hungry, !model.demo { Task { await Pager.shared.ask(); Pager.shared.plan() } }; dismiss() }.buttonStyle(Big())
    }
    private var alerts: some View { Toggle(isOn: Binding(get: { Pager.shared.hungry }, set: { Pager.shared.hungry = $0 })) { VStack(alignment: .leading, spacing: 2) { Text(T("ntHungry")).font(.headline); Text(T("ntHungryT")).font(.subheadline).foregroundStyle(Color.dim) } }.tint(.pink).card() }
    private func part(_ key: String, _ v: Int, _ c: Color) -> some View { VStack(alignment: .leading, spacing: 2) { Text(T(key)).font(.subheadline).foregroundStyle(c); Text("\(v) g").font(.loud(32)).lineLimit(1).minimumScaleFactor(0.6) }.frame(maxWidth: .infinity, alignment: .leading).padding(12).background(Color.card, in: .rect(cornerRadius: 16)).accessibilityElement(children: .combine) }
    private func ask(_ key: String) -> some View { Text(T(key)).font(.loud(44, .largeTitle)).lineSpacing(-8).fixedSize(horizontal: false, vertical: true).padding(.vertical, 8).accessibilityAddTraits(.isHeader) }
    private func pick(_ title: String, _ sub: String?, _ color: Color, _ act: @escaping () -> Void) -> some View {
        Button { act(); withAnimation(.snappy) { step += 1 } } label: {
            VStack(alignment: .leading, spacing: 0) { Text(T(title)).font(.loud(30)).multilineTextAlignment(.leading); if let sub { Text(T(sub)).font(.subheadline) } }
                .padding(18).frame(maxWidth: .infinity, minHeight: 92, alignment: .leading).background(color, in: .rect(cornerRadius: 18)).foregroundStyle(Color.night)
        }.buttonStyle(Press())
    }
    private func wheel(_ key: String, @ViewBuilder _ picker: () -> some View) -> some View { VStack { Text(T(key)).font(.headline); picker().pickerStyle(.wheel).labelsHidden() }.frame(maxWidth: .infinity) }
    private func tall(_ cm: Int) -> String { if model.profile.unit != "lb" { return "\(cm) cm" }; let i = Int((Double(cm) / 2.54).rounded()); return "\(i / 12)′ \(i % 12)″ (\(cm))" }
}

// MARK: adding

private struct AddFood: View {
    @Environment(Model.self) private var model
    @Environment(\.dismiss) private var dismiss
    var day: Date
    /// Straight to the AI, without the list.
    var scan = false
    @State private var query = ""
    @State private var list: [FoodItem] = []
    @State private var open: Meal?
    @State private var item: FoodItem?
    @State private var ai = false
    /// Now, or the same time on the day being filled in.
    private var time: Date { let c = Calendar.current, p = c.dateComponents([.hour, .minute], from: .now); return c.isDateInToday(day) ? .now : c.date(bySettingHour: p.hour ?? 12, minute: p.minute ?? 0, second: 0, of: day) ?? day }
    var body: some View {
        NavigationStack {
            if scan { Analyse(time: time) { dismiss() }.toolbar { ToolbarItem(placement: .cancellationAction) { Button(T("cancel")) { dismiss() } } } } else { browse }
        }
    }
    private var browse: some View {
            List {
                if query.isEmpty {
                    Section {
                        Button { ai = true } label: { Label(T("addAI"), systemImage: "camera.fill").font(.headline).frame(minHeight: 34) }.listRowBackground(Color.sun).foregroundStyle(Color.night)
                        Button { open = Meal(at: time) } label: { Label(T("addOwn"), systemImage: "square.and.pencil").frame(minHeight: 34) }.listRowBackground(Color.card)
                    }
                    if !Diary.shared.recent.isEmpty {
                        Section(T("addRecent")) { ForEach(Diary.shared.recent) { m in Button { var again = m; again.id = UUID(); again.at = time; open = again } label: { row(m.name, "\(m.kcal) kcal" + (m.grams.map { ", \($0) g" } ?? "")) } } }.listRowBackground(Color.card)
                    }
                }
                Section {
                    ForEach(list) { f in Button { item = f; var m = f.meal(f.grams); m.at = time; open = m } label: { row(f.name, T("per100", ["n": Int(f.kcal)])) } }
                    if list.isEmpty { Text(T("addNothing")).foregroundStyle(Color.dim); Button(T("addOwn")) { open = Meal(at: time, name: query) }; Button(T("addAI")) { ai = true } }
                } header: { Text(T("addAll")) } footer: { Text(T("foodSrc")) }.listRowBackground(Color.card)
            }
            .scrollContentBackground(.hidden).background(Color.night).foregroundStyle(Color.paper)
            .searchable(text: $query, placement: .navigationBarDrawer(displayMode: .always), prompt: T("addSearch")).autocorrectionDisabled()
            .onChange(of: query, initial: true) { list = (model.script.decode("foods", [query]) ?? []).filter { !query.isEmpty || $0.treat != true } }
            .navigationTitle(T("addFood")).navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button(T("cancel")) { dismiss() } } }
            .navigationDestination(isPresented: $ai) { Analyse(time: time) { dismiss() } }
            .sheet(item: $open, onDismiss: { item = nil }) { m in MealForm(meal: m, new: true, food: item?.name == m.name ? item : nil) { dismiss() } }
    }
    private func row(_ a: String, _ b: String) -> some View { HStack { Text(a).multilineTextAlignment(.leading); Spacer(); Text(b).font(.subheadline).foregroundStyle(Color.dim) }.contentShape(.rect) }
}

struct MealForm: View {
    @Environment(\.dismiss) private var dismiss
    @State var meal: Meal
    var new: Bool
    var food: FoodItem? = nil
    var done: () -> Void = {}
    @State private var base: Meal?
    @State private var bad = false
    var body: some View {
        NavigationStack {
            Form {
                Section {
                    TextField(T("foodName"), text: $meal.name).listRowBackground(Color.card)
                    if base?.grams ?? 0 > 0 { number("grams", "g", Binding(get: { meal.grams ?? 0 }, set: { scale(min($0, 5000)) })) }
                    DatePicker(T("when"), selection: $meal.at, in: ...Date.now).listRowBackground(Color.card)
                }
                Section {
                    number("kcal", "kcal", $meal.kcal); number("protein", "g", $meal.protein); number("carbs", "g", $meal.carbs); number("fat", "g", $meal.fat)
                } footer: { if bad { Notice(text: T("needKcal")) } }
                if !new { Section { Button(T("delMeal"), role: .destructive) { Diary.shared.remove(meal); dismiss() }.listRowBackground(Color.card) } }
            }
            .scrollContentBackground(.hidden).background(Color.night).foregroundStyle(Color.paper).scrollDismissesKeyboard(.interactively)
            .navigationTitle(T(new ? "addFood" : "foodName")).navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button(T("cancel")) { dismiss() } }
                ToolbarItem(placement: .confirmationAction) { Button(T(new ? "add" : "save"), action: save).fontWeight(.semibold) }
            }
        }.environment(\.locale, Locale(identifier: Model.shared.spanish ? "es_ES" : "en_GB")).onAppear { if base == nil { base = meal } }
    }
    private func number(_ key: String, _ unit: String, _ value: Binding<Int>) -> some View {
        HStack { Text(T(key)); Spacer(); TextField("0", text: Binding(get: { value.wrappedValue == 0 ? "" : String(value.wrappedValue) }, set: { value.wrappedValue = min(20000, Int($0.filter(\.isNumber).prefix(5)) ?? 0) })).keyboardType(.numberPad).multilineTextAlignment(.trailing).frame(width: 90).accessibilityLabel(T(key)); Text(unit).foregroundStyle(Color.dim).frame(width: 34, alignment: .leading) }.listRowBackground(Color.card)
    }
    /// Another weight of the same food: every number follows.
    private func scale(_ g: Int) {
        meal.grams = g
        if let food { let m = food.meal(g); meal.kcal = m.kcal; meal.protein = m.protein; meal.carbs = m.carbs; meal.fat = m.fat; return }
        guard let base, let was = base.grams, was > 0 else { return }
        let r = { (v: Int) in Int((Double(v) * Double(g) / Double(was)).rounded()) }; meal.kcal = r(base.kcal); meal.protein = r(base.protein); meal.carbs = r(base.carbs); meal.fat = r(base.fat)
    }
    private func save() {
        meal.name = String(meal.name.trimmingCharacters(in: .whitespacesAndNewlines).prefix(60)); bad = meal.name.isEmpty || meal.kcal <= 0; guard !bad else { return }
        if meal.grams == 0 { meal.grams = nil }
        Diary.shared.put([meal]); if new { Task { if Pager.shared.hungry, !Model.shared.demo { await Pager.shared.ask(); Pager.shared.plan() } } }
        dismiss(); done()
    }
}

// MARK: analysing with AI

private struct Analyse: View {
    @Environment(Model.self) private var model
    var time: Date, done: () -> Void
    @State private var brain = Brain.chosen.flatMap { $0.ready ? $0 : nil }
    @State private var choosing = false
    @State private var picked: PhotosPickerItem?
    @State private var camera = false
    @State private var photo: UIImage?
    @State private var text = ""
    @State private var guess: Guess?
    @State private var failed = ""
    @State private var work: Task<Void, Never>?
    private var minor: Bool { Diary.shared.plan.map { $0.age < 18 } ?? false }
    var body: some View {
        ScrollView {
            VStack(alignment: .leading, spacing: 14) {
                if minor { Notice(text: T("aiAdult")) }
                else if let brain {
                    if let photo { Image(uiImage: photo).resizable().scaledToFill().frame(height: 240).frame(maxWidth: .infinity).clipShape(.rect(cornerRadius: 16)).accessibilityLabel(T("aiPhoto")) }
                    if let guess { answer(guess) } else {
                        HStack(spacing: 10) {
                            if UIImagePickerController.isSourceTypeAvailable(.camera) { Button(T("aiCam")) { camera = true }.buttonStyle(Big(fill: .raised, ink: .paper)) }
                            let choose = T("aiPhoto"); PhotosPicker(selection: $picked, matching: .images) { Text(choose) }.buttonStyle(Big(fill: .raised, ink: .paper))
                        }
                        TextField(T("aiText"), text: $text, axis: .vertical).lineLimit(2...5).padding(14).background(Color.card, in: .rect(cornerRadius: 14))
                        if !failed.isEmpty { Notice(text: failed) }
                        Button { go(brain) } label: { if work != nil { HStack { ProgressView().tint(.night); Text(T("aiBusy")) } } else { Text(T("aiGo")) } }.buttonStyle(Big(fill: .sun)).disabled(work != nil || photo == nil && text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
                        Text(brain == .apple ? T("aiLocal") : T("aiSends", ["n": brain.name])).font(.footnote).foregroundStyle(Color.dim)
                        Button(T("aiChange")) { choosing = true }.font(.footnote).underline().frame(minHeight: 44)
                    }
                } else {
                    Text(T("aiPick")).font(.loud(40)); Text(T("aiPickT")).foregroundStyle(Color.dim)
                    Button(T("aiPick")) { choosing = true }.buttonStyle(Big(fill: .sun))
                }
            }.padding(20)
        }
        .background(Color.night).foregroundStyle(Color.paper).navigationTitle(T("aiT")).navigationBarTitleDisplayMode(.inline).scrollDismissesKeyboard(.interactively)
        .sheet(isPresented: $choosing, onDismiss: { brain = Brain.chosen.flatMap { $0.ready ? $0 : nil }; failed = "" }) { BrainForm() }
        .fullScreenCover(isPresented: $camera) { Camera { photo = $0 ?? photo; camera = false }.ignoresSafeArea() }
        .onChange(of: picked) { _, p in guard let p else { return }; picked = nil; Task { if let d = try? await p.loadTransferable(type: Data.self), let i = UIImage(data: d) { photo = i; failed = "" } else { failed = T("photoBad") } } }
        .onAppear { if brain == nil, !minor { choosing = true } }
        .onDisappear { work?.cancel() }
    }
    private func go(_ brain: Brain) {
        failed = ""
        work = Task {
            do { guess = try await brain.look(photo, text.trimmingCharacters(in: .whitespacesAndNewlines)) }
            catch let e as BrainError { failed = e.text } catch is CancellationError {} catch { failed = T("aiErr", ["n": brain.title]) }
            work = nil
        }
    }
    @ViewBuilder private func answer(_ g: Guess) -> some View {
        VStack(alignment: .leading, spacing: 0) { Text(g.name).font(.loud(30)); Text("\(n(g.items.reduce(0) { $0 + $1.kcal })) kcal").font(.loud(64)).padding(.vertical, -6) }
        if g.sure == "low" { Notice(text: T("aiLow")) }
        VStack(spacing: 0) {
            ForEach(g.items.indices, id: \.self) { i in
                let it = g.items[i]
                HStack(spacing: 12) {
                    VStack(alignment: .leading, spacing: 2) { Text(it.name).font(.headline); Text("\(T("protein")) \(it.protein), \(T("carbs").lowercased()) \(it.carbs), \(T("fat").lowercased()) \(it.fat)").font(.footnote).foregroundStyle(Color.dim); Text("\(it.kcal) kcal").font(.subheadline) }
                    Spacer()
                    TextField("0", text: Binding(get: { String(it.grams) }, set: { weigh(i, Int($0.filter(\.isNumber).prefix(4)) ?? 0) })).keyboardType(.numberPad).multilineTextAlignment(.trailing).frame(width: 52).padding(8).background(Color.raised, in: .rect(cornerRadius: 8)).accessibilityLabel(T("grams")); Text("g")
                    Button { guess?.items.remove(at: i); if guess?.items.isEmpty == true { guess = nil } } label: { Image(systemName: "xmark").frame(width: 32, height: 44) }.accessibilityLabel(T("delMeal"))
                }.padding(.horizontal, 14).padding(.vertical, 8)
                if i < g.items.count - 1 { Divider().overlay(Color.raised) }
            }
        }.background(Color.card, in: .rect(cornerRadius: 16))
        Text(T("aiCheck")).font(.footnote).foregroundStyle(Color.dim)
        Button(T("aiAddAll")) { Diary.shared.put(g.items.filter { $0.kcal > 0 }.map { Meal(at: time, name: $0.name, kcal: $0.kcal, protein: $0.protein, carbs: $0.carbs, fat: $0.fat, grams: $0.grams > 0 ? $0.grams : nil) }); done() }.buttonStyle(Big())
        Button(T("back")) { guess = nil; first = nil }.frame(maxWidth: .infinity, minHeight: 44)
    }
    /// What the AI said first, so typing 0 on the way to another weight loses nothing.
    @State private var first: Guess?
    private func weigh(_ i: Int, _ g: Int) {
        if first == nil || first?.items.count != guess?.items.count { first = guess }
        guard let was = first?.items[i], was.grams > 0 else { guess?.items[i].grams = g; return }
        let r = { (v: Int) in Int((Double(v) * Double(g) / Double(was.grams)).rounded()) }
        guess?.items[i] = .init(name: was.name, grams: g, kcal: r(was.kcal), protein: r(was.protein), carbs: r(was.carbs), fat: r(was.fat))
    }
}

private struct BrainForm: View {
    @Environment(\.dismiss) private var dismiss
    @State private var chosen = Brain.chosen ?? (Brain.local ? .apple : .gemini)
    @State private var key = ""
    @State private var saved = Set(Brain.allCases.filter { $0.key != nil })
    var body: some View {
        NavigationStack {
            Form {
                Section { ForEach(Brain.allCases) { b in
                    Button { chosen = b; key = "" } label: {
                        HStack {
                            VStack(alignment: .leading, spacing: 2) { Text(b == .apple ? T("aiApple") : b.title).font(.headline); if b == .apple { Text(T(Brain.local ? "aiAppleT" : "aiAppleNo")).font(.subheadline).foregroundStyle(Color.dim).multilineTextAlignment(.leading) } }
                            Spacer(); if chosen == b { Image(systemName: "checkmark").fontWeight(.bold).foregroundStyle(Color.sun) }
                        }.contentShape(.rect)
                    }.disabled(b == .apple && !Brain.local).accessibilityAddTraits(chosen == b ? .isSelected : [])
                } } header: { Text(T("aiPickT")) }.listRowBackground(Color.card)
                if chosen != .apple {
                    Section {
                        SecureField(saved.contains(chosen) ? "••••••••" : T("aiKey"), text: $key).textContentType(.password).autocorrectionDisabled().textInputAutocapitalization(.never).accessibilityLabel(T("aiKey"))
                        if let url = chosen.keys { Link(T("aiKeyGet", ["n": chosen.name]), destination: url) }
                        if saved.contains(chosen) { Button(T("aiForget"), role: .destructive) { chosen.keep(nil); saved.remove(chosen); key = "" } }
                    } header: { Text(T("aiKey")) } footer: { VStack(alignment: .leading, spacing: 8) { Text(T("aiKeyT")); if chosen == .gemini { Text(T("aiGemT")) }; Text(T("aiKeep", ["n": chosen.name])) } }.listRowBackground(Color.card)
                }
            }
            .scrollContentBackground(.hidden).background(Color.night).foregroundStyle(Color.paper).navigationTitle(T("aiPick")).navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) { Button(T("cancel")) { dismiss() } }
                ToolbarItem(placement: .confirmationAction) { Button(T("save")) { if !key.isEmpty { chosen.keep(key) }; Brain.chosen = chosen; dismiss() }.fontWeight(.semibold).disabled(chosen == .apple ? !Brain.local : key.isEmpty && !saved.contains(chosen)) }
            }
        }
    }
}

private struct Camera: UIViewControllerRepresentable {
    var done: (UIImage?) -> Void
    func makeUIViewController(context: Context) -> UIImagePickerController { let c = UIImagePickerController(); c.sourceType = .camera; c.delegate = context.coordinator; return c }
    func updateUIViewController(_ c: UIImagePickerController, context: Context) {}
    func makeCoordinator() -> Coordinator { Coordinator(done) }
    final class Coordinator: NSObject, UIImagePickerControllerDelegate, UINavigationControllerDelegate {
        let done: (UIImage?) -> Void; init(_ done: @escaping (UIImage?) -> Void) { self.done = done }
        func imagePickerController(_ p: UIImagePickerController, didFinishPickingMediaWithInfo info: [UIImagePickerController.InfoKey: Any]) { done(info[.originalImage] as? UIImage) }
        func imagePickerControllerDidCancel(_ p: UIImagePickerController) { done(nil) }
    }
}
