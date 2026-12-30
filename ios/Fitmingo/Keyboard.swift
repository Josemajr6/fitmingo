import SwiftUI
import UIKit

/// Number pads have no return key, so a tap anywhere outside a text field closes the keyboard. One recognizer per window covers screens and sheets.
@MainActor final class TapAway: NSObject, UIGestureRecognizerDelegate {
    static let shared = TapAway()
    private var windows = NSHashTable<UIWindow>.weakObjects()

    func attach() {
        for case let scene as UIWindowScene in UIApplication.shared.connectedScenes {
            for window in scene.windows where !windows.contains(window) {
                let tap = UITapGestureRecognizer(target: self, action: #selector(close))
                tap.cancelsTouchesInView = false; tap.delaysTouchesEnded = false; tap.delegate = self
                window.addGestureRecognizer(tap); windows.add(window)
            }
        }
    }
    @objc private func close(_ tap: UITapGestureRecognizer) { tap.view?.endEditing(true) }

    /// Buttons keep working, and touching a text field moves the cursor as usual.
    func gestureRecognizer(_ g: UIGestureRecognizer, shouldReceive touch: UITouch) -> Bool {
        var view = touch.view
        while let v = view { if v is UITextField || v is UITextView { return false }; view = v.superview }
        return true
    }
    func gestureRecognizer(_ g: UIGestureRecognizer, shouldRecognizeSimultaneouslyWith other: UIGestureRecognizer) -> Bool { true }
}
