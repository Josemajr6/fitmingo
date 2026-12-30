import AudioToolbox
import Foundation

/// The app's own short sounds. The silent switch mutes them and music keeps playing.
@MainActor enum Sound: String {
    case message, reply, tick, rest, mission, finish, tab, medal
    static var on: Bool { get { !UserDefaults.standard.bool(forKey: "mute") } set { UserDefaults.standard.set(!newValue, forKey: "mute") } }
    private static var loaded: [Sound: SystemSoundID] = [:]
    func play() {
        guard Self.on else { return }
        if Self.loaded[self] == nil, let url = Bundle.main.url(forResource: rawValue, withExtension: "caf") { var id: SystemSoundID = 0; if AudioServicesCreateSystemSoundID(url as CFURL, &id) == noErr { Self.loaded[self] = id } }
        if let id = Self.loaded[self] { AudioServicesPlaySystemSound(id) }
    }
}
