package com.ritual.app.data

import android.content.Context
import com.ritual.app.engine.Engine
import com.ritual.app.model.GameState
import com.ritual.app.model.Notice
import com.ritual.app.model.RitualJson
import com.ritual.app.widget.RitualWidgets
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.jsonObject
import java.io.File

/** Foto inmutable del estado: cada cambio crea una nueva, así Compose sabe cuándo repintar. */
data class Snap(val s: GameState, val rev: Long)

/**
 * Guarda el progreso en un archivo JSON con el mismo formato que la versión web.
 * Las claves que esta app no conoce (de la web) se conservan al guardar.
 */
object RitualStore {
    private lateinit var app: Context
    private lateinit var file: File
    private var raw: JsonObject = JsonObject(emptyMap())
    private var state: GameState = Engine.fresh()
    private val lock = Any()
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    private val _snap = MutableStateFlow(Snap(state, 0))
    val snap: StateFlow<Snap> = _snap.asStateFlow()
    private val _notices = MutableSharedFlow<Notice>(extraBufferCapacity = 64)
    val notices: SharedFlow<Notice> = _notices.asSharedFlow()

    fun init(context: Context) {
        synchronized(lock) {
            if (::app.isInitialized) return
            app = context.applicationContext
            file = File(app.filesDir, "ritual-state.json")
            val loaded = runCatching { if (file.exists()) parse(file.readText()) else null }.getOrNull()
            if (loaded != null) { raw = loaded.first; state = loaded.second }
            val e = Engine(state)
            e.migrate()
            e.rollover()
            persist()
            publish()
            e.notices.forEach { _notices.tryEmit(it) }
        }
    }

    /** Acepta el archivo propio o una copia de seguridad de la web ({app:"ritual", state:{…}}). */
    private fun parse(text: String): Pair<JsonObject, GameState>? {
        val root = RitualJson.parseToJsonElement(text).jsonObject
        val obj = (root["state"] as? JsonObject) ?: root
        if (obj["habits"] == null) return null
        return obj to RitualJson.decodeFromJsonElement(GameState.serializer(), obj)
    }

    private fun persist() {
        val typed = RitualJson.encodeToJsonElement(GameState.serializer(), state).jsonObject
        val merged = LinkedHashMap<String, JsonElement>(raw)
        merged.putAll(typed)
        raw = JsonObject(merged)
        val tmp = File(file.parentFile, file.name + ".tmp")
        tmp.writeText(RitualJson.encodeToString(JsonObject.serializer(), raw))
        if (!tmp.renameTo(file)) { file.delete(); tmp.renameTo(file) }
    }

    private fun publish() { _snap.value = Snap(state, _snap.value.rev + 1) }

    /** Ejecuta una acción del juego, guarda, repinta y actualiza los widgets. */
    fun <T> act(widgets: Boolean = true, block: (Engine) -> T): T {
        val out: List<Notice>
        val result: T
        synchronized(lock) {
            val e = Engine(state)
            e.rollover()
            result = block(e)
            persist()
            publish()
            out = e.notices.toList()
        }
        out.forEach { _notices.tryEmit(it) }
        if (widgets) refreshWidgets()
        return result
    }

    /** Para los widgets: si cambió el día, cierra el anterior sin volver a actualizar los widgets. */
    fun ensureToday() {
        val stale = synchronized(lock) { state.date != com.ritual.app.engine.dayKey() }
        if (stale) act(widgets = false) { }
    }

    /** Al volver a la app: cambia de día si hace falta. */
    fun refresh() { act { } }

    /** Sin guardar ni repintar: lectura puntual para widgets y avisos. */
    fun <T> read(block: (Engine) -> T): T = synchronized(lock) { block(Engine(state)) }

    fun exportJson(): String = synchronized(lock) {
        state.lastBackup = java.time.Instant.now().toString()
        persist()
        val wrapper = JsonObject(mapOf(
            "app" to JsonPrimitive("ritual"), "version" to JsonPrimitive(2),
            "exportedAt" to JsonPrimitive(java.time.Instant.now().toString()), "state" to raw,
        ))
        RitualJson.encodeToString(JsonObject.serializer(), wrapper)
    }

    /** Devuelve null si se importó, o el motivo del error. */
    fun importJson(text: String): String? {
        val parsed = runCatching { parse(text) }.getOrNull() ?: return "Ese archivo no es una copia de Ritual."
        synchronized(lock) {
            raw = parsed.first
            state = parsed.second
            val e = Engine(state)
            e.migrate()
            e.rollover()
            persist()
            publish()
        }
        refreshWidgets()
        return null
    }

    fun refreshWidgets() { scope.launch { runCatching { RitualWidgets.updateAll(app) } } }
}
