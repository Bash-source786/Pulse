import SwiftUI

@main struct PulseApp: App {
    var body: some Scene { WindowGroup { OperatorHomeView().preferredColorScheme(.dark) } }
}
struct OperatorHomeView: View {
    @StateObject private var liveActivity = PulseLiveActivityManager.shared
    @State private var server = ""
    @State private var password = ""
    @State private var status = PulseDeviceClient.shared.readToken() == nil ? "Not paired" : "Device paired"
    @State private var busy = false
    var body: some View {
        VStack(alignment:.leading,spacing:20) {
            Text("PULSE").font(.caption.weight(.bold)).tracking(3).foregroundStyle(Color(red:0.77,green:0.95,blue:0.42))
            Text("Your phone,\nwith an operator.").font(.system(size:38,weight:.bold,design:.rounded))
            Text("Pair this iPhone with your private Pulse server. iOS permits App Intents, Shortcuts and explicit system integrations; it does not permit unrestricted control of other apps.").foregroundStyle(.secondary)
            TextField("Pulse HTTPS server URL",text:$server).textInputAutocapitalization(.never).keyboardType(.URL).textFieldStyle(.roundedBorder)
            SecureField("Workspace password",text:$password).textFieldStyle(.roundedBorder)
            Button { Task { await pair() } } label: { if busy { ProgressView() } else { Text("Sign in and pair iPhone") } }
                .buttonStyle(.borderedProminent).tint(Color(red:0.77,green:0.95,blue:0.42)).foregroundStyle(.black).disabled(busy || password.isEmpty || !server.hasPrefix("https://"))
            Text(status).font(.footnote).foregroundStyle(.secondary)
            Button {
                Task { await liveActivity.start(taskName: "Pulse operator") }
            } label: {
                Label("Show Pulse on Lock Screen", systemImage: "rectangle.stack.badge.play")
            }.buttonStyle(.bordered).disabled(liveActivity.isActive)
            if liveActivity.isActive {
                Button("End Live Activity") { Task { await liveActivity.end() } }
                    .buttonStyle(.bordered).tint(.secondary)
            }
            Spacer()
            Text("Pulse will only report capabilities provided by iOS.").font(.caption).foregroundStyle(.tertiary)
        }.padding(24).frame(maxWidth:.infinity,maxHeight:.infinity,alignment:.topLeading).background(Color(red:0.04,green:0.05,blue:0.07))
    }
    @MainActor private func pair() async {
        busy=true;defer{busy=false}
        do { try await PulseDeviceClient.shared.pair(server:server.trimmingCharacters(in:.whitespacesAndNewlines),password:password);password="";status="Paired securely. iOS app automation remains permission- and API-limited." }
        catch { status=error.localizedDescription }
    }
}
