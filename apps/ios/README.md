# Pulse iOS

Generate the Xcode project using XcodeGen:

```sh
brew install xcodegen
cd apps/ios
xcodegen generate
open Pulse.xcodeproj
```

Select a development team in Signing & Capabilities, then build for a physical iPhone. The app pairs to the dedicated Pulse backend and stores the device credential in Keychain.

## Platform limits

iOS does not expose a general-purpose API to enumerate and control every installed third-party app or inspect arbitrary app screens. Pulse reports no arbitrary app-control capabilities on iOS. Extend through App Intents, Shortcuts, URL schemes and official app APIs only where supported by each app and by Apple's platform policies.

No signed binary or physical-device test is included in this repository yet.
