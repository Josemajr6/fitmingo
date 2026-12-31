import CoreGraphics
import Foundation
import FoundationModels
import Vision

/// What a photo says about somebody's looks. bridge.js turns it into a character. Everything happens on the phone.
struct Likeness: Encodable {
    /// Words from Apple Intelligence, when the phone has it.
    var words: [String: String] = [:]
    /// Proportions, measured against the distance between the eyes.
    var shape: [String: Double] = [:]

    /// Apple Intelligence names what pixels cannot tell apart: a fringe, a bun, a smile. The skin tone is never asked; it is read as a color.
    @available(iOS 27, macOS 27, *) static func words(_ photo: CGImage) async -> [String: String] {
        let rules = "You help draw a friendly cartoon avatar from a selfie. Describe only what is visible on the person closest to the camera: hair, beard, glasses, hat, clothes and expression. Never guess who the person is."
        for turn in 0..<2 { // the first question after a while can fail while the phone loads its model
            if turn > 0 { try? await Task.sleep(for: .seconds(1)) }
            guard !Task.isCancelled else { return [:] }
            if let l = try? await LanguageModelSession(instructions: rules).respond(generating: Looks.self, prompt: { "Describe the looks of this person for the avatar."; Attachment(photo) }).content {
                return ["length": l.length, "texture": l.texture, "style": l.style, "color": l.color, "fringe": l.fringe ? "yes" : "no", "beard": l.beard, "glasses": l.glasses, "hat": l.hat, "mood": l.mood, "top": l.top, "eyes": l.eyes, "face": l.face, "brows": l.brows, "lips": l.lipstick ? "yes" : "no", "ear": l.earrings ? "yes" : "no", "freckles": l.freckles ? "yes" : "no"]
            }
        }
        return [:]
    }

    /// Both eyes and the chin of the largest face, in pixels from the top left, and its proportions.
    static func measure(_ photo: CGImage) -> (marks: [CGPoint], shape: [String: Double])? {
        let request = VNDetectFaceLandmarksRequest()
        #if targetEnvironment(simulator)
        request.setValue(true, forKey: "usesCPUOnly") // the simulator has no neural engine
        #endif
        try? VNImageRequestHandler(cgImage: photo).perform([request])
        let size = CGSize(width: photo.width, height: photo.height), dots = { (r: VNFaceLandmarkRegion2D?) in r?.pointsInImage(imageSize: size) ?? [] }
        guard let face = request.results?.max(by: { $0.boundingBox.width < $1.boundingBox.width }), let all = face.landmarks else { return nil }
        let jaw = dots(all.faceContour), left = dots(all.leftEye), right = dots(all.rightEye)
        guard jaw.count > 4, let l = middle(left), let r = middle(right) else { return nil }
        let eyes = [l, r].sorted { $0.x < $1.x }, mid = CGPoint(x: (l.x + r.x) / 2, y: (l.y + r.y) / 2), gap = hypot(r.x - l.x, r.y - l.y)
        guard gap > 8, let chin = jaw.max(by: { hypot($0.x - mid.x, $0.y - mid.y) < hypot($1.x - mid.x, $1.y - mid.y) }) else { return nil }
        /* Along the line of the eyes, so a tilted head measures the same. */
        let ux = (eyes[1].x - eyes[0].x) / gap, uy = (eyes[1].y - eyes[0].y) / gap
        let wide = { (p: [CGPoint]) -> Double? in let v = p.map { Double($0.x * ux + $0.y * uy) }; return v.count > 1 ? (v.max()! - v.min()!) / Double(gap) : nil }
        var shape: [String: Double] = ["chin": Double(hypot(chin.x - mid.x, chin.y - mid.y) / gap)]
        shape["face"] = wide(jaw); shape["mouth"] = wide(dots(all.outerLips)); shape["nose"] = wide(dots(all.nose))
        if let a = wide(left), let b = wide(right) { shape["eye"] = (a + b) / 2 }
        /* A head turned aside is measured wrong, so then only the marks count. */
        if abs(face.yaw?.doubleValue ?? 0) > 0.35 { shape = [:] }
        var marks = [eyes[0], eyes[1], chin]
        /* Nobody's chin is that far. The box around the face is still good, so the usual places inside it are used. */
        if !(1.2...2.6).contains(Double(hypot(chin.x - mid.x, chin.y - mid.y) / gap)) {
            let b = VNImageRectForNormalizedRect(face.boundingBox, photo.width, photo.height), at = { (x: CGFloat, y: CGFloat) in CGPoint(x: b.minX + b.width * x, y: b.minY + b.height * y) }
            marks = [at(0.27, 0.8), at(0.73, 0.8), at(0.5, 0)]; shape = [:]
        }
        return (marks.map { CGPoint(x: $0.x, y: size.height - $0.y) }, shape)
    }
    private static func middle(_ p: [CGPoint]) -> CGPoint? { p.isEmpty ? nil : CGPoint(x: p.map(\.x).reduce(0, +) / CGFloat(p.count), y: p.map(\.y).reduce(0, +) / CGFloat(p.count)) }
}

@available(iOS 27, macOS 27, *)
@Generable private struct Looks {
    @Guide(description: "Hair length", .anyOf(["bald", "shaved", "short", "chin", "shoulder", "long"])) var length: String
    @Guide(description: "Hair texture", .anyOf(["straight", "wavy", "curly", "coily"])) var texture: String
    @Guide(description: "Hairstyle; plain if none of the others fits", .anyOf(["plain", "side part", "middle part", "swept up", "slicked back", "spiky", "faded sides", "receding", "bald on top", "bun", "two buns", "ponytail", "pigtails", "two braids", "many braids", "dreadlocks", "afro", "mohawk", "flat top"])) var style: String
    @Guide(description: "true if hair covers the forehead") var fringe: Bool
    @Guide(description: "Hair color", .anyOf(["black", "dark brown", "brown", "light brown", "dark blond", "blond", "gray", "white", "red", "pink", "blue", "green", "purple"])) var color: String
    @Guide(description: "Facial hair", .anyOf(["none", "stubble", "mustache", "goatee", "short beard", "full beard", "long beard", "mustache and stubble"])) var beard: String
    @Guide(description: "Eyewear on the face", .anyOf(["none", "round glasses", "square glasses", "thin glasses", "sunglasses", "round sunglasses"])) var glasses: String
    @Guide(description: "Headwear", .anyOf(["none", "cap", "backwards cap", "beanie", "headband", "bandana", "cowboy hat", "straw hat", "bucket hat", "headphones"])) var hat: String
    @Guide(description: "Expression", .anyOf(["soft smile", "big smile", "serious", "angry", "surprised", "sad", "wink", "tongue out", "kiss", "smirk"])) var mood: String
    @Guide(description: "Clothes", .anyOf(["t-shirt", "tank top", "hoodie", "polo", "plaid shirt", "striped shirt", "flowered shirt", "suit", "jacket", "sweater", "sports jersey"])) var top: String
    @Guide(description: "Eye color", .anyOf(["black", "brown", "hazel", "green", "blue", "gray"])) var eyes: String
    @Guide(description: "Face shape", .anyOf(["oval", "round", "square", "long", "heart"])) var face: String
    @Guide(description: "Eyebrows", .anyOf(["thin", "normal", "thick"])) var brows: String
    @Guide(description: "true only if lipstick is clearly visible") var lipstick: Bool
    @Guide(description: "true only if an earring is clearly visible") var earrings: Bool
    @Guide(description: "true only if freckles are clearly visible") var freckles: Bool
}
