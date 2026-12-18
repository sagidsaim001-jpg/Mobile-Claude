package com.sajid.mobileclaudecode

import android.content.Context
import android.os.Build
import org.json.JSONArray
import org.json.JSONObject

/**
 * Explicit Android action allow-list. Never dispatch arbitrary class names,
 * reflection targets, shell commands, or method names supplied by JavaScript.
 */
class ActionRegistry(private val context: Context? = null) {
    private val agentRuntime: AgentRuntime? by lazy { context?.let { AgentRuntime(it.applicationContext) } }

    fun dispatch(action: String, params: JSONObject): JSONObject {
        return try {
            val agentResult = agentRuntime?.dispatch(action, params)
            if (agentResult != null) {
                JSONObject().put("ok", true).put("data", agentResult)
            } else when (action) {
                "device.info" -> JSONObject()
                    .put("ok", true)
                    .put("data", JSONObject()
                        .put("manufacturer", Build.MANUFACTURER)
                        .put("model", Build.MODEL)
                        .put("sdkInt", Build.VERSION.SDK_INT)
                        .put("release", Build.VERSION.RELEASE)
                        .put("supportedAbis", JSONArray(Build.SUPPORTED_ABIS.toList())))
                "permissions.status" -> JSONObject()
                    .put("ok", true)
                    .put("data", JSONObject()
                        .put("accessibilityService", false)
                        .put("screenCapture", false)
                        .put("note", "Permission services are not installed yet."))
                else -> JSONObject()
                    .put("ok", false)
                    .put("error", JSONObject()
                        .put("code", "ACTION_NOT_IMPLEMENTED")
                        .put("message", "Android action is not implemented: $action"))
            }
        } catch (error: Exception) {
            JSONObject().put("ok", false)
                .put("error", JSONObject()
                    .put("code", "AGENT_ACTION_FAILED")
                    .put("message", error.message ?: "The requested action failed."))
        }
    }
}
