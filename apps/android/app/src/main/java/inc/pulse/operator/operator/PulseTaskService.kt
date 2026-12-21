package inc.pulse.operator.operator

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Intent
import android.os.Build
import android.os.IBinder
import androidx.core.app.NotificationCompat
import inc.pulse.operator.MainActivity
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

class PulseTaskService : Service() {
    @Volatile private var running = false
    @Volatile private var paused = false
    private var worker: Thread? = null

    override fun onBind(intent: Intent?): IBinder? = null

    override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
        when (intent?.action) {
            ACTION_PAUSE -> { paused = true; updateNotification(); return START_STICKY }
            ACTION_RESUME -> { paused = false; updateNotification(); return START_STICKY }
            ACTION_STOP -> { stopOperator(); return START_NOT_STICKY }
        }
        if (!running) {
            running = true
            paused = false
            startForeground(NOTIFICATION_ID, notification())
            worker = thread(name = "pulse-task-queue") { pollLoop() }
        }
        return START_STICKY
    }

    override fun onDestroy() {
        running = false
        worker?.interrupt()
        super.onDestroy()
    }

    private fun stopOperator() {
        running = false
        paused = false
        worker?.interrupt()
        stopForeground(STOP_FOREGROUND_REMOVE)
        stopSelf()
    }

    private fun actionIntent(action: String, requestCode: Int): PendingIntent {
        val intent = Intent(this, PulseTaskService::class.java).setAction(action)
        return PendingIntent.getService(this, requestCode, intent, PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)
    }

    private fun notification(): Notification {
        val manager = getSystemService(NotificationManager::class.java)
        if (Build.VERSION.SDK_INT >= 26) {
            manager.createNotificationChannel(
                NotificationChannel(CHANNEL_ID, "Pulse task operator", NotificationManager.IMPORTANCE_LOW)
                    .apply { description = "Shows when Pulse is running approved background work." }
            )
        }
        val open = PendingIntent.getActivity(
            this, 10, Intent(this, MainActivity::class.java),
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )
        val builder = NotificationCompat.Builder(this, CHANNEL_ID)
            .setSmallIcon(android.R.drawable.ic_menu_manage)
            .setContentTitle(if (paused) "Pulse is paused" else "Pulse is active")
            .setContentText(if (paused) "Approved tasks are waiting." else "Checking for work you have already approved.")
            .setContentIntent(open)
            .setOngoing(true)
            .setOnlyAlertOnce(true)
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
            .setCategory(NotificationCompat.CATEGORY_SERVICE)
        if (paused) {
            builder.addAction(0, "Resume", actionIntent(ACTION_RESUME, 12))
        } else {
            builder.addAction(0, "Pause", actionIntent(ACTION_PAUSE, 11))
        }
        builder.addAction(0, "Stop", actionIntent(ACTION_STOP, 13))
        return builder.build()
    }

    private fun updateNotification() {
        getSystemService(NotificationManager::class.java).notify(NOTIFICATION_ID, notification())
    }

    private fun pollLoop() {
        while (running) {
            if (!paused) {
                try {
                    val token = SecureTokenStore(this).read()
                    val base = getSharedPreferences("pulse_config", MODE_PRIVATE).getString("api", null)
                    if (token != null && !base.isNullOrBlank()) {
                        val data = request("$base/api/devices/tasks", "GET", token, null)
                        val action = data?.optJSONObject("action")
                        if (action != null && running && !paused) execute(action, base, token)
                    }
                } catch (_: Exception) { }
            }
            try { Thread.sleep(6000) } catch (_: InterruptedException) { break }
        }
    }

    private fun execute(action: JSONObject, base: String, token: String) {
        if (paused || !running) return
        val id = action.optString("id")
        val service = PulseAccessibilityService.active
        val operation = action.optString("operation")
        val parameters = action.optJSONObject("parameters") ?: JSONObject()
        val result = if (service == null) {
            JSONObject().put("ok", false).put("error", "Enable Pulse screen interaction in Android Accessibility settings.")
        } else {
            service.execute(operation, action.optString("package_name").takeIf { it.isNotBlank() }, parameters)
        }
        val success = result.optBoolean("ok", false) && result.optBoolean("verified", false)
        request(
            "$base/api/devices/tasks", "POST", token,
            JSONObject().put("actionId", id).put("status", if (success) "completed" else "failed").put("result", result)
        )
    }

    private fun request(url: String, method: String, token: String, body: JSONObject?): JSONObject? {
        val connection = URL(url).openConnection() as HttpURLConnection
        connection.requestMethod = method
        connection.connectTimeout = 5000
        connection.readTimeout = 8000
        connection.setRequestProperty("Authorization", "Bearer $token")
        connection.setRequestProperty("Accept", "application/json")
        if (body != null) {
            connection.doOutput = true
            connection.setRequestProperty("Content-Type", "application/json")
            connection.outputStream.use { it.write(body.toString().toByteArray()) }
        }
        return try {
            val stream = if (connection.responseCode in 200..299) connection.inputStream else connection.errorStream
            JSONObject(stream?.bufferedReader()?.use { it.readText() } ?: "{}")
        } finally {
            connection.disconnect()
        }
    }

    companion object {
        const val ACTION_PAUSE = "inc.pulse.operator.PAUSE"
        const val ACTION_RESUME = "inc.pulse.operator.RESUME"
        const val ACTION_STOP = "inc.pulse.operator.STOP"
        private const val CHANNEL_ID = "pulse_operator"
        private const val NOTIFICATION_ID = 41
    }
}
