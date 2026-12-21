import ActivityKit
import Combine
import Foundation

@MainActor
final class PulseLiveActivityManager: ObservableObject {
    static let shared = PulseLiveActivityManager()
    @Published private(set) var isActive = false
    private var activity: Activity<PulseLiveActivityAttributes>?

    func start(taskName: String = "Approved background work") async {
        guard ActivityAuthorizationInfo().areActivitiesEnabled else { return }
        if let existing = Activity<PulseLiveActivityAttributes>.activities.first {
            activity = existing
            isActive = true
            return
        }
        let attributes = PulseLiveActivityAttributes(taskID: UUID().uuidString, taskName: taskName)
        let state = PulseLiveActivityAttributes.ContentState(detail: "Waiting for approved work", isPaused: false, updatedAt: Date())
        do {
            let created = try Activity.request(
                attributes: attributes,
                content: ActivityContent(state: state, staleDate: Date().addingTimeInterval(60 * 60)),
                pushType: .token
            )
            activity = created
            isActive = true
            let current = created
            Task {
                for await token in current.pushTokenUpdates {
                    await PulseDeviceClient.shared.registerLiveActivityToken(token, activityID: current.id)
                }
            }
        } catch {
            isActive = false
        }
    }

    func update(detail: String, paused: Bool = false) async {
        guard let activity else { return }
        let state = PulseLiveActivityAttributes.ContentState(detail: detail, isPaused: paused, updatedAt: Date())
        await activity.update(ActivityContent(state: state, staleDate: Date().addingTimeInterval(60 * 60)))
    }

    func end() async {
        guard let activity else { return }
        await PulseDeviceClient.shared.revokeLiveActivityToken(activityID: activity.id)
        await activity.end(nil, dismissalPolicy: .immediate)
        self.activity = nil
        isActive = false
    }
}
