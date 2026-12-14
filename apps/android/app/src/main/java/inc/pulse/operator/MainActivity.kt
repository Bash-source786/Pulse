package inc.pulse.operator

import android.content.Intent
import android.os.Bundle
import android.provider.Settings
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import inc.pulse.operator.operator.AppCapability
import inc.pulse.operator.operator.CapabilityDiscovery

class MainActivity : ComponentActivity() {
    private val discovery by lazy { CapabilityDiscovery(this) }
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        setContent {
            var instruction by remember { mutableStateOf("") }
            var apps by remember { mutableStateOf(emptyList<AppCapability>()) }
            var accessibilityEnabled by remember { mutableStateOf(discovery.accessibilityServiceEnabled()) }
            MaterialTheme(colorScheme = darkColorScheme(primary = Color(0xFFC5F36B), background = Color(0xFF0B0D10), surface = Color(0xFF151A20))) {
                Surface(Modifier.fillMaxSize(), color = Color(0xFF0B0D10)) {
                    Column(Modifier.fillMaxSize().padding(22.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
                        Text("PULSE", color = Color(0xFFC5F36B), style = MaterialTheme.typography.labelLarge)
                        Text("Your phone, with an operator.", color = Color.White, style = MaterialTheme.typography.headlineMedium)
                        Text("Delegate a task. Pulse reports device actions only after a native capability verifies them.", color = Color.LightGray)
                        OutlinedTextField(instruction, { instruction = it }, Modifier.fillMaxWidth(), label = { Text("What should I take care of?") }, minLines = 2)
                        Text("Task execution will appear here when the secure device-to-agent channel is connected.", color = Color.Gray, style = MaterialTheme.typography.bodySmall)
                        Text("Screen inspection permission: ${if (accessibilityEnabled) "Enabled" else "Not enabled"}", color = Color.LightGray)
                        OutlinedButton(onClick = { startActivity(Intent(Settings.ACTION_ACCESSIBILITY_SETTINGS)) }) { Text("Open Android permission settings") }
                        TextButton(onClick = { accessibilityEnabled = discovery.accessibilityServiceEnabled() }) { Text("Refresh permission status") }
                        Button(onClick = { apps = discovery.discoverLaunchableApps() }) { Text("Discover available apps") }
                        Text("Launchable apps: ${apps.size}", color = Color.White)
                        LazyColumn(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                            items(apps, key = { it.packageName }) { app -> Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) { Column(Modifier.weight(1f)) { Text(app.label, color = Color.White); Text(app.packageName, color = Color.Gray, style = MaterialTheme.typography.bodySmall) }; TextButton(onClick = { discovery.launch(app.packageName) }) { Text("Open") } } }
                        }
                    }
                }
            }
        }
    }
}
