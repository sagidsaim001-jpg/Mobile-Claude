package com.sajid.mobileclaudecode

import org.junit.Assert.assertEquals
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.json.JSONObject

@RunWith(RobolectricTestRunner::class)
class ActionRegistryTest {
    private val registry = ActionRegistry()

    @Test fun unknownActionsFailClosed() {
        val result = registry.dispatch("shell.exec", JSONObject())
        assertEquals(false, result.getBoolean("ok"))
        assertEquals("ACTION_NOT_IMPLEMENTED", result.getJSONObject("error").getString("code"))
    }

    @Test fun unsupportedSessionActionsDoNotPretendToSucceed() {
        val result = registry.dispatch("session.send", JSONObject().put("text", "hello"))
        assertEquals(false, result.getBoolean("ok"))
        assertEquals("ACTION_NOT_IMPLEMENTED", result.getJSONObject("error").getString("code"))
    }
}
