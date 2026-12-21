# Pulse notifications and Live Activities

## Android

The native Android task operator is a user-started foreground service. Its ongoing notification has lock-screen actions to pause, resume or stop the operator. The notification is private and does not expose message or screen content. Android 13+ notification permission is requested before the operator is started.

The service only polls for actions already approved in Pulse. The notification does not approve a new message, post, payment or other consequential action. Those require exact content review and approval in Pulse first.

Android may stop or restrict long-running services, and newer Android versions impose foreground-service type and time limits. A foreground notification is not a guarantee of indefinite background execution. Production delivery should use a push/wakeup channel such as Firebase Cloud Messaging for short, user-authorised work and a durable server-side queue for longer workflows. The app must resume safely after process death and must not claim continuous availability.

## iOS

The XcodeGen project includes an ActivityKit Live Activity widget. The app can start a user-visible Live Activity, register its ActivityKit push token with the authenticated Pulse device endpoint, and the server can send status updates through APNs when configured.

Required server settings:
- `PULSE_APNS_KEY_ID`
- `PULSE_APNS_TEAM_ID`
- `PULSE_APNS_PRIVATE_KEY` (PEM contents; newline escapes are accepted)
- `PULSE_APNS_ENVIRONMENT` set to `sandbox` for development or omitted for production

The APNs topic is currently `inc.pulse.operator.push-type.liveactivity`, matching the configured app bundle identifier `inc.pulse.operator`. Live Activities must be enabled by the user and supported by their device. Push tokens rotate; the app streams token changes and registers each token again.

Live Activities display status; they do not grant unrestricted background execution. iOS schedules background work opportunistically, and the system may suspend the app. The app cannot continuously poll or control other apps from the lock screen. Remote status updates require a valid Apple Developer team, APNs key, correct signing, the correct environment and physical-device testing.

## Approval boundary

Lock-screen controls may pause, resume or stop a task that was already approved. They must not approve or send new external content unless the notification presents the exact content and destination and the user explicitly confirms that specific action. The current iOS Live Activity displays status only; it does not publish or send content.
