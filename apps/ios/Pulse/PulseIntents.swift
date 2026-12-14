import AppIntents

struct PulsePrepareTaskIntent: AppIntent {
    static var title: LocalizedStringResource = "Prepare a Pulse task"
    static var description = IntentDescription("Open Pulse with an instruction to prepare. This does not execute actions in other apps.")
    static var openAppWhenRun = true
    @Parameter(title: "Instruction") var instruction: String
    func perform() async throws -> some IntentResult & ReturnsValue<String> {
        let clean=instruction.trimmingCharacters(in:.whitespacesAndNewlines)
        guard !clean.isEmpty else { return .result(value:"No instruction was provided.") }
        return .result(value:"Open Pulse to review this task: \(clean)")
    }
}
