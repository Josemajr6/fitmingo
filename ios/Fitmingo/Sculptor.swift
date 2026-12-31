import CoreGraphics
import Foundation
import JavaScriptCore
import Metal

/// Runs head.js on the graphics chip: the same modelled characters as on the web. When there is no chip to use,
/// as in the background, the caller falls back to the flat drawing.
final class Sculptor {
    static let shared = Sculptor()
    private static let side = 256
    private let lock = NSLock()
    private var device: MTLDevice?, queue: MTLCommandQueue?, pipeline: MTLRenderPipelineState?, tried = false
    private var layers: [String: ([UInt8], [Float16])] = [:]

    private static let before = """
    #include <metal_stdlib>
    using namespace metal;
    #define vec2 float2
    #define vec3 float3
    #define vec4 float4
    #define TEX(t, u) t.sample(smoothly, u, level(0))
    #define ATAN atan2
    #define mod(a, b) ((a) - (b) * floor((a) / (b)))
    #define sat3(x) saturate(x)
    constexpr sampler smoothly(filter::linear, address::clamp_to_edge);
    struct Scene { constant float4* U; texture2d<float> art, depth;
    """
    private static let after = """
    };
    struct Corner { float4 at [[position]]; float2 uv; };
    vertex Corner corner(uint i [[vertex_id]]) { float2 p = float2((i << 1) & 2, i & 2); return { float4(p * 2 - 1, 0, 1), float2(p.x, 1 - p.y) }; }
    fragment float4 scene(Corner c [[stage_in]], constant float4* U [[buffer(0)]], texture2d<float> art [[texture(0)]], texture2d<float> depth [[texture(1)]]) { Scene s{U, art, depth}; return s.look(c.uv * 100 - 50); }
    """

    /// Building the program takes a moment the first time, so it starts with the app.
    func warmUp(_ code: String) { lock.lock(); defer { lock.unlock() }; start(code) }

    private func start(_ code: String) {
        guard !tried else { return }
        tried = true
        guard let device = MTLCreateSystemDefaultDevice() else { return }
        do {
            let library = try device.makeLibrary(source: Self.before + code + Self.after, options: nil), plan = MTLRenderPipelineDescriptor()
            plan.vertexFunction = library.makeFunction(name: "corner"); plan.fragmentFunction = library.makeFunction(name: "scene"); plan.colorAttachments[0].pixelFormat = .rgba8Unorm
            pipeline = try device.makeRenderPipelineState(descriptor: plan); queue = device.makeCommandQueue(); self.device = device
        } catch {
            #if DEBUG
            print("Sculptor:", error)
            #endif
        }
    }

    func image(code: String, art: [String], back: String?, numbers: [Float], size: Int) -> CGImage? {
        lock.lock(); defer { lock.unlock() }
        start(code)
        guard let device, let queue, let pipeline, art.count == 11, numbers.count == 80, let into = bitmap(size, size) else { return nil }
        let n = Self.side, big = min(size * 2, 1600)
        func texture(_ format: MTLPixelFormat, _ w: Int, _ h: Int, _ use: MTLTextureUsage = .shaderRead) -> MTLTexture? {
            let d = MTLTextureDescriptor.texture2DDescriptor(pixelFormat: format, width: w, height: h, mipmapped: false); d.usage = use; return device.makeTexture(descriptor: d)
        }
        guard let colors = texture(.rgba8Unorm, n * 8, n * 6), let depth = texture(.r16Float, n * 4, n * 3), let out = texture(.rgba8Unorm, big, big, [.renderTarget, .shaderRead]) else { return nil }
        if layers.count > 60 { layers = [:] }
        for (i, svg) in art.enumerated() {
            let l = layers[svg] ?? Self.layer(svg); layers[svg] = l
            let place = MTLRegionMake2D(i % 4 * n, i / 4 * n, n, n)
            colors.replace(region: MTLRegionMake2D(i % 4 * n * 2, i / 4 * n * 2, n * 2, n * 2), mipmapLevel: 0, withBytes: l.0, bytesPerRow: n * 8); depth.replace(region: place, mipmapLevel: 0, withBytes: l.1, bytesPerRow: n * 2)
        }
        let pass = MTLRenderPassDescriptor(); pass.colorAttachments[0].texture = out; pass.colorAttachments[0].loadAction = .clear; pass.colorAttachments[0].storeAction = .store
        guard let work = queue.makeCommandBuffer(), let e = work.makeRenderCommandEncoder(descriptor: pass) else { return nil }
        e.setRenderPipelineState(pipeline); e.setFragmentBytes(numbers, length: numbers.count * 4, index: 0); e.setFragmentTexture(colors, index: 0); e.setFragmentTexture(depth, index: 1)
        e.drawPrimitives(type: .triangle, vertexStart: 0, vertexCount: 3); e.endEncoding(); work.commit(); work.waitUntilCompleted()
        guard work.status == .completed else { return nil }
        guard let large = bitmap(big, big), let data = large.data else { return nil }
        out.getBytes(data, bytesPerRow: large.bytesPerRow, from: MTLRegionMake2D(0, 0, big, big), mipmapLevel: 0)
        guard let person = large.makeImage() else { return nil }
        let all = CGRect(x: 0, y: 0, width: size, height: size); into.interpolationQuality = .high
        if let back, let b = SVGPainter.image(back, size: size) { into.draw(b, in: all); into.addEllipse(in: all); into.clip() }
        into.draw(person, in: all); return into.makeImage()
    }

    /// The colours of a part, with twice the detail, and how far every point is from its outline in the drawing's units: above zero inside.
    private static func layer(_ svg: String) -> ([UInt8], [Float16]) {
        let n = side; var none = [Float16](repeating: -40, count: n * n)
        guard !svg.isEmpty, let px = pixels(svg, n), let fine = pixels(svg, n * 2) else { return ([UInt8](repeating: 0, count: n * n * 16), none) }
        var out = [Float](repeating: 0, count: n * n), ins = out, any = false
        for i in 0..<n * n {
            let a = max(0, min(1, (Float(px[i * 4 + 3]) / 255 - 0.62) / 0.36)), e = 0.5 - a
            if a > 0 { any = true }
            out[i] = a >= 1 ? 0 : a <= 0 ? 1e10 : e > 0 ? e * e : 0; ins[i] = a >= 1 ? 1e10 : a <= 0 ? 0 : e < 0 ? e * e : 0
        }
        guard any else { return (fine, none) }
        spread(&out); spread(&ins)
        var d = (0..<n * n).map { (min(ins[$0].squareRoot(), 200) - min(out[$0].squareRoot(), 200)) * 112 / Float(n) }
        for _ in 0..<2 {
            let t = d
            t.withUnsafeBufferPointer { t in d.withUnsafeMutableBufferPointer { d in
                for y in 1..<n - 1 { for x in 1..<n - 1 {
                    let i = y * n + x, cross = t[i - 1] + t[i + 1] + t[i - n] + t[i + n], corners = t[i - n - 1] + t[i - n + 1] + t[i + n - 1] + t[i + n + 1]
                    d[i] = t[i] / 4 + cross / 8 + corners / 16
                } }
            } }
        }
        for i in 0..<n * n { none[i] = Float16(d[i]) }
        return (fine, none)
    }

    private static func pixels(_ svg: String, _ n: Int) -> [UInt8]? {
        guard let g = bitmap(n, n), let picture = SVGPainter.image(svg, size: n), let data = g.data else { return nil }
        var px = [UInt8](repeating: 0, count: n * n * 4)
        g.draw(picture, in: CGRect(x: 0, y: 0, width: n, height: n))
        for y in 0..<n { px.withUnsafeMutableBytes { $0.baseAddress!.advanced(by: y * n * 4).copyMemory(from: data.advanced(by: y * g.bytesPerRow), byteCount: n * 4) } }
        return px
    }

    /// Squared distance to the nearest zero, first by columns and then by rows.
    private static func spread(_ field: inout [Float]) {
        let n = side
        field.withUnsafeMutableBufferPointer { f in
            withUnsafeTemporaryAllocation(of: Int.self, capacity: n) { v in withUnsafeTemporaryAllocation(of: Float.self, capacity: n + 1) { z in withUnsafeTemporaryAllocation(of: Float.self, capacity: n) { o in
                func line(_ from: Int, _ step: Int) {
                    for i in 0..<n { o[i] = f[from + i * step] }
                    var k = 0; v[0] = 0; z[0] = -1e20; z[1] = 1e20
                    for i in 1..<n {
                        var s: Float = 0
                        while k >= 0 { let r = v[k]; s = (o[i] - o[r] + Float(i * i - r * r)) / Float(2 * (i - r)); if s <= z[k] { k -= 1 } else { break } }
                        k += 1; v[k] = i; z[k] = s; z[k + 1] = 1e20
                    }
                    k = 0
                    for i in 0..<n { while z[k + 1] < Float(i) { k += 1 }; let r = v[k]; f[from + i * step] = o[r] + Float((i - r) * (i - r)) }
                }
                for x in 0..<n { line(x, n) }
                for y in 0..<n { line(y * n, 1) }
            } } }
        }
    }
}
