import ActivityKit
import WidgetKit
import SwiftUI

struct PulseLiveActivityWidget: Widget {
    var body: some WidgetConfiguration {
        ActivityConfiguration(for: PulseLiveActivityAttributes.self) { context in
            VStack(alignment: .leading, spacing: 8) {
                HStack {
                    Text("PULSE").font(.caption.weight(.bold)).tracking(2)
                    Spacer()
                    Text(context.state.isPaused ? "PAUSED" : "ACTIVE").font(.caption2.weight(.semibold))
                }
                Text(context.attributes.taskName).font(.headline)
                Text(context.state.detail).font(.subheadline).foregroundStyle(.secondary).lineLimit(2)
            }
            .padding()
            .activityBackgroundTint(Color(red: 0.09, green: 0.10, blue: 0.09))
            .activitySystemActionForegroundColor(.white)
        } dynamicIsland: { context in
            DynamicIsland {
                DynamicIslandExpandedRegion(.leading) {
                    Text("PULSE").font(.caption.weight(.bold))
                }
                DynamicIslandExpandedRegion(.trailing) {
                    Text(context.state.isPaused ? "Paused" : "Active").font(.caption)
                }
                DynamicIslandExpandedRegion(.bottom) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text(context.attributes.taskName).font(.headline)
                        Text(context.state.detail).font(.caption).foregroundStyle(.secondary).lineLimit(2)
                    }
                }
            } compactLeading: {
                Text("P").font(.caption.weight(.bold))
            } compactTrailing: {
                Image(systemName: context.state.isPaused ? "pause.fill" : "bolt.fill")
            } minimal: {
                Image(systemName: "bolt.fill")
            }
            .keylineTint(Color(red: 0.82, green: 0.76, blue: 0.65))
        }
    }
}

@main
struct PulseLiveActivityBundle: WidgetBundle {
    var body: some Widget { PulseLiveActivityWidget() }
}
