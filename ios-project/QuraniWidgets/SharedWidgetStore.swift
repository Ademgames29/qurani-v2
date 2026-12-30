import Foundation
import WidgetKit

struct QuraniWidgetSnapshot: Codable {
    var readVersesCount: Int
    var remainingVerses: Int
    var completionPercentage: Double
    var targetKhatmaDays: Int
    var surahName: String
    var ayahNumber: Int
    var verseText: String
    var tafsirSnippet: String
    var reciterName: String
    var lockRemainingFormatted: String
    var lockIntervalMinutes: Int
    var tasbihText: String
    var tasbihCount: Int
    var tasbihTarget: Int

    static let totalQuranVerses = 6236

    static let placeholder = QuraniWidgetSnapshot(
        readVersesCount: 0,
        remainingVerses: 6236,
        completionPercentage: 0.0,
        targetKhatmaDays: 7,
        surahName: "سورة الفاتحة",
        ayahNumber: 1,
        verseText: "بِسْمِ اللَّهِ الرَّحْمَٰنِ الرَّحِيمِ",
        tafsirSnippet: "أبدأ قراءتي مستعيناً بالله الرحمن الرحيم.",
        reciterName: "العفاسي",
        lockRemainingFormatted: "15:00",
        lockIntervalMinutes: 15,
        tasbihText: "سبحان الله وبحمده",
        tasbihCount: 0,
        tasbihTarget: 33
    )
}

enum SharedWidgetStore {
    static let suiteName = "group.com.qurani.smartlock.app"
    static let key = "qurani_widget_snapshot"

    static func load() -> QuraniWidgetSnapshot {
        guard let defaults = UserDefaults(suiteName: suiteName),
              let data = defaults.data(forKey: key),
              let decoded = try? JSONDecoder().decode(QuraniWidgetSnapshot.self, from: data) else {
            return .placeholder
        }
        return decoded
    }

    static func save(_ snapshot: QuraniWidgetSnapshot) {
        guard let defaults = UserDefaults(suiteName: suiteName),
              let data = try? JSONEncoder().encode(snapshot) else { return }
        defaults.set(data, forKey: key)
        defaults.synchronize()
        WidgetCenter.shared.reloadAllTimelines()
    }

    static func incrementTasbih() {
        var snap = load()
        snap.tasbihCount += 1
        save(snap)
    }

    static func resetTasbih() {
        var snap = load()
        snap.tasbihCount = 0
        save(snap)
    }

    static func incrementVerseRead() {
        var snap = load()
        snap.readVersesCount += 1
        snap.remainingVerses = max(0, QuraniWidgetSnapshot.totalQuranVerses - snap.readVersesCount)
        snap.completionPercentage = Double(snap.readVersesCount) * 100.0 / Double(QuraniWidgetSnapshot.totalQuranVerses)
        save(snap)
    }
}

struct QuraniEntry: TimelineEntry {
    let date: Date
    let snapshot: QuraniWidgetSnapshot
}

struct QuraniTimelineProvider: TimelineProvider {
    func placeholder(in context: Context) -> QuraniEntry {
        QuraniEntry(date: Date(), snapshot: .placeholder)
    }

    func getSnapshot(in context: Context, completion: @escaping (QuraniEntry) -> Void) {
        completion(QuraniEntry(date: Date(), snapshot: SharedWidgetStore.load()))
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<QuraniEntry>) -> Void) {
        let entry = QuraniEntry(date: Date(), snapshot: SharedWidgetStore.load())
        let next = Calendar.current.date(byAdding: .minute, value: 30, to: Date()) ?? Date().addingTimeInterval(1800)
        completion(Timeline(entries: [entry], policy: .after(next)))
    }
}
