import SwiftUI

@main struct PulseApp: App {
    var body: some Scene { WindowGroup { OperatorHomeView().preferredColorScheme(.dark) } }
}
struct OperatorHomeView: View {
    @State private var instruction = ""
    @State private var status = "Ready when you are"
    var body: some View {
        VStack(alignment: .leading, spacing: 22) {
            Text("PULSE").font(.caption.weight(.bold)).tracking(3).foregroundStyle(Color(red: 0.77, green: 0.95, blue: 0.42))
            Text("Your phone,\nwith an operator.").font(.system(size: 38, weight: .bold, design: .rounded))
            Text("iOS actions use Apple's supported intents, extensions and permissions. Pulse does not claim unrestricted app control.").foregroundStyle(.secondary)
            TextField("What should I take care of?", text: $instruction, axis: .vertical).textFieldStyle(.roundedBorder).lineLimit(3...5)
            Button("Prepare task") { status = "Agent transport is not connected yet." }.buttonStyle(.borderedProminent).tint(Color(red: 0.77, green: 0.95, blue: 0.42)).foregroundStyle(.black).disabled(instruction.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty)
            Text(status).font(.footnote).foregroundStyle(.secondary)
            Spacer()
            Text("No action is reported complete unless an iOS capability confirms it.").font(.caption).foregroundStyle(.tertiary)
        }.padding(24).frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading).background(Color(red: 0.04, green: 0.05, blue: 0.07))
    }
}
