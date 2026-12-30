import SwiftUI
import WidgetKit

struct KhatmaProgressWidget: Widget {
    let kind: String = "KhatmaProgressWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: QuraniTimelineProvider()) { entry in
            KhatmaWidgetView(snapshot: entry.snapshot)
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
        .configurationDisplayName("قرآني · تقدم الختمة")
        .description("تابع نسبة ختمتك وعدد الآيات المقروءة مع زر +1 آية مباشر.")
        .supportedFamilies([.systemSmall, .systemMedium, .systemLarge, .accessoryCircular])
    }
}

struct KhatmaWidgetView: View {
    let snapshot: QuraniWidgetSnapshot
    @Environment(\.widgetFamily) var family

    private var gold: Color { Color(red: 229/255, green: 198/255, blue: 130/255) }
    private var progress: Double { min(1.0, max(0.0, snapshot.completionPercentage / 100.0)) }

    var body: some View {
        switch family {
        case .accessoryCircular:
            Gauge(value: progress) {
                Text("ختمة")
                    .font(.system(size: 8, weight: .bold))
            } currentValueLabel: {
                Text("\(Int(snapshot.completionPercentage))%")
                    .font(.system(size: 12, weight: .bold))
            }
            .gaugeStyle(.accessoryCircular)

        case .systemSmall:
            VStack(spacing: 8) {
                Text("تقدم الختمة")
                    .font(.system(size: 11, weight: .bold))
                    .foregroundColor(gold)
                ZStack {
                    Circle().stroke(Color.white.opacity(0.18), lineWidth: 7)
                    Circle()
                        .trim(from: 0, to: max(0.02, progress))
                        .stroke(gold, style: StrokeStyle(lineWidth: 7, lineCap: .round))
                        .rotationEffect(.degrees(-90))
                    Text(String(format: "%.1f%%", snapshot.completionPercentage))
                        .font(.system(size: 15, weight: .bold, design: .rounded))
                        .foregroundColor(.white)
                }
                .frame(width: 66, height: 66)
                Text("\(snapshot.readVersesCount) آية")
                    .font(.system(size: 10, weight: .semibold))
                    .foregroundColor(Color.white.opacity(0.8))
            }
            .padding(6)
            .widgetURL(URL(string: "qurani://open?tab=dashboard"))

        case .systemMedium:
            HStack(spacing: 12) {
                ZStack {
                    Circle().stroke(Color.white.opacity(0.18), lineWidth: 8)
                    Circle()
                        .trim(from: 0, to: max(0.02, progress))
                        .stroke(gold, style: StrokeStyle(lineWidth: 8, lineCap: .round))
                        .rotationEffect(.degrees(-90))
                    Text(String(format: "%.0f%%", snapshot.completionPercentage))
                        .font(.system(size: 18, weight: .bold, design: .rounded))
                        .foregroundColor(.white)
                }
                .frame(width: 78, height: 78)

                VStack(alignment: .leading, spacing: 6) {
                    Text("قرآني · الختمة")
                        .font(.system(size: 12, weight: .bold))
                        .foregroundColor(gold)
                    Text("قرأت \(snapshot.readVersesCount) من 6236 آية")
                        .font(.system(size: 12, weight: .semibold))
                        .foregroundColor(.white)
                    Text("القفل القادم: \(snapshot.lockRemainingFormatted)")
                        .font(.system(size: 10))
                        .foregroundColor(Color.white.opacity(0.75))
                    if #available(iOS 17.0, *) {
                        Button(intent: MarkVerseReadIntent()) {
                            Text("+1 آية الآن")
                                .font(.system(size: 11, weight: .bold))
                                .foregroundColor(Color(red: 11/255, green: 30/255, blue: 22/255))
                                .padding(.horizontal, 12)
                                .padding(.vertical, 5)
                                .background(gold)
                                .clipShape(Capsule())
                        }
                        .buttonStyle(.plain)
                    }
                }
                Spacer(minLength: 0)
            }
            .padding(10)

        default:
            VStack(alignment: .leading, spacing: 10) {
                HStack {
                    Text("قرآني · ورد اليوم")
                        .font(.system(size: 13, weight: .bold))
                        .foregroundColor(gold)
                    Spacer()
                    Text(String(format: "%.1f%%", snapshot.completionPercentage))
                        .font(.system(size: 18, weight: .bold, design: .rounded))
                        .foregroundColor(.white)
                }
                ProgressView(value: progress).tint(gold)
                Text(snapshot.verseText)
                    .font(.system(size: 18, weight: .medium, design: .serif))
                    .foregroundColor(.white)
                    .multilineTextAlignment(.center)
                    .frame(maxWidth: .infinity)
                    .padding(.vertical, 8)
                Text("\(snapshot.surahName) · آية \(snapshot.ayahNumber)")
                    .font(.system(size: 11, weight: .semibold))
                    .foregroundColor(gold)
                    .frame(maxWidth: .infinity, alignment: .center)
                if !snapshot.tafsirSnippet.isEmpty {
                    Text(snapshot.tafsirSnippet)
                        .font(.system(size: 11))
                        .foregroundColor(Color.white.opacity(0.8))
                        .lineLimit(3)
                }
                Spacer()
                HStack {
                    Text("القفل القادم: \(snapshot.lockRemainingFormatted)")
                        .font(.system(size: 10))
                        .foregroundColor(Color.white.opacity(0.7))
                    Spacer()
                    if #available(iOS 17.0, *) {
                        Button(intent: MarkVerseReadIntent()) {
                            Text("+1 آية")
                                .font(.system(size: 11, weight: .bold))
                                .foregroundColor(Color(red: 11/255, green: 30/255, blue: 22/255))
                                .padding(.horizontal, 12)
                                .padding(.vertical, 5)
                                .background(gold)
                                .clipShape(Capsule())
                        }
                        .buttonStyle(.plain)
                    }
                }
            }
            .padding(12)
        }
    }
}
