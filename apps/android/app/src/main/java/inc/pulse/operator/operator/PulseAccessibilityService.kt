package inc.pulse.operator.operator

import android.accessibilityservice.AccessibilityService
import android.view.accessibility.AccessibilityEvent
import android.view.accessibility.AccessibilityNodeInfo

/** Opt-in screen inspection bridge. No screen transcript is collected or transmitted in background. */
class PulseAccessibilityService : AccessibilityService() {
    override fun onAccessibilityEvent(event: AccessibilityEvent?) { /* No passive collection. */ }
    override fun onInterrupt() = Unit
    fun currentScreenSnapshot(): List<VisibleNode> {
        val root = rootInActiveWindow ?: return emptyList()
        val nodes = mutableListOf<VisibleNode>()
        walk(root, nodes, 0)
        return nodes
    }
    private fun walk(node: AccessibilityNodeInfo, out: MutableList<VisibleNode>, depth: Int) {
        if (depth > 18 || out.size >= 400) return
        val text = node.text?.toString()?.take(300)
        val desc = node.contentDescription?.toString()?.take(300)
        if (!text.isNullOrBlank() || !desc.isNullOrBlank() || node.isClickable || node.isEditable) out += VisibleNode(text, desc, node.viewIdResourceName, node.isClickable, node.isEditable, node.isEnabled, node.className?.toString())
        for (i in 0 until node.childCount) { val child = node.getChild(i) ?: continue; walk(child, out, depth + 1); child.recycle() }
    }
}
data class VisibleNode(val text: String?, val description: String?, val viewId: String?, val clickable: Boolean, val editable: Boolean, val enabled: Boolean, val className: String?)
