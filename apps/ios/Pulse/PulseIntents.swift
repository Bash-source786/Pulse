import AppIntents

struct PulsePrepareTaskIntent: AppIntent {
    static var title: LocalizedStringResource = "Prepare a Pulse task"
    static var description = IntentDescription("Prepare a task in Pulse. This intent does not execute third-party app actions.")
    @Parameter(title: "Instruction") var instruction: String
    func perform() async throws -> some IntentResult & ReturnsValue<String> {
        let clean = instruction.trimmingCharacters(in: .whitespacesAndNewlines)
        guard !clean.isEmpty else { return .result(value: "No instruction was provided.") }
        return .result(value: "Task prepared for Pulse: \(clean)")
    }
}
