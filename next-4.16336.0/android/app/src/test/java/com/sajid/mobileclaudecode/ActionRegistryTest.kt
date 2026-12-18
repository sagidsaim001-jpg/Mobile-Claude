package com.sajid.mobileclaudecode

import android.content.Context
import androidx.test.core.app.ApplicationProvider
import org.junit.Assert.assertEquals
import org.junit.Test
import org.json.JSONObject

class ActionRegistryTest {
    private val context = ApplicationProvider.getApplicationContext<Context>()
    private val registry = ActionRegistry(context)

    @Test fun unknownActionsFailClosed() {
        val result = registry.dispatch("shell.exec", JSONObject())
        assertEquals(false, result.getBoolean("ok"))
        assertEquals("ACTION_NOT_IMPLEMENTED", result.getJSONObject("error").getString("code"))
    }
}
