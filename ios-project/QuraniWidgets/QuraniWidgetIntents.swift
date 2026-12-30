import Foundation
import AppIntents
import WidgetKit

@available(iOS 17.0, *)
struct IncrementTasbihIntent: AppIntent {
    static var title: LocalizedStringResource = "تسبيح +1"
    static var description = IntentDescription("يزيد عداد المسبحة مباشرة من الشاشة الرئيسية.")

    func perform() async throws -> some IntentResult {
        SharedWidgetStore.incrementTasbih()
        return .result()
    }
}

@available(iOS 17.0, *)
struct ResetTasbihIntent: AppIntent {
    static var title: LocalizedStringResource = "تصفير المسبحة"
    static var description = IntentDescription("يعيد عداد المسبحة إلى الصفر.")

    func perform() async throws -> some IntentResult {
        SharedWidgetStore.resetTasbih()
        return .result()
    }
}

@available(iOS 17.0, *)
struct MarkVerseReadIntent: AppIntent {
    static var title: LocalizedStringResource = "+1 آية"
    static var description = IntentDescription("يسجل قراءة آية جديدة مباشرة في عداد الختمة.")

    func perform() async throws -> some IntentResult {
        SharedWidgetStore.incrementVerseRead()
        return .result()
    }
}
