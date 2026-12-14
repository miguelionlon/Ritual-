package com.ritual.app.ui

import android.app.TimePickerDialog
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.layout.*
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ritual.app.data.RitualStore
import com.ritual.app.data.Snap
import com.ritual.app.notify.Reminders

private val AVATARS = listOf("🌱", "🔥", "⚡", "🌙", "☀️", "🐺", "🦊", "🐉", "🦉", "🌸", "🛡️", "🗡️", "🧙", "🏹", "🍀", "💎")

@Composable
fun ProfilePage(snap: Snap, onBack: () -> Unit) {
    val p = snap.s.profile
    var name by remember { mutableStateOf(p.name) }
    var desc by remember { mutableStateOf(p.description) }
    var avatar by remember { mutableStateOf(p.avatar) }
    PageScaffold("Perfil", onBack) {
        item {
            Glass {
                OutlinedTextField(name, { name = it.take(24) }, label = { Text("Nombre") }, singleLine = true, modifier = Modifier.fillMaxWidth(), colors = fieldColors())
                Spacer(Modifier.height(8.dp))
                OutlinedTextField(desc, { desc = it.take(80) }, label = { Text("Descripción") }, modifier = Modifier.fillMaxWidth(), colors = fieldColors())
                Spacer(Modifier.height(12.dp))
                Sub("Avatar")
                AVATARS.chunked(8).forEach { row ->
                    Row(Modifier.fillMaxWidth().padding(top = 6.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                        row.forEach { a -> Text(a, fontSize = if (a == avatar) 32.sp else 26.sp, modifier = Modifier.clickableNoRipple { avatar = a }) }
                    }
                }
                Spacer(Modifier.height(14.dp))
                PrimaryButton("Guardar", Modifier.fillMaxWidth(), enabled = name.isNotBlank()) {
                    RitualStore.act { it.s.profile.name = name.trim(); it.s.profile.description = desc.trim(); it.s.profile.avatar = avatar }
                    onBack()
                }
            }
        }
    }
}


@Composable
fun SettingsPage(snap: Snap, onBack: () -> Unit, requestNotifPermission: () -> Unit) {
    val ctx = LocalContext.current
    val r = snap.s.reminders
    var msg by remember { mutableStateOf<String?>(null) }
    var confirmImport by remember { mutableStateOf<String?>(null) }

    fun save(block: () -> Unit) { RitualStore.act { block() }; Reminders.schedule(ctx) }
    fun pickTime(cur: String, set: (String) -> Unit) {
        val (h, m) = cur.split(":").map { it.toIntOrNull() ?: 0 }
        TimePickerDialog(ctx, { _, hh, mm -> set("%02d:%02d".format(hh, mm)) }, h, m, true).show()
    }

    val export = rememberLauncherForActivityResult(ActivityResultContracts.CreateDocument("application/json")) { uri ->
        if (uri != null) msg = runCatching {
            ctx.contentResolver.openOutputStream(uri)!!.use { it.write(RitualStore.exportJson().toByteArray()) }; "Copia guardada."
        }.getOrElse { "No se pudo guardar la copia." }
    }
    val import = rememberLauncherForActivityResult(ActivityResultContracts.OpenDocument()) { uri ->
        if (uri != null) runCatching { ctx.contentResolver.openInputStream(uri)!!.use { String(it.readBytes()) } }
            .onSuccess { confirmImport = it }.onFailure { msg = "No se pudo leer el archivo." }
    }

    PageScaffold("Ajustes", onBack) {
        item {
            Glass {
                Title("Recordatorios")
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("Activar avisos", color = RColors.Text, modifier = Modifier.weight(1f))
                    Switch(r.enabled, { on -> if (on) requestNotifPermission(); save { RitualStore.read { it.s.reminders.enabled = on } } })
                }
                Spacer(Modifier.height(8.dp))
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("🌅 Mañana", color = RColors.Text, modifier = Modifier.weight(1f))
                    SmallButton(r.morning) { pickTime(r.morning) { t -> save { RitualStore.read { it.s.reminders.morning = t } } } }
                    Spacer(Modifier.width(8.dp))
                    Switch(r.morningOn, { on -> save { RitualStore.read { it.s.reminders.morningOn = on } } })
                }
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("🌙 Noche (racha en peligro)", color = RColors.Text, modifier = Modifier.weight(1f))
                    SmallButton(r.night) { pickTime(r.night) { t -> save { RitualStore.read { it.s.reminders.night = t } } } }
                    Spacer(Modifier.width(8.dp))
                    Switch(r.nightOn, { on -> save { RitualStore.read { it.s.reminders.nightOn = on } } })
                }
                Sub("Solo avisan si todavía no has cumplido tu meta del día.")
            }
        }
        item {
            Glass {
                Title("Copia de seguridad")
                Sub("Compatible con las copias de la versión web de Ritual.")
                Spacer(Modifier.height(8.dp))
                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                    SmallButton("Exportar") { export.launch("ritual-copia.json") }
                    GhostButton("Importar") { import.launch(arrayOf("application/json", "text/plain", "*/*")) }
                }
                if (snap.s.lastBackup.isNotBlank()) Sub("Última copia: ${snap.s.lastBackup.take(10)}")
            }
        }
        item {
            Glass {
                Title("Widgets")
                Sub("Mantén pulsado el escritorio → Widgets → Ritual, y añade «Hoy» o «Mascota».")
            }
        }
        item {
            Glass(onClick = { ctx.startActivity(Intent(Intent.ACTION_VIEW, Uri.parse("https://miguelionlon.github.io/Ritual-/privacidad.html"))) }) {
                Text("Política de privacidad ↗", color = RColors.Accent)
            }
        }
    }
    msg?.let { InfoDialog("Ajustes", it) { msg = null } }
    confirmImport?.let { text ->
        ConfirmDialog("Importar copia", "Esto reemplaza todo tu progreso actual por el de la copia.", "Importar", {
            msg = RitualStore.importJson(text) ?: "Copia importada."; confirmImport = null
        }, { confirmImport = null })
    }
}
