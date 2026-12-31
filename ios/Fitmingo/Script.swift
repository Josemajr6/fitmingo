import CoreGraphics
import Foundation
import JavaScriptCore

/// Hosts the scripts shared with the web version. One instance per thread of work.
final class Script {
    let context = JSContext()!
    private let bridge: JSValue
    private var canvas: (CGContext, Canvas)?

    init(spanish: Bool, folder: URL? = nil) {
        context.exceptionHandler = { _, error in
            #if DEBUG
            print("Script error:", error?.toString() ?? "", error?.objectForKeyedSubscript("stack")?.toString() ?? "")
            #endif
        }
        context.evaluateScript("var window = this, navigator = { language: '\(spanish ? "es" : "en")' };")
        for name in ["engine", "demo", "text", "library", "exercises", "art", "cast", "face", "names", "reel", "bridge", "foods", "food", "quests", "voices", "lines", "say-tito", "say-charly", "say-travis", "say-goran", "say-tony", "say-tray", "say-luz", "coach", "medals", "inbox", "me", "moment"] {
            let url = folder?.appendingPathComponent(name + ".js") ?? Bundle.main.url(forResource: name, withExtension: "js")!
            context.evaluateScript(try! String(contentsOf: url, encoding: .utf8), withSourceURL: url)
        }
        bridge = context.objectForKeyedSubscript("Bridge")
    }

    @discardableResult func call(_ name: String, _ arguments: [Any] = []) -> JSValue { bridge.invokeMethod(name, withArguments: arguments) }
    func string(_ name: String, _ arguments: [Any] = []) -> String { let v = call(name, arguments); return v.isString ? v.toString() : "" }
    func decode<T: Decodable>(_ name: String, _ arguments: [Any] = []) -> T? { try? JSONDecoder().decode(T.self, from: Data(string(name, arguments).utf8)) }
    func text(_ key: String, _ values: [String: Any] = [:]) -> String { string("text", [key, values]) }

    func drawing(_ face: String?, bare: Bool = false, close: String = "") -> String { string("svg", [face ?? NSNull(), bare, close]) }
    func avatar(_ face: String?, size: Int, bare: Bool = false, close: String = "") -> CGImage? { SVGPainter.image(drawing(face, bare: bare, close: close), size: size) }

    /// How a trainer stands t seconds after starting to talk, and one of their layers. See cast.js.
    struct Pose { var turn = 0.0, hair = 0.0, bob = 0.0, side = 0.0, mood = 0, mouth = 0, lid = 0 }
    private lazy var actor = context.objectForKeyedSubscript("Cast")!
    func pose(_ cast: Int, at t: Double, say: String, loud: Bool) -> Pose {
        guard let v = actor.invokeMethod("frame", withArguments: [cast, t, say, loud])?.toArray() as? [Double], v.count == 7 else { return Pose() }
        return Pose(turn: v[0], hair: v[1], bob: v[2], side: v[3], mood: Int(v[4]), mouth: Int(v[5]), lid: Int(v[6]))
    }
    func layer(_ cast: Int, _ n: Int, mood: Int = 0, mouth: Int = 0, lid: Int = 0) -> String { actor.invokeMethod("still", withArguments: [cast, n, mood, mouth, lid]).toString() }

    /// Hands raw pixels to the script without going through text.
    func bytes(_ data: Data) -> JSValue {
        let copy = UnsafeMutableRawPointer.allocate(byteCount: data.count, alignment: 8)
        data.copyBytes(to: copy.assumingMemoryBound(to: UInt8.self), count: data.count)
        let array = JSObjectMakeTypedArrayWithBytesNoCopy(context.jsGlobalContextRef, kJSTypedArrayTypeUint8Array, copy, data.count, { p, _ in p?.deallocate() }, nil, nil)
        return JSValue(jsValueRef: array, in: context)
    }

    func prepareReel(kind: String, hook: String, face: String, demo: Bool, kit: String = "{}", guest: String? = nil, options: String = "{}", said: String = "") {
        let person = avatar(face, size: 1200, bare: true).map(Picture.init), talker = kind == "coach" ? string("speaker", [said]) : "", coach = avatar(talker.isEmpty ? nil : talker, size: 1400, bare: true).map(Picture.init), duo = guest.flatMap { avatar($0, size: 1300, bare: true) }.map(Picture.init)
        call("reel", [kind, hook, person ?? NSNull(), coach ?? NSNull(), demo, kit, duo ?? NSNull(), options])
    }
    var reelLength: Double { call("length").toDouble() }
    func drawReel(_ g: CGContext, at time: Double) {
        if canvas?.0 !== g { canvas = (g, Canvas(g)) }
        call("frame", [canvas!.1, time])
    }
}
