import SwiftUI
import AVFoundation

@main
struct QuraniApp: App {
    @State private var pendingURL: URL?

    init() {
        configureAudioSession()
        NotificationManager.shared.configure()
        NotificationManager.shared.requestAuthorization()
    }

    var body: some Scene {
        WindowGroup {
            ContentView(deepLinkURL: $pendingURL)
                .ignoresSafeArea()
                .preferredColorScheme(.dark)
                .onOpenURL { url in
                    pendingURL = url
                }
        }
    }

    private func configureAudioSession() {
        do {
            let session = AVAudioSession.sharedInstance()
            try session.setCategory(.playback, mode: .default, options: [.allowAirPlay, .allowBluetooth])
            try session.setActive(true)
        } catch {
            print("Qurani AVAudioSession error: \(error.localizedDescription)")
        }
    }
}
