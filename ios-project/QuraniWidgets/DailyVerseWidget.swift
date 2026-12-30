import SwiftUI
import WidgetKit

struct DailyVerseWidget: Widget {
    let kind: String = "DailyVerseWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: QuraniTimelineProvider()) { entry in
            DailyVerseWidgetView(snapshot: entry.snapshot)
                .environment(\.layoutDirection, .rightToLeft)
                .containerBackground(for: .widget) {
                    LinearGradient(
                        colors: [Color(red: 22/255, green: 63/255, blue: 47/255),
                                 Color(red: 10/255, green: 30/255, blue: 22/255)],
                        startPoint: .topLeading,
                        endPoint: .bottomTrailing
                    )
                }
        }
        .configurationDisplayName("قرآني · آية اليوم وشاشة القفل")
        .description("يعرض آية اليوم على الشاشة الرئيسية أو شاشة القفل (Inline / Rectangular).")
        .supportedFamilies([.systemMedium, .systemLarge, .accessoryRectangular, .accessoryInline])
    }
}

struct DailyVerseWidgetView: View {
    let snapshot: QuraniWidgetSnapshot
    @Environment(\.widgetFamily) var family
    private var gold: Color { Color(red: 229/255, green: 198/255, blue: 130/255) }

    var body: some View {
        switch family {
        case .accessoryInline:
            Text("\(snapshot.surahName) · آية \(snapshot.ayahNumber)")

        case .accessoryRectangular:
            VStack(alignment: .leading, spacing: 2) {
                Text("\(snapshot.surahName) · آية \(snapshot.ayahNumber)")
                    .font(.system(size: 10, weight: .bold))
                Text(snapshot.verseText)
                    .font(.system(size: 11))
                    .lineLimit(2)
            }

        default:
            VStack(spacing: 8) {
                HStack {
                    Text("\(snapshot.surahName) · آية \(snapshot.ayahNumber)")
                        .font(.system(size: 11, weight: .bold))
                        .foregroundColor(gold)
                    Spacer()
                    Text(snapshot.reciterName)
                        .font(.system(size: 10))
                        .foregroundColor(Color.white.opacity(0.75))
                }
                Text(snapshot.verseText)
                    .font(.system(size: family == .systemLarge ? 20 : 16, weight: .medium, design: .serif))
                    .foregroundColor(.white)
                    .multilineTextAlignment(.center)
                    .lineLimit(family == .systemLarge ? 6 : 3)
                if !snapshot.tafsirSnippet.isEmpty {
                    Text(snapshot.tafsirSnippet)
                        .font(.system(size: 10))
                        .foregroundColor(Color.white.opacity(0.78))
                        .multilineTextAlignment(.center)
                        .lineLimit(family == .systemLarge ? 4 : 2)
                }
            }
            .padding(10)
            .widgetURL(URL(string: "qurani://open?lock=screen_wake"))
        }
    }
}
