package com.sajid.mobileclaudecode

import android.content.Context
import android.database.sqlite.SQLiteDatabase
import android.database.sqlite.SQLiteOpenHelper
import android.security.keystore.KeyGenParameterSpec
import android.security.keystore.KeyProperties
import android.util.Base64
import org.json.JSONArray
import org.json.JSONObject
import java.net.HttpURLConnection
import java.net.URL
import java.security.KeyStore
import java.util.UUID
import javax.crypto.Cipher
import javax.crypto.KeyGenerator
import javax.crypto.SecretKey
import java.time.Instant

/** Stores provider credentials encrypted with a non-exportable Android Keystore key. */
internal class ProviderVault(context: Context) {
    private val prefs = context.getSharedPreferences("provider_vault", Context.MODE_PRIVATE)
    private val alias = "mobile_claude_provider_key_v1"

    private fun secretKey(): SecretKey {
        val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        (store.getKey(alias, null) as? SecretKey)?.let { return it }
        val generator = KeyGenerator.getInstance(KeyProperties.KEY_ALGORITHM_AES, "AndroidKeyStore")
        generator.init(
            KeyGenParameterSpec.Builder(
                alias,
                KeyProperties.PURPOSE_ENCRYPT or KeyProperties.PURPOSE_DECRYPT
            ).setBlockModes(KeyProperties.BLOCK_MODE_GCM)
                .setEncryptionPaddings(KeyProperties.ENCRYPTION_PADDING_NONE)
                .setRandomizedEncryptionRequired(true)
                .build()
        )
        return generator.generateKey()
    }

    fun save(apiKey: String, model: String) {
        require(apiKey.length in 20..500) { "API key length is invalid." }
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.ENCRYPT_MODE, secretKey())
        val encrypted = cipher.doFinal(apiKey.toByteArray(Charsets.UTF_8))
        val packed = cipher.iv + encrypted
        prefs.edit()
            .putString("encrypted_key", Base64.encodeToString(packed, Base64.NO_WRAP))
            .putString("model", model.ifBlank { "claude-sonnet-4-5-20250929" })
            .apply()
    }

    fun apiKey(): String? {
        val packedText = prefs.getString("encrypted_key", null) ?: return null
        val packed = Base64.decode(packedText, Base64.NO_WRAP)
        require(packed.size > 12) { "Stored provider credential is invalid." }
        val iv = packed.copyOfRange(0, 12)
        val ciphertext = packed.copyOfRange(12, packed.size)
        val cipher = Cipher.getInstance("AES/GCM/NoPadding")
        cipher.init(Cipher.DECRYPT_MODE, secretKey(), javax.crypto.spec.GCMParameterSpec(128, iv))
        return String(cipher.doFinal(ciphertext), Charsets.UTF_8)
    }

    fun model(): String = prefs.getString("model", "claude-sonnet-4-5-20250929")
        ?: "claude-sonnet-4-5-20250929"

    fun status(): JSONObject = JSONObject()
        .put("configured", prefs.contains("encrypted_key"))
        .put("provider", "Anthropic")
        .put("model", model())

    fun clear() {
        prefs.edit().clear().apply()
        val store = KeyStore.getInstance("AndroidKeyStore").apply { load(null) }
        if (store.containsAlias(alias)) store.deleteEntry(alias)
    }
}

/** Small on-device conversation store. Chat content stays in the app's private database. */
internal class SessionStore(context: Context) :
    SQLiteOpenHelper(context, "mobile_claude_sessions.db", null, 1) {
    override fun onCreate(db: SQLiteDatabase) {
        db.execSQL("CREATE TABLE sessions (id TEXT PRIMARY KEY, title TEXT NOT NULL, updated_at TEXT NOT NULL)")
        db.execSQL("CREATE TABLE messages (id TEXT PRIMARY KEY, session_id TEXT NOT NULL, role TEXT NOT NULL, text TEXT NOT NULL, created_at TEXT NOT NULL, FOREIGN KEY(session_id) REFERENCES sessions(id) ON DELETE CASCADE)")
        db.execSQL("CREATE INDEX messages_session_idx ON messages(session_id, created_at)")
    }

    override fun onUpgrade(db: SQLiteDatabase, oldVersion: Int, newVersion: Int) = Unit

    @Synchronized fun create(title: String = "New session"): String {
        val id = UUID.randomUUID().toString()
        writableDatabase.execSQL(
            "INSERT INTO sessions(id,title,updated_at) VALUES(?,?,?)",
            arrayOf(id, title, Instant.now().toString())
        )
        return id
    }

    @Synchronized fun append(sessionId: String, role: String, text: String) {
        val db = writableDatabase
        db.execSQL(
            "INSERT INTO messages(id,session_id,role,text,created_at) VALUES(?,?,?,?,?)",
            arrayOf(UUID.randomUUID().toString(), sessionId, role, text, Instant.now().toString())
        )
        if (role == "user") {
            val title = text.replace(Regex("\\s+"), " ").take(52).ifBlank { "New session" }
            db.execSQL("UPDATE sessions SET title=?,updated_at=? WHERE id=?", arrayOf(title, Instant.now().toString(), sessionId))
        } else {
            db.execSQL("UPDATE sessions SET updated_at=? WHERE id=?", arrayOf(Instant.now().toString(), sessionId))
        }
    }

    @Synchronized fun listSessions(): JSONArray {
        val out = JSONArray()
        readableDatabase.rawQuery("SELECT id,title FROM sessions ORDER BY updated_at DESC", null).use { c ->
            while (c.moveToNext()) out.put(JSONObject()
                .put("id", c.getString(0)).put("title", c.getString(1))
                .put("repo", "On-device session").put("kind", "chat").put("unread", false))
        }
        return out
    }

    @Synchronized fun messages(sessionId: String): JSONArray {
        val out = JSONArray()
        readableDatabase.rawQuery(
            "SELECT id,role,text FROM messages WHERE session_id=? ORDER BY created_at ASC",
            arrayOf(sessionId)
        ).use { c ->
            while (c.moveToNext()) {
                val text = c.getString(2)
                val blocks = JSONArray().put(JSONObject()
                    .put("id", c.getString(0) + "-block").put("kind", "text").put("text", text))
                out.put(JSONObject().put("id", c.getString(0))
                    .put("role", c.getString(1)).put("text", text).put("blocks", blocks))
            }
        }
        return out
    }

    @Synchronized fun recentForApi(sessionId: String, limit: Int = 24): JSONArray {
        val rows = JSONArray()
        readableDatabase.rawQuery(
            "SELECT role,text FROM messages WHERE session_id=? ORDER BY created_at DESC LIMIT ?",
            arrayOf(sessionId, limit.toString())
        ).use { c ->
            val reverse = ArrayList<JSONObject>()
            while (c.moveToNext()) reverse.add(JSONObject().put("role", c.getString(0)).put("content", c.getString(1)))
            reverse.asReversed().forEach { rows.put(it) }
        }
        return rows
    }
}

/** First real provider-backed chat path. No fake completion is returned on errors. */
internal class AgentRuntime(context: Context) {
    private val vault = ProviderVault(context)
    private val sessions = SessionStore(context)

    fun dispatch(action: String, params: JSONObject): JSONObject? = when (action) {
        "provider.configure" -> {
            vault.save(params.optString("apiKey"), params.optString("model"))
            vault.status()
        }
        "provider.status" -> vault.status()
        "provider.clear" -> { vault.clear(); vault.status() }
        "sessions.list" -> sessions.listSessions().let { JSONObject().put("items", it) }
        "session.create" -> JSONObject().put("sessionId", sessions.create(params.optString("title", "New session")))
        "messages.list" -> sessions.messages(params.optString("sessionId")).let { JSONObject().put("items", it) }
        "session.send" -> send(params)
        else -> null
    }

    private fun send(params: JSONObject): JSONObject {
        val key = vault.apiKey() ?: error("Connect your Anthropic API key in AI Provider settings first.")
        val text = params.optString("text").trim()
        require(text.isNotEmpty()) { "Message cannot be empty." }
        var sessionId = params.optString("sessionId").takeIf { it.isNotBlank() && it != "null" }
        if (sessionId == null) sessionId = sessions.create(text.take(52))
        val id = sessionId
        val history = sessions.recentForApi(id)
        history.put(JSONObject().put("role", "user").put("content", text))
        val responseText = requestAnthropic(key, vault.model(), history)
        sessions.append(id, "user", text)
        sessions.append(id, "assistant", responseText)
        return JSONObject().put("sessionId", id).put("text", responseText)
    }

    private fun requestAnthropic(apiKey: String, model: String, messages: JSONArray): String {
        val connection = (URL("https://api.anthropic.com/v1/messages").openConnection() as HttpURLConnection)
        try {
            connection.requestMethod = "POST"
            connection.connectTimeout = 20000
            connection.readTimeout = 90000
            connection.doOutput = true
            connection.setRequestProperty("content-type", "application/json")
            connection.setRequestProperty("x-api-key", apiKey)
            connection.setRequestProperty("anthropic-version", "2023-06-01")
            val body = JSONObject().put("model", model).put("max_tokens", 2048).put("messages", messages)
            connection.outputStream.use { it.write(body.toString().toByteArray(Charsets.UTF_8)) }
            val code = connection.responseCode
            val stream = if (code in 200..299) connection.inputStream else connection.errorStream
            val raw = stream?.bufferedReader()?.use { it.readText() }.orEmpty()
            val json = JSONObject(raw.ifBlank { "{}" })
            if (code !in 200..299) {
                val detail = json.optJSONObject("error")?.optString("message")
                    ?: "Anthropic API request failed (HTTP $code)."
                throw IllegalStateException(detail)
            }
            val content = json.optJSONArray("content") ?: JSONArray()
            val parts = ArrayList<String>()
            for (i in 0 until content.length()) {
                val item = content.optJSONObject(i) ?: continue
                if (item.optString("type") == "text") parts.add(item.optString("text"))
            }
            return parts.joinToString("\n").ifBlank { "The provider returned no text response." }
        } finally {
            connection.disconnect()
        }
    }
}
