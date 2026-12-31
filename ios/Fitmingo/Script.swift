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
        for name in ["engine", "demo", "text", "library", "exercises", "art", "face", "head", "names", "reel", "bridge", "foods", "food", "quests", "voices", "lines", "say-tito", "say-charly", "say-travis", "say-goran", "say-tony", "say-tray", "say-luz", "coach", "medals", "inbox", "me", "moment"] {
            let url = folder?.appendingPathComponent(name + ".js") ?? Bundle.main.url(forResource: name, withExtension: "js")!
            context.evaluateScript(try! String(contentsOf: url, encoding: .utf8), withSourceURL: url)
        }
        bridge = context.objectForKeyedSubscript("Bridge")
    }

    @discardableResult func call(_ name: String, _ arguments: [Any] = []) -> JSValue { bridge.invokeMethod(name, withArguments: arguments) }
    func string(_ name: String, _ arguments: [Any] = []) -> String { let v = call(name, arguments); return v.isString ? v.toString() : "" }
    func decode<T: Decodable>(_ name: String, _ arguments: [Any] = []) -> T? { try? JSONDecoder().decode(T.self, from: Data(string(name, arguments).utf8)) }
    func text(_ key: String, _ values: [String: Any] = [:]) -> String { string("text", [key, values]) }

    /// The program that models the characters.
    var sculpture: String { context.objectForKeyedSubscript("Head").objectForKeyedSubscript("CODE").toString() }
    /// turn is how far the head looks aside; nil for the usual pose.
    func avatar(_ face: String?, size: Int, bare: Bool = false, close: String = "", turn: Double? = nil) -> CGImage? {
        if let image = model(face, size: size, bare: bare, close: close, turn: turn)() { return image }
        return SVGPainter.image(string("svg", [face ?? NSNull(), bare, close]), size: size)
    }

    /// What is left to do for a picture once the script has said its part. It can run on any thread.
    func model(_ face: String?, size: Int, bare: Bool = false, close: String = "", turn: Double? = nil) -> @Sendable () -> CGImage? {
        let s = call("solid", [face ?? NSNull(), bare, close, turn ?? NSNull()]), art = s.objectForKeyedSubscript("art").toArray() as? [String] ?? [], numbers = (s.objectForKeyedSubscript("numbers").toArray() as? [NSNumber] ?? []).map(\.floatValue)
        let back = bare ? nil : s.objectForKeyedSubscript("back").toString(), code = sculpture
        return { Sculptor.shared.image(code: code, art: art, back: back, numbers: numbers, size: size) }
    }
    func backdrop(_ face: String?, size: Int, close: String) -> CGImage? { SVGPainter.image(call("solid", [face ?? NSNull(), false, close]).objectForKeyedSubscript("back").toString(), size: size) }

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
