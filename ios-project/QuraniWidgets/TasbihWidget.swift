import SwiftUI
import WidgetKit

struct TasbihWidget: Widget {
    let kind: String = "TasbihWidget"

    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: QuraniTimelineProvider()) { entry in
            TasbihWidgetView(snapshot: entry.snapshot)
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
        .configurationDisplayName("قرآني · مسبحة تفاعلية")
        .description("سبّح مباشرة من شاشة الآيفون الرئيسية مع عداد حي وزر تصفير.")
        .supportedFamilies([.systemSmall])
    }
}

struct TasbihWidgetView: View {
    let snapshot: QuraniWidgetSnapshot
    private var gold: Color { Color(red: 229/255, green: 198/255, blue: 130/255) }

    var body: some View {
        VStack(spacing: 6) {
            Text(snapshot.tasbihText)
                .font(.system(size: 11, weight: .bold))
                .foregroundColor(gold)
                .multilineTextAlignment(.center)
                .lineLimit(2)

            Text("\(snapshot.tasbihCount) / \(snapshot.tasbihTarget)")
                .font(.system(size: 20, weight: .bold, design: .rounded))
                .foregroundColor(.white)

            if #available(iOS 17.0, *) {
                HStack(spacing: 6) {
                    Button(intent: IncrementTasbihIntent()) {
                        Text("+1")
                            .font(.system(size: 12, weight: .bold))
                            .foregroundColor(Color(red: 11/255, green: 30/255, blue: 22/255))
                            .frame(maxWidth: .infinity)
                            .padding(.vertical, 6)
                            .background(gold)
                            .clipShape(Capsule())
                    }
                    .buttonStyle(.plain)

                    Button(intent: ResetTasbihIntent()) {
                        Text("↺")
                            .font(.system(size: 12, weight: .bold))
                            .foregroundColor(.white)
                            .padding(.horizontal, 10)
                            .padding(.vertical, 6)
                            .background(Color.white.opacity(0.18))
                            .clipShape(Capsule())
                    }
                    .buttonStyle(.plain)
                }
            } else {
                Text("افتح التطبيق للتسبيح")
                    .font(.system(size: 9))
                    .foregroundColor(Color.white.opacity(0.7))
            }
        }
        .padding(8)
    }
}
