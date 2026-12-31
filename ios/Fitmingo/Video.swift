import AVFoundation
import SwiftUI

/// What the person picked for the video. reelMenu in bridge.js lists what there is.
struct ReelOptions: Codable, Hashable { var short = false, hide: [String] = [], tune = "paseo", color = "" }
struct ReelMenu: Decodable {
    struct Item: Decodable, Identifiable { var key: String, name: String, colors: [String]?, lock: String?; var id: String { key } }
    /// The kind asked for, or the first there is enough data for.
    var kind: String, kinds: [Item], hooks: [String], hide: [Item], colors: [Item], tunes: [Item]
}

struct VideoScreen: View {
    @Environment(Model.self) private var model
    @State private var hook = ""
    @State private var options = ReelOptions()
    @State private var ear: AVAudioPlayer?
    @State private var progress: Double?
    @State private var made: Made?
    @State private var failed = false
    @State private var job: Task<Void, Never>?
    @State private var why = ""
    @FocusState private var typing: Bool
    struct Made: Equatable { var url: URL, poster: UIImage }

    var body: some View {
        let menu: ReelMenu? = model.script.decode("reelMenu", [model.reelKind, Quests.shared.board?.kit ?? "{}"])
        NavigationStack {
            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    strip { ForEach(menu?.kinds ?? []) { k in
                        if let lock = k.lock, !lock.isEmpty {
                            Button { withAnimation(.snappy) { why = why == lock ? "" : lock } } label: { Label(k.name, systemImage: "lock.fill").font(.subheadline.weight(.semibold)).foregroundStyle(Color.dim).padding(.horizontal, 14).frame(height: 44).overlay(Capsule().strokeBorder(Color.raised, lineWidth: 2)) }.buttonStyle(Press()).accessibilityHint(T("v_locked"))
                        } else { Chip(name: k.name, on: k.key == model.reelKind) { why = ""; model.reelKind = k.key } }
                    } }.disabled(progress != nil)
                    if !why.isEmpty { Text(why).foregroundStyle(Color.dim).fixedSize(horizontal: false, vertical: true) }
                    Group {
                        if let made { Player(url: made.url) } else { Preview(kind: model.reelKind, hook: hook, options: options, running: progress == nil && model.tab == .video) }
                    }.aspectRatio(9 / 16, contentMode: .fit).containerRelativeFrame(.vertical) { h, _ in min(h * 0.62, 520) }.clipShape(.rect(cornerRadius: 18)).frame(maxWidth: .infinity)
                    if let progress { Text(T("making")); Meter(value: progress, color: .pink) }
                    else if let made {
                        ShareLink(item: made.url, preview: SharePreview("Fitmingo", image: Image(uiImage: made.poster))) { Label(T("share"), systemImage: "square.and.arrow.up") }.buttonStyle(Big())
                        Button(T("again")) { self.made = nil }.frame(maxWidth: .infinity, minHeight: 44)
                    } else {
                        TextField(menu?.hooks.first ?? "", text: $hook).focused($typing).submitLabel(.done).padding(14).background(Color.raised, in: .rect(cornerRadius: 12)).accessibilityLabel(T("hook")).onChange(of: hook) { _, v in if v.count > 70 { hook = String(v.prefix(70)) } }
                        if let menu { idea(menu) }
                        if failed { Notice(text: T("videoFail")) }
                        Button(T("rec"), action: make).buttonStyle(Big())
                        if let menu { choices(menu) }
                    }
                    Text(T("shows")).font(.footnote).foregroundStyle(Color.dim)
                }.padding(16)
            }.scrollDismissesKeyboard(.interactively).background(Color.night).navigationTitle(T("reelT")).navigationBarTitleDisplayMode(.inline)
        }
        .onChange(of: menu?.kind, initial: true) { _, k in if let k, k != model.reelKind { model.reelKind = k } }
        .onChange(of: model.reelKind) { made = nil; hook = ""; failed = false }
        .onDisappear { typing = false }
    }
    private func strip(@ViewBuilder _ row: () -> some View) -> some View { ScrollView(.horizontal, showsIndicators: false) { HStack(spacing: 8, content: row).padding(.horizontal, 16) }.padding(.horizontal, -16) }
    private func idea(_ menu: ReelMenu) -> some View {
        Button { let now = hook.isEmpty ? menu.hooks[0] : hook, i = menu.hooks.firstIndex(of: now) ?? -1; hook = menu.hooks[(i + 1) % menu.hooks.count] } label: { Label(T("v_ideas"), systemImage: "arrow.triangle.2.circlepath").frame(minHeight: 44).contentShape(.rect) }.buttonStyle(.plain)
    }
    private func swatch(_ colors: [String], on: Bool) -> some View {
        HStack(spacing: 0) { ForEach(Array(colors.enumerated()), id: \.offset) { item in Color(hex: UInt32(item.element.dropFirst(), radix: 16) ?? 0) } }
            .frame(width: 64, height: 44).clipShape(.rect(cornerRadius: 12)).padding(4).overlay(RoundedRectangle(cornerRadius: 16).stroke(on ? Color.paper : .clear, lineWidth: 3))
    }
    private func title(_ key: String) -> some View { Text(T(key)).font(.headline).padding(.top, 6).accessibilityAddTraits(.isHeader) }
    @ViewBuilder private func choices(_ menu: ReelMenu) -> some View {
        let color = menu.colors.contains { $0.key == options.color } ? options.color : menu.colors.first?.key
        title("v_color")
        strip { ForEach(menu.colors) { c in
            Button { options.color = c.key } label: {
                swatch(c.colors ?? [], on: c.key == color)
            }.buttonStyle(Press()).accessibilityLabel(c.name).accessibilityAddTraits(c.key == color ? .isSelected : [])
        } }
        title("v_len")
        strip { Chip(name: T("v_short"), on: options.short) { options.short = true }; Chip(name: T("v_long"), on: !options.short) { options.short = false } }
        title("v_tune")
        strip { ForEach(menu.tunes) { t in Chip(name: t.name, on: t.key == options.tune) { options.tune = t.key; hear() } } }
        if !menu.hide.isEmpty {
            title("v_show")
            strip { ForEach(menu.hide) { h in Chip(name: h.name, on: !options.hide.contains(h.key)) { if options.hide.contains(h.key) { options.hide.removeAll { $0 == h.key } } else { options.hide.append(h.key) } } } }
        }
    }
    /// A few seconds of the tune just picked.
    private func hear() {
        ear?.stop(); ear = nil; guard options.tune != "none" else { return }
        let order = ReelOrder(model: model, hook: hook, options: options), tune = options.tune
        Task {
            let url = await Task.detached { () -> URL? in guard let s = order.script().soundtrack() else { return nil }; let u = FileManager.default.temporaryDirectory.appending(path: "tune.m4a"); try? ReelOrder.write(Array(s.prefix(44100 * 5)), to: u); return u }.value
            guard options.tune == tune, model.tab == .video, let url else { return }
            try? AVAudioSession.sharedInstance().setCategory(.playback, options: .mixWithOthers); ear = try? AVAudioPlayer(contentsOf: url); ear?.play()
        }
    }
    private func make() {
        ear?.stop()
        typing = false; failed = false; progress = 0; let order = ReelOrder(model: model, hook: hook, options: options)
        job = Task {
            do { let url = try await order.render { p in Task { @MainActor in if progress != nil { progress = p } } }; made = Made(url: url, poster: order.poster() ?? UIImage()) } catch { failed = true }
            progress = nil
        }
    }
}

/// Everything a video needs, copied out so it can be drawn away from the main thread.
struct ReelOrder: Sendable {
    var workouts: String, profile: String, face: String, kind: String, hook: String, demo: Bool, spanish: Bool, kit: String, guest: String?, options: String, said: String
    @MainActor init(model: Model, hook: String, options: ReelOptions) {
        said = Phone.shared.said; struct All: Encodable { var short: Bool, hide: [String], tune: String, color: String, said: String, guest: String? }
        self.options = json(All(short: options.short, hide: options.hide, tune: options.tune, color: options.color, said: said, guest: Quests.shared.board?.prizes.first { $0.kind == "duo" && $0.on }?.coach))
        workouts = Model.string(model.workouts); profile = json(model.profile); face = json(model.profile.face); kind = model.reelKind; self.hook = hook; demo = model.demo; spanish = model.spanish
        let board = Quests.shared.board; kit = board?.kit ?? "{}"; guest = board?.prizes.first { $0.kind == "duo" && $0.on }.flatMap { Phone.shared.person($0.coach)?.face }.map(json)
    }
    func script() -> Script { let s = Script(spanish: spanish); s.call("load", [workouts, profile]); s.prepareReel(kind: kind, hook: hook, face: face, demo: demo, kit: kit, guest: guest, options: options, said: said); return s }
    /// Plain samples into a small audio file.
    static func write(_ s: [Float], to url: URL) throws {
        try? FileManager.default.removeItem(at: url)
        let file = try AVAudioFile(forWriting: url, settings: [AVFormatIDKey: kAudioFormatMPEG4AAC, AVSampleRateKey: 44100, AVNumberOfChannelsKey: 1, AVEncoderBitRateKey: 128_000])
        guard let b = AVAudioPCMBuffer(pcmFormat: file.processingFormat, frameCapacity: AVAudioFrameCount(s.count)), let to = b.floatChannelData?[0] else { throw CocoaError(.fileWriteUnknown) }
        s.withUnsafeBufferPointer { to.update(from: $0.baseAddress!, count: s.count) }; b.frameLength = AVAudioFrameCount(s.count); try file.write(from: b)
    }
    func poster() -> UIImage? { guard let g = bitmap(540, 960) else { return nil }; let s = script(); s.drawReel(g, at: s.reelLength - 0.1); return g.makeImage().map { UIImage(cgImage: $0) } }

    /// 1080 x 1920, 30 frames a second, then the soundtrack is laid under it.
    func render(_ report: @escaping @Sendable (Double) -> Void) async throws -> URL {
        let order = self
        return try await Task.detached(priority: .userInitiated) {
            let folder = FileManager.default.temporaryDirectory.appending(path: "reel"); try? FileManager.default.removeItem(at: folder); try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
            let silent = folder.appending(path: "silent.mp4"), out = folder.appending(path: "fitmingo.mp4"), script = order.script(), frames = Int(script.reelLength * 30)
            let writer = try AVAssetWriter(url: silent, fileType: .mp4)
            let input = AVAssetWriterInput(mediaType: .video, outputSettings: [AVVideoCodecKey: AVVideoCodecType.h264, AVVideoWidthKey: 1080, AVVideoHeightKey: 1920, AVVideoCompressionPropertiesKey: [AVVideoAverageBitRateKey: 9_000_000],
                AVVideoColorPropertiesKey: [AVVideoColorPrimariesKey: AVVideoColorPrimaries_ITU_R_709_2, AVVideoTransferFunctionKey: AVVideoTransferFunction_ITU_R_709_2, AVVideoYCbCrMatrixKey: AVVideoYCbCrMatrix_ITU_R_709_2]])
            input.expectsMediaDataInRealTime = false
            let adaptor = AVAssetWriterInputPixelBufferAdaptor(assetWriterInput: input, sourcePixelBufferAttributes: [kCVPixelBufferPixelFormatTypeKey as String: kCVPixelFormatType_32BGRA, kCVPixelBufferWidthKey as String: 1080, kCVPixelBufferHeightKey as String: 1920])
            writer.add(input); guard writer.startWriting() else { throw writer.error ?? CocoaError(.fileWriteUnknown) }; writer.startSession(atSourceTime: .zero)
            for i in 0..<frames {
                try Task.checkCancellation()
                while !input.isReadyForMoreMediaData { if writer.status != .writing { throw writer.error ?? CocoaError(.fileWriteUnknown) }; try await Task.sleep(for: .milliseconds(4)) }
                try autoreleasepool {
                    var buffer: CVPixelBuffer?; CVPixelBufferPoolCreatePixelBuffer(nil, adaptor.pixelBufferPool!, &buffer)
                    guard let buffer else { throw CocoaError(.fileWriteUnknown) }; CVPixelBufferLockBaseAddress(buffer, []); defer { CVPixelBufferUnlockBaseAddress(buffer, []) }
                    guard let g = CGContext(data: CVPixelBufferGetBaseAddress(buffer), width: 1080, height: 1920, bitsPerComponent: 8, bytesPerRow: CVPixelBufferGetBytesPerRow(buffer), space: CGColorSpace(name: CGColorSpace.sRGB)!, bitmapInfo: CGBitmapInfo.byteOrder32Little.rawValue | CGImageAlphaInfo.premultipliedFirst.rawValue) else { throw CocoaError(.fileWriteUnknown) }
                    script.drawReel(g, at: Double(i) / 30); guard adaptor.append(buffer, withPresentationTime: CMTime(value: CMTimeValue(i), timescale: 30)) else { throw writer.error ?? CocoaError(.fileWriteUnknown) }
                }
                if i % 6 == 0 { report(Double(i) / Double(frames)) }
            }
            input.markAsFinished(); await writer.finishWriting(); if let e = writer.error { throw e }
            guard let samples = script.soundtrack() else { try FileManager.default.moveItem(at: silent, to: out); return out } // chosen without music
            let tune = folder.appending(path: "tune.m4a"); try Self.write(samples, to: tune)
            let mix = AVMutableComposition(), picture = AVURLAsset(url: silent), sound = AVURLAsset(url: tune), length = try await picture.load(.duration)
            guard let v = try await picture.loadTracks(withMediaType: .video).first, let a = try await sound.loadTracks(withMediaType: .audio).first, let export = AVAssetExportSession(asset: mix, presetName: AVAssetExportPresetPassthrough) else { throw CocoaError(.fileReadUnknown) }
            let heard = min(length, try await sound.load(.duration))
            try mix.addMutableTrack(withMediaType: .video, preferredTrackID: kCMPersistentTrackID_Invalid)?.insertTimeRange(CMTimeRange(start: .zero, duration: length), of: v, at: .zero)
            try mix.addMutableTrack(withMediaType: .audio, preferredTrackID: kCMPersistentTrackID_Invalid)?.insertTimeRange(CMTimeRange(start: .zero, duration: heard), of: a, at: .zero)
            export.outputURL = out; export.outputFileType = .mp4; export.shouldOptimizeForNetworkUse = true; await export.export(); if let e = export.error { throw e }
            try? FileManager.default.removeItem(at: silent); return out
        }.value
    }
}

/// The video, live, before it is made.
private struct Preview: UIViewRepresentable {
    @Environment(Model.self) private var model
    @Environment(\.accessibilityReduceMotion) private var still
    var kind: String, hook: String, options: ReelOptions, running: Bool
    final class Stage: UIView {
        var script: Script?, options = ReelOptions(), key = "", began = CACurrentMediaTime(), link: CADisplayLink?, still = false
        private let g = bitmap(540, 960)!
        @objc func tick() { guard let script else { return }; let n = script.reelLength; script.drawReel(g, at: still ? n - 0.1 : (CACurrentMediaTime() - began).truncatingRemainder(dividingBy: n + 0.8)); layer.contents = g.makeImage() }
        func run(_ on: Bool) { if on, link == nil { link = CADisplayLink(target: self, selector: #selector(tick)); link?.preferredFrameRateRange = .init(minimum: 24, maximum: 30, preferred: 30); link?.add(to: .main, forMode: .common) } else if !on { link?.invalidate(); link = nil } }
        override func willMove(toWindow w: UIWindow?) { if w == nil { run(false) } }
    }
    func makeUIView(context: Context) -> Stage { let v = Stage(); v.isAccessibilityElement = true; v.accessibilityLabel = T("reelT"); return v }
    func updateUIView(_ v: Stage, context: Context) {
        let order = ReelOrder(model: model, hook: hook, options: options), key = "\(kind)\(order.options.hashValue)\(hook)\(order.face)\(order.profile)\(order.kit)\(model.overview?.stats.map(\.points).joined() ?? "")"
        if v.key != key { let same = v.script != nil && v.key.hasPrefix(kind); v.key = key; v.script = order.script(); if !same || !hook.isEmpty || v.options != options { v.began = CACurrentMediaTime() }; v.options = options }
        v.still = still; v.run(running); if still { v.tick() }
    }
    static func dismantleUIView(_ v: Stage, coordinator: ()) { v.run(false) }
}

private struct Player: UIViewRepresentable {
    var url: URL
    final class Screen: UIView { override class var layerClass: AnyClass { AVPlayerLayer.self }; var player: AVQueuePlayer?, loop: AVPlayerLooper? }
    func makeUIView(context: Context) -> Screen {
        try? AVAudioSession.sharedInstance().setCategory(.playback, options: .mixWithOthers)
        let v = Screen(), p = AVQueuePlayer(); v.player = p; v.loop = AVPlayerLooper(player: p, templateItem: AVPlayerItem(url: url)); (v.layer as? AVPlayerLayer)?.player = p; p.play(); return v
    }
    func updateUIView(_ v: Screen, context: Context) {}
    static func dismantleUIView(_ v: Screen, coordinator: ()) { v.player?.pause() }
}
