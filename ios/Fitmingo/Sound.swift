import AVFoundation
import AudioToolbox
import UIKit

/// The app's own short sounds. The silent switch mutes them and music keeps playing.
@MainActor enum Sound: String {
    case message, reply, tick, rest, mission, finish, medal
    static var on: Bool { get { !UserDefaults.standard.bool(forKey: "mute") } set { UserDefaults.standard.set(!newValue, forKey: "mute") } }
    private static var loaded: [Sound: SystemSoundID] = [:]
    func play() {
        guard Self.on else { return }
        if Self.loaded[self] == nil, let url = Bundle.main.url(forResource: rawValue, withExtension: "caf") { var id: SystemSoundID = 0; if AudioServicesCreateSystemSoundID(url as CFURL, &id) == noErr { Self.loaded[self] = id } }
        if let id = Self.loaded[self] { AudioServicesPlaySystemSound(id) }
    }
}

/// A trainer murmuring, made by tunes.js. The silent switch mutes it and music keeps playing.
@MainActor @Observable final class Voice {
    /// How much has been said, from 0 to 1. Whoever shows the words goes at the same pace.
    private(set) var said = 1.0
    @ObservationIgnored private var player: AVAudioPlayer?
    func stop() { player?.stop(); player = nil; said = 1 }
    func say(_ who: String, _ text: String, most: Double = 6) async {
        stop(); guard Sound.on, !UIAccessibility.isVoiceOverRunning else { return Sound.message.play() }
        let still = UIAccessibility.isReduceMotionEnabled, spanish = Model.shared.spanish; if !still { said = 0 }
        let wav = await Task.detached { Script(spanish: spanish).talk(who, text, most: most).map(Self.wav) }.value
        guard !Task.isCancelled, let wav else { return stop() }
        try? AVAudioSession.sharedInstance().setCategory(.ambient)
        guard let p = try? AVAudioPlayer(data: wav) else { stop(); return Sound.message.play() }
        player = p; p.volume = 0.7; guard p.play() else { return stop() }
        while p === player, p.isPlaying { if !still { said = p.currentTime / p.duration }; try? await Task.sleep(for: .milliseconds(33)); if Task.isCancelled { break } }
        if p === player { stop() }
    }
    /// Samples at 44100 Hz as a sound file in memory.
    nonisolated static func wav(_ s: [Float]) -> Data {
        var d = Data("RIFF".utf8); func add<T: FixedWidthInteger>(_ x: T) { withUnsafeBytes(of: x.littleEndian) { d.append(contentsOf: $0) } }
        let n = UInt32(s.count * 2); add(36 + n); d += Data("WAVEfmt ".utf8); add(UInt32(16)); add(UInt16(1)); add(UInt16(1)); add(UInt32(44100)); add(UInt32(88200)); add(UInt16(2)); add(UInt16(16)); d += Data("data".utf8); add(n)
        for v in s { add(Int16(max(-1, min(1, v)) * 32767)) }; return d
    }
}
