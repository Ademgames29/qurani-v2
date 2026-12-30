import WidgetKit
import SwiftUI

@main
struct QuraniWidgetsBundle: WidgetBundle {
    var body: some Widget {
        KhatmaProgressWidget()
        DailyVerseWidget()
        TasbihWidget()
    }
}
