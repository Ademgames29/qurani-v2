import SwiftUI
import WebKit
import WidgetKit

struct ContentView: View {
    @Binding var deepLinkURL: URL?

    var body: some View {
        ZStack {
            Color(red: 13/255, green: 20/255, blue: 18/255)
                .ignoresSafeArea()
            QuraniWebView(deepLinkURL: $deepLinkURL)
                .ignoresSafeArea()
        }
    }
}

struct QuraniWebView: UIViewRepresentable {
    @Binding var deepLinkURL: URL?

    func makeUIView(context: Context) -> WKWebView {
        let config = WKWebViewConfiguration()
        config.allowsInlineMediaPlayback = true
        config.mediaTypesRequiringUserActionForPlayback = []
        config.websiteDataStore = WKWebsiteDataStore.default()

        let prefs = WKWebpagePreferences()
        prefs.allowsContentJavaScript = true
        config.defaultWebpagePreferences = prefs

        let contentController = WKUserContentController()
        contentController.add(context.coordinator, name: "quraniWidgetSync")
        contentController.add(context.coordinator, name: "quraniPermissionAction")

        let bootstrapScript = WKUserScript(
            source: "window.__QURANI_FORCE_NATIVE_MOBILE__ = true;",
            injectionTime: .atDocumentStart,
            forMainFrameOnly: true
        )
        contentController.addUserScript(bootstrapScript)
        config.userContentController = contentController

        let webView = WKWebView(frame: .zero, configuration: config)
        webView.isOpaque = false
        webView.backgroundColor = UIColor(red: 13/255, green: 20/255, blue: 18/255, alpha: 1.0)
        webView.scrollView.backgroundColor = UIColor(red: 13/255, green: 20/255, blue: 18/255, alpha: 1.0)
        webView.scrollView.contentInsetAdjustmentBehavior = .never
        webView.scrollView.bounces = false
        webView.allowsBackForwardNavigationGestures = false
        webView.navigationDelegate = context.coordinator

        if let indexURL = Bundle.main.url(forResource: "index", withExtension: "html", subdirectory: "www") {
            let readAccessURL = indexURL.deletingLastPathComponent()
            webView.loadFileURL(indexURL, allowingReadAccessTo: readAccessURL)
        }
        return webView
    }

    func updateUIView(_ webView: WKWebView, context: Context) {
        guard let url = deepLinkURL else { return }
        DispatchQueue.main.async {
            if url.absoluteString.contains("lock=screen_wake") {
                webView.evaluateJavaScript("window.location.search = '?lock=screen_wake&platform=ios';")
            } else if url.absoluteString.contains("lock=app_interval") {
                webView.evaluateJavaScript("window.location.search = '?lock=app_interval&platform=ios';")
            }
            deepLinkURL = nil
        }
    }

    func makeCoordinator() -> Coordinator {
        Coordinator()
    }

    class Coordinator: NSObject, WKNavigationDelegate, WKScriptMessageHandler {
        private let appGroup = "group.com.qurani.smartlock.app"

        func userContentController(_ userContentController: WKUserContentController, didReceive message: WKScriptMessage) {
            if message.name == "quraniPermissionAction" {
                guard let dict = message.body as? [String: Any],
                      let action = dict["action"] as? String else { return }
                if action == "request_notifications" {
                    NotificationManager.shared.requestAuthorization()
                } else if action == "test_notification" {
                    NotificationManager.shared.sendTestNotification()
                }
                return
            }

            guard message.name == "quraniWidgetSync",
                  let dict = message.body as? [String: Any],
                  let defaults = UserDefaults(suiteName: appGroup) else { return }
            if let data = try? JSONSerialization.data(withJSONObject: dict) {
                defaults.set(data, forKey: "qurani_widget_snapshot")
                defaults.synchronize()
                if #available(iOS 14.0, *) {
                    WidgetCenter.shared.reloadAllTimelines()
                }
            }
        }

        func webView(
            _ webView: WKWebView,
            decidePolicyFor navigationAction: WKNavigationAction,
            decisionHandler: @escaping (WKNavigationActionPolicy) -> Void
        ) {
            if let url = navigationAction.request.url,
               navigationAction.navigationType == .linkActivated,
               url.scheme == "https" || url.scheme == "http",
               url.host?.contains("everyayah.com") == false,
               url.host?.contains("fonts.g") == false {
                UIApplication.shared.open(url)
                decisionHandler(.cancel)
                return
            }
            decisionHandler(.allow)
        }
    }
}
