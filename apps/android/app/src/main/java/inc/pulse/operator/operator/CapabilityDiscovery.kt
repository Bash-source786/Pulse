package inc.pulse.operator.operator

import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import android.provider.Settings

data class AppCapability(val packageName: String, val label: String, val canLaunch: Boolean, val screenInspection: String = "requires_accessibility_consent", val dataAccess: String = "not_assumed")

class CapabilityDiscovery(private val context: Context) {
    fun discoverLaunchableApps(): List<AppCapability> {
        val intent = Intent(Intent.ACTION_MAIN).addCategory(Intent.CATEGORY_LAUNCHER)
        val manager = context.packageManager
        val results = if (Build.VERSION.SDK_INT >= 33) manager.queryIntentActivities(intent, PackageManager.ResolveInfoFlags.of(0)) else {
            @Suppress("DEPRECATION") manager.queryIntentActivities(intent, 0)
        }
        return results.mapNotNull { info ->
            val pkg = info.activityInfo?.packageName ?: return@mapNotNull null
            AppCapability(pkg, info.loadLabel(manager)?.toString() ?: pkg, true)
        }.distinctBy { it.packageName }.sortedBy { it.label.lowercase() }
    }
    fun accessibilityServiceEnabled(): Boolean {
        val enabled = Settings.Secure.getString(context.contentResolver, Settings.Secure.ENABLED_ACCESSIBILITY_SERVICES) ?: return false
        val expected = ComponentName(context, PulseAccessibilityService::class.java).flattenToString()
        return enabled.split(':').any { it.equals(expected, ignoreCase = true) }
    }
    fun launch(packageName: String): Boolean {
        val launchIntent = context.packageManager.getLaunchIntentForPackage(packageName) ?: return false
        return try { launchIntent.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); context.startActivity(launchIntent); true } catch (_: Exception) { false }
    }
}
