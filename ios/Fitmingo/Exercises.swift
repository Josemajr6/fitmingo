import Charts
import ImageIO
import SwiftUI

/// The exercise animations: animated WebP files in the bundle, decoded off the main thread and kept while there is room.
actor Clips {
    struct Clip: @unchecked Sendable { var frames: [UIImage], ends: [Double]; var length: Double { ends.last ?? 1 } }
    private final class Box { let clip: Clip; init(_ c: Clip) { clip = c } }
    static let shared = Clips()
    nonisolated(unsafe) private static let cache: NSCache<NSString, Box> = { let c = NSCache<NSString, Box>(); c.totalCostLimit = 90_000_000; return c }()

    /// What is already decoded, so lists do not flash while scrolling.
    nonisolated static func ready(_ id: String, _ pixels: Int, _ all: Bool) -> Clip? { cache.object(forKey: "\(id)/\(pixels)/\(all)" as NSString)?.clip }
    func load(_ id: String, pixels: Int, all: Bool) -> Clip? {
        if let hit = Self.ready(id, pixels, all) { return hit }
        guard let url = Bundle.main.url(forResource: id, withExtension: "webp", subdirectory: "moves"), let source = CGImageSourceCreateWithURL(url as CFURL, nil) else { return nil }
        let options = [kCGImageSourceCreateThumbnailFromImageAlways: true, kCGImageSourceThumbnailMaxPixelSize: pixels, kCGImageSourceShouldCacheImmediately: true] as CFDictionary
        var clip = Clip(frames: [], ends: []), at = 0.0, cost = 0
        for n in 0..<(all ? CGImageSourceGetCount(source) : 1) {
            guard let image = CGImageSourceCreateThumbnailAtIndex(source, n, options) else { continue }
            let info = (CGImageSourceCopyPropertiesAtIndex(source, n, nil) as? [CFString: Any])?[kCGImagePropertyWebPDictionary] as? [CFString: Any]
            at += max(0.02, info?[kCGImagePropertyWebPUnclampedDelayTime] as? Double ?? 0.18); clip.frames.append(UIImage(cgImage: image)); clip.ends.append(at); cost += image.bytesPerRow * image.height
        }
        guard !clip.frames.isEmpty else { return nil }
        Self.cache.setObject(Box(clip), forKey: "\(id)/\(pixels)/\(all)" as NSString, cost: cost); return clip
    }
}

/// One exercise animation on white. Paused, it keeps the frame it was on.
struct ClipView: View {
    var id: String, pixels: Int, moving: Bool
    @State private var clip: Clips.Clip?
    @State private var held = 0.0
    @State private var began = Date.now
    var body: some View {
        let shown = clip ?? Clips.ready(id, pixels, true) ?? Clips.ready(id, pixels, false)
        TimelineView(.animation(minimumInterval: 1 / 15, paused: !moving || (shown?.frames.count ?? 0) < 2)) { t in
            ZStack {
                Color.white
                if let c = shown {
                    let at = (held + (moving ? max(0, t.date.timeIntervalSince(began)) : 0)).truncatingRemainder(dividingBy: c.length)
                    // The files sit on slightly different off-whites; this brings them all to white and trims their edges.
                    Image(uiImage: c.frames[c.ends.firstIndex { at < $0 } ?? 0]).resizable().scaledToFit().contrast(1.08).brightness(0.02).scaleEffect(1.02)
                }
            }
        }
        .task(id: "\(id)\(moving)") { if let c = await Clips.shared.load(id, pixels: pixels, all: moving || held > 0) { clip = c } }
        .onChange(of: moving) { _, on in if on { began = .now } else if let c = clip { held = (held + Date.now.timeIntervalSince(began)).truncatingRemainder(dividingBy: c.length) } }
    }
}

/// Round still picture for lists.
struct Figure: View {
    @Environment(Model.self) private var model
    var title: String, size: CGFloat
    var body: some View {
        Group {
            if let art = model.about(title).art { ClipView(id: art, pixels: 240, moving: false).padding(size * 0.06) }
            else { Image(systemName: "dumbbell.fill").font(.system(size: size * 0.34)).foregroundStyle(Color(hex: 0x9a93ab)).frame(maxWidth: .infinity, maxHeight: .infinity) }
        }.frame(width: size, height: size).background(.white).clipShape(.circle).accessibilityHidden(true)
    }
}

// MARK: the page of one exercise: summary, history, how to

struct Detail: Decodable {
    struct Point: Decodable, Hashable { var t: Double, label: String, v: Double, text: String; var date: Date { Date(timeIntervalSince1970: t) } }
    struct Metric: Decodable, Identifiable { var key: String, name: String, points: [Point]; var id: String { key } }
    struct Row: Decodable, Hashable { var title: String, value: String, sub: String }
    struct Session: Decodable, Hashable { var title: String, date: String, sets: [Row] }
    var metrics: [Metric], records: [Row], sets: [Row], sessions: [Session]
    /// Why there is nothing to show, when there is not.
    var none: String
}

struct ExercisePage: View {
    @Environment(Model.self) private var model
    @Environment(\.dismiss) private var dismiss
    @Environment(\.accessibilityReduceMotion) private var still
    var title: String
    @State private var tab = 0
    @State private var playing = true
    @State private var data: Detail?
    var body: some View {
        let a = model.about(title)
        VStack(spacing: 0) {
            HStack { Text(a.name).font(.headline).lineLimit(1); Spacer(); Button(T("close")) { dismiss() }.fontWeight(.semibold).frame(minHeight: 44) }.padding(.horizontal, 20).padding(.top, 10)
            HStack(spacing: 0) {
                ForEach(Array(["tabSum", "tabHis", "tabHow"].enumerated()), id: \.offset) { n, key in
                    Button { tab = n } label: { VStack(spacing: 8) { Text(T(key)).fontWeight(tab == n ? .semibold : .regular).foregroundStyle(tab == n ? Color.paper : Color.dim); Rectangle().fill(tab == n ? Color.pink : .clear).frame(height: 3) }.frame(maxWidth: .infinity, minHeight: 44, alignment: .bottom).contentShape(.rect) }.accessibilityAddTraits(tab == n ? .isSelected : [])
                }
            }.buttonStyle(.plain).font(.subheadline).background(alignment: .bottom) { Color.raised.frame(height: 1) }
            ScrollView {
                VStack(alignment: .leading, spacing: 20) {
                    if tab != 1, let art = a.art { stage(art, a.name) }
                    Group {
                        switch tab {
                        case 0: Summary(about: a, data: data)
                        case 1: history
                        default: steps(a)
                        }
                    }.padding(.horizontal, 20)
                }.padding(.top, tab == 1 || a.art == nil ? 20 : 0).padding(.bottom, 30)
            }.id(tab)
        }.background(Color.night).foregroundStyle(Color.paper).onAppear { playing = !still; if data == nil { data = model.script.decode("detail", [title]) } }.sensoryFeedback(.selection, trigger: tab)
    }
    private func stage(_ art: String, _ name: String) -> some View {
        ClipView(id: art, pixels: 1024, moving: playing).aspectRatio(4 / 3, contentMode: .fit).frame(maxWidth: .infinity).clipped()
            .overlay(alignment: .topTrailing) { Button { playing.toggle() } label: { Image(systemName: playing ? "pause.fill" : "play.fill").font(.footnote).foregroundStyle(.white).frame(width: 30, height: 30).background(Color(hex: 0x8d8899), in: .circle).frame(width: 52, height: 52).contentShape(.rect) }.accessibilityLabel(T(playing ? "pause" : "play")) }
    }
    @ViewBuilder private var history: some View {
        let list = data?.sessions ?? []
        if list.isEmpty { Text(data?.none ?? "").foregroundStyle(Color.dim) }
        LazyVStack(alignment: .leading, spacing: 26) {
            ForEach(Array(list.enumerated()), id: \.offset) { _, s in
                VStack(alignment: .leading, spacing: 4) {
                    Text(s.title).font(.headline); Text(s.date).font(.subheadline).foregroundStyle(Color.dim).padding(.bottom, 6)
                    ForEach(Array(s.sets.enumerated()), id: \.offset) { n, x in HStack(spacing: 16) { Text(x.title).fontWeight(.bold).frame(width: 28); Text(x.value); Spacer() }.monospacedDigit().padding(.horizontal, 10).frame(minHeight: 40).background(n % 2 == 0 ? Color.card : .clear, in: .rect(cornerRadius: 8)).accessibilityElement(children: .combine) }
                }
            }
        }
    }
    @ViewBuilder private func steps(_ a: About) -> some View {
        Text(a.name).font(.loud(34, .largeTitle))
        if a.steps.isEmpty { Text(T("noFigure")).foregroundStyle(Color.dim) } else if a.near { Text(T("nearNote")).font(.subheadline).foregroundStyle(Color.dim) }
        ForEach(Array(a.steps.enumerated()), id: \.offset) { n, s in
            HStack(alignment: .firstTextBaseline, spacing: 14) { Text("\(n + 1)").font(.loud(28)).foregroundStyle(Color.pink).frame(width: 20); Text(s).fixedSize(horizontal: false, vertical: true) }.accessibilityElement(children: .combine)
        }
    }
}

private struct Summary: View {
    var about: About, data: Detail?
    @State private var metric: String?
    @State private var months = 3
    @State private var picked: Date?
    @State private var open = true
    var body: some View {
        VStack(alignment: .leading, spacing: 4) {
            Text(about.name).font(.loud(34, .largeTitle)).padding(.bottom, 4)
            if !about.muscle.isEmpty { Text(T("primary", ["m": about.muscle])).font(.subheadline) }
            if !about.help.isEmpty { Text(T("secondary", ["m": about.help])).font(.subheadline).foregroundStyle(Color.dim) }
            if about.near { Text(T("nearNote")).font(.footnote).foregroundStyle(Color.dim).padding(.top, 6) }
        }
        if let data, let m = data.metrics.first(where: { $0.key == metric }) ?? data.metrics.first {
            chart(m)
            ScrollView(.horizontal) { HStack(spacing: 8) { ForEach(data.metrics) { x in Button { metric = x.key; picked = nil } label: { Text(x.name).font(.subheadline.weight(.semibold)).padding(.horizontal, 14).frame(height: 44).background(x.key == m.key ? Color.paper : Color.raised, in: .capsule).foregroundStyle(x.key == m.key ? Color.night : Color.paper) }.accessibilityAddTraits(x.key == m.key ? .isSelected : []) } } }.scrollIndicators(.hidden).scrollClipDisabled()
            VStack(alignment: .leading, spacing: 14) { Text(T("records")).font(.headline); ForEach(data.records, id: \.self) { row($0) }; Text(T("recNote")).font(.footnote).foregroundStyle(Color.dim) }.card()
            if !data.sets.isEmpty {
                VStack(alignment: .leading, spacing: 14) {
                    Button { withAnimation(.snappy(duration: 0.2)) { open.toggle() } } label: { HStack { Text(T("setRecords")).font(.headline); Spacer(); Image(systemName: "chevron.down").rotationEffect(.degrees(open ? 180 : 0)).foregroundStyle(Color.dim) }.frame(minHeight: 28).contentShape(.rect) }.buttonStyle(.plain)
                    if open {
                        HStack { Text(T("reps")).frame(width: 56, alignment: .leading); Text(T("bestAt")); Spacer() }.font(.caption).foregroundStyle(Color.dim)
                        ForEach(data.sets, id: \.self) { s in HStack { Text(s.title).fontWeight(.bold).frame(width: 56, alignment: .leading); Text(s.value).fontWeight(.semibold); Spacer(); Text(s.sub).font(.subheadline).foregroundStyle(Color.dim) }.monospacedDigit().accessibilityElement(children: .combine) }
                    }
                }.card()
            }
        } else if let data { Text(data.none).foregroundStyle(Color.dim) }
    }
    private func row(_ r: Detail.Row) -> some View { HStack(alignment: .firstTextBaseline) { VStack(alignment: .leading, spacing: 2) { Text(r.title); Text(r.sub).font(.caption).foregroundStyle(Color.dim) }; Spacer(); Text(r.value).fontWeight(.semibold).monospacedDigit() }.accessibilityElement(children: .combine) }
    private func chart(_ m: Detail.Metric) -> some View {
        let from = Calendar.current.date(byAdding: .month, value: -months, to: .now) ?? .now, list = m.points.filter { $0.date >= from }
        let on = picked.flatMap { d in list.min { abs($0.date.timeIntervalSince(d)) < abs($1.date.timeIntervalSince(d)) } } ?? list.last
        return VStack(alignment: .leading, spacing: 12) {
            HStack(alignment: .firstTextBaseline) {
                if let on { Text(on.text).font(.loud(34)).contentTransition(.numericText()); Text(on.label).font(.subheadline).foregroundStyle(Color.dim) }
                Spacer()
                Menu { Picker("", selection: $months) { Text(T("lastM")).tag(1); Text(T("last3")).tag(3); Text(T("last6")).tag(6) } } label: { HStack(spacing: 4) { Text(T(months == 1 ? "lastM" : months == 3 ? "last3" : "last6")); Image(systemName: "chevron.down").font(.caption2) }.font(.subheadline.weight(.semibold)).frame(minHeight: 44) }.onChange(of: months) { picked = nil }
            }
            if list.isEmpty { Text(T("noRange")).foregroundStyle(Color.dim).frame(maxWidth: .infinity, minHeight: 170) } else {
                Chart {
                    ForEach(list, id: \.self) { p in
                        LineMark(x: .value("t", p.date), y: .value("v", p.v)).foregroundStyle(Color.mint).lineStyle(StrokeStyle(lineWidth: 2, lineCap: .round, lineJoin: .round))
                        if list.count < 16 { PointMark(x: .value("t", p.date), y: .value("v", p.v)).foregroundStyle(Color.mint).symbolSize(36) }
                    }
                    if let on {
                        if picked != nil { RuleMark(x: .value("t", on.date)).foregroundStyle(Color.dim.opacity(0.5)).lineStyle(StrokeStyle(lineWidth: 1)) }
                        PointMark(x: .value("t", on.date), y: .value("v", on.v)).foregroundStyle(Color.paper).symbolSize(80)
                    }
                }
                .chartXSelection(value: $picked).chartYScale(domain: 0...((list.map(\.v).max() ?? 1) * 1.12))
                .chartYAxis { AxisMarks(position: .leading, values: .automatic(desiredCount: 4)) { AxisGridLine().foregroundStyle(Color.raised); AxisValueLabel().foregroundStyle(Color.dim) } }
                .chartXAxis { AxisMarks(values: .automatic(desiredCount: 4)) { v in AxisValueLabel(format: .dateTime.day().month(.abbreviated).locale(Locale(identifier: Model.shared.spanish ? "es" : "en_GB"))).foregroundStyle(Color.dim) } }
                .frame(height: 180).accessibilityElement().accessibilityLabel(m.name + ". " + list.map { "\($0.label): \($0.text)" }.joined(separator: ". "))
            }
        }.sensoryFeedback(.selection, trigger: picked == nil ? nil : on)
    }
}

struct Credits: View {
    @Environment(\.dismiss) private var dismiss
    var body: some View {
        ScrollView { VStack(alignment: .leading, spacing: 16) {
            HStack { Text(T("credits")).font(.loud(34)); Spacer(); Button(T("close")) { dismiss() }.fontWeight(.semibold).frame(minHeight: 44) }
            Text(T("creditT")).fixedSize(horizontal: false, vertical: true)
            Link(T("creditSrc"), destination: URL(string: "https://github.com/laurentwu/open-exercises-dataset")!).underline().frame(minHeight: 32)
            Link(T("creditLic"), destination: URL(string: "https://creativecommons.org/licenses/by/4.0/")!).underline().frame(minHeight: 32)
            Text(T("creditBody")).fixedSize(horizontal: false, vertical: true)
            Link(T("creditBodyLic"), destination: URL(string: "https://github.com/HichamELBSI/react-native-body-highlighter")!).underline().frame(minHeight: 32)
        }.padding(20).padding(.top, 8).frame(maxWidth: .infinity, alignment: .leading) }.background(Color.night).foregroundStyle(Color.paper).presentationDetents([.medium, .large])
    }
}

struct ExercisePicker: View {
    @Environment(Model.self) private var model
    @Environment(\.dismiss) private var dismiss
    var single: Bool, done: ([CatalogItem]) -> Void
    @State private var query = ""
    @State private var muscle: String?
    @State private var chosen: [CatalogItem] = []
    @State private var how: Titled?
    var body: some View {
        let words = plain(query).split(separator: " ").map(String.init)
        let list = model.catalog.filter { x in (muscle == nil || x.muscle == muscle) && words.allSatisfy { plain(x.name + " " + x.title + " " + x.muscleName).contains($0) } }
        NavigationStack {
            List {
                if !model.catalogNote.isEmpty { Text(model.catalogNote).font(.footnote).foregroundStyle(Color.dim).listRowBackground(Color.night).listRowSeparator(.hidden) }
                ForEach(list) { x in
                    let on = chosen.contains(x)
                    HStack(spacing: 14) {
                        Button { how = Titled(id: x.title) } label: { Figure(title: x.title, size: 58) }.accessibilityLabel("\(x.name), \(T("howTo"))")
                        Button { if single { done([x]); dismiss() } else if on { chosen.removeAll { $0 == x } } else { chosen.append(x) } } label: {
                            HStack { VStack(alignment: .leading, spacing: 2) { Text(x.name).fontWeight(.semibold).multilineTextAlignment(.leading); Text(x.muscleName).font(.subheadline).foregroundStyle(Color.dim) }; Spacer(minLength: 0); if on { Image(systemName: "checkmark.circle.fill").font(.title2).foregroundStyle(Color.mint) } }.contentShape(.rect)
                        }.accessibilityAddTraits(on ? .isSelected : [])
                    }.buttonStyle(.plain).listRowBackground(on ? Color.card : Color.night).listRowSeparatorTint(.raised)
                }
                if list.isEmpty { Text(T("noneFound")).foregroundStyle(Color.dim).listRowBackground(Color.night).listRowSeparator(.hidden) }
            }
            .listStyle(.plain).scrollContentBackground(.hidden).background(Color.night).scrollDismissesKeyboard(.immediately)
            .searchable(text: $query, placement: .navigationBarDrawer(displayMode: .always), prompt: T("searchEx"))
            .safeAreaInset(edge: .top) { filters }
            .safeAreaInset(edge: .bottom) { if !chosen.isEmpty { Button(chosen.count == 1 ? T("add1") : T("addN", ["n": chosen.count])) { done(chosen); dismiss() }.buttonStyle(Big(fill: .mint)).padding(16) } }
            .navigationTitle(T(single ? "replace" : "exercises")).navigationBarTitleDisplayMode(.inline)
            .toolbar { ToolbarItem(placement: .cancellationAction) { Button(T("cancel")) { dismiss() } } }
        }.foregroundStyle(Color.paper).task { await model.loadCatalog() }.sheet(item: $how) { ExercisePage(title: $0.id) }
    }
    private var filters: some View {
        var seen = Set<String>(); let all = model.catalog.filter { seen.insert($0.muscle).inserted }.sorted { $0.muscleName.localizedCompare($1.muscleName) == .orderedAscending }
        return ScrollView(.horizontal) { HStack(spacing: 8) { chip(T("all"), nil); ForEach(all) { chip($0.muscleName, $0.muscle) } }.padding(.horizontal, 16).padding(.vertical, 8) }.scrollIndicators(.hidden).background(Color.night)
    }
    private func chip(_ name: String, _ key: String?) -> some View { Button { muscle = key } label: { Text(name).font(.subheadline.weight(.semibold)).padding(.horizontal, 14).frame(height: 44).background(muscle == key ? Color.paper : Color.raised, in: .capsule).foregroundStyle(muscle == key ? Color.night : Color.paper) }.accessibilityAddTraits(muscle == key ? .isSelected : []) }
    private func plain(_ s: String) -> String { s.folding(options: [.diacriticInsensitive, .caseInsensitive], locale: nil) }
}
