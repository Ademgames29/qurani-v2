import Foundation
import UserNotifications

final class NotificationManager: NSObject, UNUserNotificationCenterDelegate {
    static let shared = NotificationManager()

    private override init() {
        super.init()
    }

    func configure() {
        let center = UNUserNotificationCenter.current()
        center.delegate = self
    }

    func requestAuthorization(completion: ((Bool) -> Void)? = nil) {
        let center = UNUserNotificationCenter.current()
        center.requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
            if granted {
                self.scheduleDailyReminder(hour: 8, minute: 0)
            }
            DispatchQueue.main.async {
                completion?(granted)
            }
        }
    }

    func sendTestNotification() {
        let center = UNUserNotificationCenter.current()
        center.requestAuthorization(options: [.alert, .sound, .badge]) { granted, _ in
            guard granted else { return }
            let content = UNMutableNotificationContent()
            content.title = "قرآني — إشعار تجريبي ناجح"
            content.body = "نظام إشعارات الآيفون يعمل الآن لتذكيرك بوردك القرآني."
            content.sound = .default
            let trigger = UNTimeIntervalNotificationTrigger(timeInterval: 1.5, repeats: false)
            let req = UNNotificationRequest(identifier: "qurani_test_notif", content: content, trigger: trigger)
            center.add(req, withCompletionHandler: nil)
        }
    }

    func schedulePreLockReminder(minutes: Int) {
        let secs = max(60, (minutes - 1) * 60)
        let content = UNMutableNotificationContent()
        content.title = "قرآني — تنبيه قبل القفل بدقيقة"
        content.body = "استعد لقراءة وردك القرآني اليومي الآن."
        content.sound = .default
        let trigger = UNTimeIntervalNotificationTrigger(timeInterval: TimeInterval(secs), repeats: false)
        let req = UNNotificationRequest(identifier: "qurani_prelock_notif", content: content, trigger: trigger)
        UNUserNotificationCenter.current().add(req, withCompletionHandler: nil)
    }

    func scheduleDailyReminder(hour: Int, minute: Int) {
        var comps = DateComponents()
        comps.hour = hour
        comps.minute = minute
        let content = UNMutableNotificationContent()
        content.title = "قرآني — وردك اليومي"
        content.body = "افتح تطبيق قرآني وأكمل قراءة آيات اليوم وارتقِ بنسبة ختمتك."
        content.sound = .default
        let trigger = UNCalendarNotificationTrigger(dateMatching: comps, repeats: true)
        let req = UNNotificationRequest(identifier: "qurani_daily_reminder", content: content, trigger: trigger)
        UNUserNotificationCenter.current().add(req, withCompletionHandler: nil)
    }

    // Show banners & sounds even when app is in foreground
    func userNotificationCenter(
        _ center: UNUserNotificationCenter,
        willPresent notification: UNNotification,
        withCompletionHandler completionHandler: @escaping (UNNotificationPresentationOptions) -> Void
    ) {
        if #available(iOS 14.0, *) {
            completionHandler([.banner, .sound, .badge])
        } else {
            completionHandler([.alert, .sound, .badge])
        }
    }
}
