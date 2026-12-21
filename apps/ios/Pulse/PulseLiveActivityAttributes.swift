import ActivityKit
import Foundation

struct PulseLiveActivityAttributes: ActivityAttributes {
    public struct ContentState: Codable, Hashable {
        var detail: String
        var isPaused: Bool
        var updatedAt: Date
    }
    var taskID: String
    var taskName: String
}
