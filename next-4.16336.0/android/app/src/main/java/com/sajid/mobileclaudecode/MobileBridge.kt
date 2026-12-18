package com.sajid.mobileclaudecode

import android.webkit.JavascriptInterface
import org.json.JSONObject

class MobileBridge(private val registry: ActionRegistry) {
    @JavascriptInterface
    fun call(action: String, paramsJson: String?): String {
        return try {
            if (action.length !in 1..100) {
                JSONObject().put("ok", false).put("error", "Invalid action").toString()
            } else {
                val params = if (paramsJson.isNullOrBlank()) JSONObject() else JSONObject(paramsJson)
                registry.dispatch(action, params).toString()
            }
        } catch (error: Exception) {
            JSONObject().put("ok", false)
                .put("error", JSONObject()
                    .put("code", "ANDROID_BRIDGE_ERROR")
                    .put("message", error.message ?: "Unknown Android bridge error"))
                .toString()
        }
    }
}
