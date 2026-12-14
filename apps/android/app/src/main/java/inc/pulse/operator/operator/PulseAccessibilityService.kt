package inc.pulse.operator.operator

import android.accessibilityservice.AccessibilityService
import android.content.Intent
import android.os.Bundle
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo
import org.json.JSONArray
import org.json.JSONObject

class PulseAccessibilityService : AccessibilityService() {
    companion object { @Volatile var active: PulseAccessibilityService? = null }
    override fun onServiceConnected() { super.onServiceConnected(); active = this }
    override fun onDestroy() { if (active === this) active = null; super.onDestroy() }
    override fun onAccessibilityEvent(event: AccessibilityEvent?) {}
    override fun onInterrupt() = Unit
    fun currentScreenSnapshot(): JSONArray {
        val root = rootInActiveWindow ?: return JSONArray()
        val output = JSONArray(); walk(root, output, 0); return output
    }
    private fun walk(node: AccessibilityNodeInfo, out: JSONArray, depth: Int) {
        if (depth > 18 || out.length() >= 300) return
        val text = node.text?.toString()?.take(240); val desc = node.contentDescription?.toString()?.take(240)
        if (!text.isNullOrBlank() || !desc.isNullOrBlank() || node.isClickable || node.isEditable) out.put(JSONObject()
            .put("text", text ?: JSONObject.NULL).put("description", desc ?: JSONObject.NULL)
            .put("viewId", node.viewIdResourceName ?: JSONObject.NULL).put("clickable", node.isClickable)
            .put("editable", node.isEditable).put("enabled", node.isEnabled).put("className", node.className?.toString() ?: ""))
        for (i in 0 until node.childCount) { val child = node.getChild(i) ?: continue; walk(child, out, depth + 1); child.recycle() }
    }
    fun execute(operation: String, packageName: String?, parameters: JSONObject): JSONObject { return try {
        when (operation) {
            "app.open" -> {
                val pkg = packageName ?: parameters.optString("packageName")
                val launch = packageManager.getLaunchIntentForPackage(pkg) ?: return JSONObject().put("ok", false).put("error", "App cannot be launched or is not visible.")
                launch.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK); startActivity(launch); Thread.sleep(900)
                val verified = rootInActiveWindow?.packageName?.toString() == pkg
                JSONObject().put("ok", verified).put("verified", verified).put("packageName", pkg).put("verification", if (verified) "foreground_package_matches" else "launch_not_verified")
            }
            "screen.inspect" -> JSONObject().put("ok", true).put("verified", true).put("nodes", currentScreenSnapshot())
            "ui.back" -> { val before = currentScreenSnapshot().toString(); val ok = performGlobalAction(GLOBAL_ACTION_BACK); Thread.sleep(500); val after = currentScreenSnapshot().toString(); val verified = ok && before != after; JSONObject().put("ok", verified).put("verified", verified) }
            "ui.scroll" -> {
                val before = currentScreenSnapshot().toString(); val root = rootInActiveWindow ?: return JSONObject().put("ok", false).put("error", "No active window.")
                val node = findScrollable(root); val ok = node?.performAction(AccessibilityNodeInfo.ACTION_SCROLL_FORWARD) ?: false; node?.recycle(); Thread.sleep(500)
                val verified = ok && before != currentScreenSnapshot().toString(); JSONObject().put("ok", verified).put("verified", verified)
            }
            "ui.click_text" -> {
                val target = parameters.optString("text").trim()
                if (target.isEmpty()) return JSONObject().put("ok", false).put("error", "Exact text selector required.")
                val before = currentScreenSnapshot().toString(); val root = rootInActiveWindow ?: return JSONObject().put("ok", false).put("error", "No active window.")
                val node = findText(root, target); val clicked = node?.performAction(AccessibilityNodeInfo.ACTION_CLICK) ?: false; node?.recycle(); Thread.sleep(500)
                val after = currentScreenSnapshot().toString(); val verified = clicked && before != after
                JSONObject().put("ok", verified).put("verified", verified).put("matched", if (verified) target else JSONObject.NULL)
            }
            "ui.set_text" -> {
                val selector = parameters.optString("fieldText").trim(); val value = parameters.optString("value")
                if (selector.isEmpty() || value.length > 2000) return JSONObject().put("ok", false).put("error", "Field selector and bounded value required.")
                val root = rootInActiveWindow ?: return JSONObject().put("ok", false).put("error", "No active window.")
                val node = findEditable(root, selector); val args = Bundle().apply { putCharSequence(AccessibilityNodeInfo.ACTION_ARGUMENT_SET_TEXT_CHARSEQUENCE, value) }
                val changed = node?.performAction(AccessibilityNodeInfo.ACTION_SET_TEXT, args) ?: false; node?.recycle(); Thread.sleep(250)
                val verifyRoot = rootInActiveWindow; val verifyNode = if (verifyRoot != null) findEditable(verifyRoot, selector) else null
                val verified = changed && verifyNode?.text?.toString() == value; verifyNode?.recycle()
                JSONObject().put("ok", verified).put("verified", verified).put("field", selector)
            }
            else -> JSONObject().put("ok", false).put("error", "Operation not implemented on Android.")
        }
    } catch (e: Exception) { JSONObject().put("ok", false).put("error", e.message ?: "Native action failed.") } }
    private fun findScrollable(node: AccessibilityNodeInfo): AccessibilityNodeInfo? {
        if (node.isScrollable && node.isEnabled) return AccessibilityNodeInfo.obtain(node)
        for (i in 0 until node.childCount) { val child=node.getChild(i)?:continue; val found=findScrollable(child); child.recycle(); if(found!=null)return found }; return null
    }
    private fun findText(node: AccessibilityNodeInfo,target:String):AccessibilityNodeInfo? {
        val label=listOfNotNull(node.text?.toString(),node.contentDescription?.toString()).joinToString(" ").trim()
        if(node.isEnabled&&node.isClickable&&label.equals(target,true))return AccessibilityNodeInfo.obtain(node)
        for(i in 0 until node.childCount){val child=node.getChild(i)?:continue;val found=findText(child,target);child.recycle();if(found!=null)return found};return null
    }
    private fun findEditable(node:AccessibilityNodeInfo,selector:String):AccessibilityNodeInfo? {
        val label=listOfNotNull(node.text?.toString(),node.contentDescription?.toString(),node.hintText?.toString()).joinToString(" ").trim()
        if(node.isEnabled&&node.isEditable&&(label.equals(selector,true)||node.viewIdResourceName==selector))return AccessibilityNodeInfo.obtain(node)
        for(i in 0 until node.childCount){val child=node.getChild(i)?:continue;val found=findEditable(child,selector);child.recycle();if(found!=null)return found};return null
    }
}
