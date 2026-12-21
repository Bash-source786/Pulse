package inc.pulse.operator

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.unit.dp
import inc.pulse.operator.operator.AppCapability
import inc.pulse.operator.operator.CapabilityDiscovery
import inc.pulse.operator.operator.PulseTaskService
import inc.pulse.operator.operator.SecureTokenStore
import org.json.JSONObject
import org.json.JSONArray
import java.net.HttpURLConnection
import java.net.URL
import kotlin.concurrent.thread

class MainActivity : ComponentActivity() {
    private val discovery by lazy { CapabilityDiscovery(this) }
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        val prefs = getSharedPreferences("pulse_config", MODE_PRIVATE)
        setContent {
            var api by remember { mutableStateOf(prefs.getString("api", "") ?: "") }
            var password by remember { mutableStateOf("") }
            var status by remember { mutableStateOf(if (SecureTokenStore(this).read() != null) "Device paired" else "Not paired") }
            var busy by remember { mutableStateOf(false) }
            var apps by remember { mutableStateOf(emptyList<AppCapability>()) }
            val notificationPermission = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) { granted ->
                if (granted) {
                    startForegroundService(Intent(this@MainActivity, PulseTaskService::class.java))
                    status = "Pulse is listening for tasks you have already approved."
                } else {
                    status = "Notifications are disabled. Enable Pulse notifications in Settings to use lock-screen controls."
                }
            }
            MaterialTheme(colorScheme = darkColorScheme(primary = Color(0xFFC5F36B), background = Color(0xFF0B0D10), surface = Color(0xFF151A20))) {
                Surface(Modifier.fillMaxSize(), color = Color(0xFF0B0D10)) {
                    Column(Modifier.fillMaxSize().padding(22.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text("PULSE", color = Color(0xFFC5F36B), style = MaterialTheme.typography.labelLarge)
                        Text("Your phone, with an operator.", color = Color.White, style = MaterialTheme.typography.headlineMedium)
                        Text("Connect to your own Pulse server. Pairing creates a device-only credential.", color = Color.LightGray)
                        OutlinedTextField(api, { api = it.trimEnd('/'); prefs.edit().putString("api", api).apply() }, Modifier.fillMaxWidth(), label = { Text("Pulse server URL (HTTPS)") }, singleLine = true)
                        OutlinedTextField(password, { password = it }, Modifier.fillMaxWidth(), label = { Text("Workspace password") }, visualTransformation = PasswordVisualTransformation(), singleLine = true)
                        Button(enabled = !busy && password.isNotBlank() && api.startsWith("https://"), onClick = {
                            busy = true; status = "Signing in and pairing…"
                            thread {
                                try {
                                    val login = post("$api/api/auth/login", null, JSONObject().put("password", password).put("client", "native"))
                                    val token = login.getString("token")
                                    val paired = post("$api/api/devices/pair", token, JSONObject().put("name", android.os.Build.MODEL).put("platform", "android"))
                                    SecureTokenStore(this@MainActivity).save(paired.getString("deviceToken"))
                                    val deviceId = paired.getString("deviceId")
                                    val enabledServices = Settings.Secure.getString(contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: ""
                                    val accessibilityEnabled = enabledServices.contains("inc.pulse.operator")
                                    val capabilities = JSONArray()
                                    discovery.discoverLaunchableApps().forEach { app ->
                                        capabilities.put(JSONObject().put("id", "app-open-${app.packageName}").put("platform", "android")
                                            .put("appId", app.packageName).put("label", "Open ${app.label}")
                                            .put("operations", JSONArray().put("app.open")).put("status", "available")
                                            .put("verifiedAt", java.time.Instant.now().toString()))
                                    }
                                    capabilities.put(JSONObject().put("id", "android-screen-access").put("platform", "android")
                                        .put("label", "Screen understanding and navigation")
                                        .put("operations", JSONArray().put("screen.inspect").put("ui.back").put("ui.scroll").put("ui.click_text").put("ui.set_text"))
                                        .put("status", if (accessibilityEnabled) "available" else "permission_required")
                                        .put("permission", "Android Accessibility Service").put("verifiedAt", java.time.Instant.now().toString()))
                                    post("$api/api/devices/capabilities", paired.getString("deviceToken"),
                                        JSONObject().put("deviceId", deviceId).put("platform", "android").put("appVersion", "0.1.0")
                                            .put("reportedAt", java.time.Instant.now().toString()).put("capabilities", capabilities))
                                    runOnUiThread { password = ""; status = "Paired securely. Enable accessibility to inspect and interact with screens."; busy = false }
                                } catch (e: Exception) { runOnUiThread { status = e.message ?: "Pairing failed."; busy = false } }
                            }
                        }) { Text(if (busy) "Connecting…" else "Sign in and pair device") }
                        OutlinedButton(onClick = { startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)) }) { Text("Enable screen interaction permission") }
                        Button(onClick = {
                            if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission(Manifest.permission.POST_NOTIFICATIONS) != PackageManager.PERMISSION_GRANTED) {
                                notificationPermission.launch(Manifest.permission.POST_NOTIFICATIONS)
                            } else {
                                startForegroundService(Intent(this@MainActivity, PulseTaskService::class.java))
                                status = "Pulse is listening for tasks you have already approved."
                            }
                        }) { Text("Start task operator") }
                        OutlinedButton(onClick = { stopService(Intent(this@MainActivity, PulseTaskService::class.java)); status = "Task operator stopped." }) { Text("Stop task operator") }
                        Text(status, color = Color.LightGray)
                        Divider()
                        Button(onClick = { apps = discovery.discoverLaunchableApps() }) { Text("Discover installed apps") }
                        Text("Launchable apps: ${apps.size}", color = Color.White)
                        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            items(apps, key = { it.packageName }) { app -> Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                                Column(Modifier.weight(1f)) { Text(app.label, color = Color.White); Text(app.packageName, color = Color.Gray, style = MaterialTheme.typography.bodySmall) }
                                TextButton(onClick = { discovery.launch(app.packageName) }) { Text("Open") }
                            } }
                        }
                    }
                }
            }
        }
    }
    private fun post(url: String, bearer: String?, body: JSONObject): JSONObject {
        val c = URL(url).openConnection() as HttpURLConnection
        c.requestMethod = "POST"; c.connectTimeout = 8000; c.readTimeout = 12000; c.doOutput = true
        c.setRequestProperty("Content-Type", "application/json")
        if (bearer != null) c.setRequestProperty("Authorization", "Bearer $bearer")
        c.outputStream.use { it.write(body.toString().toByteArray()) }
        val stream = if (c.responseCode in 200..299) c.inputStream else c.errorStream
        val text = stream.bufferedReader().use { it.readText() }; c.disconnect()
        val result = JSONObject(text)
        if (result.has("error")) throw IllegalStateException(result.getString("error"))
        return result
    }
}
