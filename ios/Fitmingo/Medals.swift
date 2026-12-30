import SwiftUI

/// The medal beside a set. It drops in when it is won.
struct MedalMark: View {
    @Environment(\.accessibilityReduceMotion) private var still
    @State private var landed = false
    var body: some View {
        Image("Medal").resizable().scaledToFit().frame(width: 28, height: 28).scaleEffect(landed || still ? 1 : 2.4).rotationEffect(.degrees(landed || still ? 0 : -25)).offset(y: landed || still ? 0 : -46)
            .onAppear { withAnimation(.spring(duration: 0.5, bounce: 0.45)) { landed = true } }
    }
}

struct MedalLine: View {
    var medal: Medal, named = false
    @Environment(Model.self) private var model
    var body: some View {
        HStack(spacing: 12) {
            Image("Medal").resizable().scaledToFit().frame(width: 28, height: 28)
            VStack(alignment: .leading, spacing: 2) { if named { Text(model.about(medal.title).name).font(.subheadline.weight(.semibold)) }; Text(medal.name).font(named ? .footnote : .body).foregroundStyle(named ? Color.dim : Color.paper) }
            Spacer(minLength: 8)
            Text(medal.text).fontWeight(.semibold).monospacedDigit()
            if !named { Text("↑ " + medal.up).foregroundStyle(Color.mint).monospacedDigit() }
        }.accessibilityElement(children: .combine)
    }
}

/// What a set broke, after touching its medal.
struct MedalSheet: View {
    @Environment(Model.self) private var model
    @Environment(\.dismiss) private var dismiss
    var list: [Medal]
    var body: some View {
        VStack(alignment: .leading, spacing: 18) {
            HStack { Text(T("md_new")).font(.loud(34)).accessibilityAddTraits(.isHeader); Spacer(); Button(T("close")) { dismiss() }.frame(minHeight: 44) }
            if let t = list.first?.title { Text(model.about(t).name).foregroundStyle(Color.dim) }
            ForEach(list, id: \.self) { MedalLine(medal: $0) }
            Text(T("recNote")).font(.footnote).foregroundStyle(Color.dim)
        }.padding(20).padding(.top, 8).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading).background(Color.night).foregroundStyle(Color.paper).presentationDetents([.medium]).presentationDragIndicator(.visible)
    }
}

/// As in Hevy: the exercise on top, and each record it broke in turn.
struct Boast: View {
    @Environment(Model.self) private var model
    var prize: Won
    @State private var i = 0
    var body: some View {
        let m = prize.list[min(i, prize.list.count - 1)]
        HStack(spacing: 12) {
            Figure(title: m.title, size: 44)
            VStack(alignment: .leading, spacing: 2) {
                Text(model.about(m.title).name).font(.subheadline.weight(.semibold)).lineLimit(1)
                HStack(spacing: 6) { Image("Medal").resizable().scaledToFit().frame(width: 18, height: 18); Text("\(m.name) - \(m.text)").font(.subheadline).foregroundStyle(Color(hex: 0xffc92e)).lineLimit(1).minimumScaleFactor(0.8) }.id(i).transition(.push(from: .bottom))
            }
        }.padding(8).padding(.trailing, 14).background(Color.raised, in: .capsule).overlay(Capsule().stroke(Color(hex: 0xffc92e), lineWidth: 1)).clipShape(.capsule).padding(.horizontal, 16)
        .accessibilityElement(children: .combine).allowsHitTesting(false)
        .task {
            AccessibilityNotification.Announcement("\(T("md_new")). \(prize.list.map { "\($0.name), \($0.text)" }.joined(separator: ". "))").post()
            for n in prize.list.indices { withAnimation(.snappy) { i = n }; try? await Task.sleep(for: .seconds(1.7)); if Task.isCancelled { return } }
            if model.prize == prize { model.prize = nil }
        }
    }
}

