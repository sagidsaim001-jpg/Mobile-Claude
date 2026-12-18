package com.sajid.mobileclaudecode

import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.json.JSONObject
import org.robolectric.RobolectricTestRunner
import org.robolectric.RuntimeEnvironment

@RunWith(RobolectricTestRunner::class)
class ActionRegistryTest {
    private val registry = ActionRegistry(RuntimeEnvironment.getApplication())

    @Test fun unknownActionsFailClosed() {
        val result = registry.dispatch("shell.exec", JSONObject())
        assertEquals(false, result.getBoolean("ok"))
        assertEquals("ACTION_NOT_IMPLEMENTED", result.getJSONObject("error").getString("code"))
    }

    @Test fun providerStatusNeverReturnsTheStoredCredential() {
        val result = registry.dispatch("provider.status", JSONObject())
        assertTrue(result.getBoolean("ok"))
        val data = result.getJSONObject("data")
        assertFalse(data.has("apiKey"))
        assertTrue(data.has("configured"))
        assertTrue(data.has("model"))
    }

    @Test fun sessionsCanBeCreatedAndListedLocally() {
        val created = registry.dispatch("session.create", JSONObject().put("title", "Test session"))
        assertTrue(created.getBoolean("ok"))
        val listed = registry.dispatch("sessions.list", JSONObject()).getJSONObject("data")
        assertEquals(1, listed.getJSONArray("items").length())
    }

    @Test fun unsupportedShellExecutionStillFailsClosed() {
        val result = registry.dispatch("shell.exec", JSONObject().put("command", "echo test"))
        assertFalse(result.getBoolean("ok"))
        assertEquals("ACTION_NOT_IMPLEMENTED", result.getJSONObject("error").getString("code"))
    }
}
