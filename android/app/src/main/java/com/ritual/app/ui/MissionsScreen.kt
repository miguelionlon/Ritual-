package com.ritual.app.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ritual.app.data.RitualStore
import com.ritual.app.data.Snap
import com.ritual.app.engine.*
import com.ritual.app.model.*
import java.time.Instant
import java.time.ZoneOffset

@Composable
fun MissionsScreen(snap: Snap) {
    val s = snap.s
    val today = s.date
    var creating by remember { mutableStateOf(false) }
    var message by remember { mutableStateOf<String?>(null) }
    var deleting by remember { mutableStateOf<Mission?>(null) }

    Box(Modifier.fillMaxSize()) {
        LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp, 8.dp, 16.dp, 110.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            item {
                Text("Misiones", color = RColors.Text, style = MaterialTheme.typography.headlineMedium)
                Sub("Objetivos puntuales con fecha. Puedes apostar monedas en un pacto para comprometerte más.")
            }
            if (s.missions.isEmpty()) item { Empty("🗺️", "No tienes misiones pendientes.\nPulsa ＋ para crear una.") }
            items(s.missions.sortedBy { it.due }, key = { it.id }) { m ->
                val notStarted = (m.start ?: "") > today
                val color = if (m.type == "challenge") RColors.Gold else RColors.Accent
                Glass {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(5.dp)) {
                            Text(m.name, color = RColors.Text, fontWeight = FontWeight.Bold, fontSize = 16.sp)
                            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                                Tag(if (m.type == "challenge") "⚔️ Desafío" else "Misión", color)
                                val left = daysBetween(today, m.due)
                                Sub(when {
                                    notStarted -> "Empieza ${prettyShort(m.start!!)}"
                                    left < 0 -> "Vencida"
                                    left == 0 -> "Vence hoy"
                                    left == 1 -> "Vence mañana"
                                    else -> "Vence en $left días"
                                })
                            }
                            m.pact?.takeIf { !it.resolved }?.let { Sub("🤝 Pacto: ${it.amount} 🪙 en juego") }
                        }
                        Column(horizontalAlignment = Alignment.End, verticalArrangement = Arrangement.spacedBy(6.dp)) {
                            Text("+${m.xp} XP" + if (m.type == "challenge") " · 🪙" else "", color = RColors.Gold, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                            SmallButton("Completar", enabled = !notStarted) { RitualStore.act { it.completeMission(m.id) } }
                        }
                    }
                    Spacer(Modifier.height(6.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                        val pact = m.pact
                        if (pact != null && !pact.resolved && today < pact.start)
                            Text("Cancelar pacto", color = RColors.Accent2, fontSize = 13.sp, modifier = Modifier.clickableNoRipple { message = RitualStore.act { it.cancelPact(m.id) } })
                        Text("Eliminar", color = RColors.Danger, fontSize = 13.sp, modifier = Modifier.clickableNoRipple { deleting = m })
                    }
                }
            }
            if (s.missionArchive.isNotEmpty()) {
                item { Spacer(Modifier.height(6.dp)); Title("Completadas recientemente") }
                items(s.missionArchive.take(10), key = { it.mission.id + it.completedAt }) { a ->
                    Glass {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Column(Modifier.weight(1f)) {
                                Text("✓ ${a.mission.name}", color = RColors.Muted, fontWeight = FontWeight.SemiBold)
                                Sub("${prettyShort(a.day)} · +${a.xp} XP")
                            }
                            GhostButton("Deshacer") { RitualStore.act { it.uncompleteMission(a.mission.id) } }
                        }
                    }
                }
            }
        }
        FloatingActionButton(
            onClick = { creating = true }, containerColor = RColors.Accent, contentColor = Color.White,
            modifier = Modifier.align(Alignment.BottomEnd).padding(end = 18.dp, bottom = 92.dp),
        ) { Text("＋", fontSize = 26.sp) }
    }
    if (creating) MissionSheet { creating = false }
    message?.let { InfoDialog("Misiones", it) { message = null } }
    deleting?.let { m ->
        ConfirmDialog("¿Eliminar misión?", "«${m.name}» se eliminará sin dar recompensa.", "Eliminar", {
            val err = RitualStore.act { it.deleteMission(m.id) }
            if (err != null) message = err
        }, { deleting = null })
    }
}

private fun prettyShort(key: String): String =
    fromKey(key).let { "${it.dayOfMonth}/${it.monthValue}" }

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun DatePick(label: String, value: String, min: String, onPick: (String) -> Unit) {
    var open by remember { mutableStateOf(false) }
    GhostButton("$label: ${prettyShort(value)}", Modifier.fillMaxWidth()) { open = true }
    if (open) {
        val st = rememberDatePickerState(initialSelectedDateMillis = fromKey(value).atStartOfDay().toInstant(ZoneOffset.UTC).toEpochMilli())
        DatePickerDialog(
            onDismissRequest = { open = false },
            confirmButton = {
                TextButton({
                    st.selectedDateMillis?.let { ms ->
                        val d = Instant.ofEpochMilli(ms).atZone(ZoneOffset.UTC).toLocalDate().toString()
                        onPick(if (d < min) min else d)
                    }
                    open = false
                }) { Text("Aceptar") }
            },
            dismissButton = { TextButton({ open = false }) { Text("Cancelar") } },
        ) { DatePicker(st) }
    }
}

@Composable
fun MissionSheet(onDismiss: () -> Unit) {
    val today = remember { dayKey() }
    var name by remember { mutableStateOf("") }
    var xp by remember { mutableIntStateOf(50) }
    var type by remember { mutableStateOf("mission") }
    var start by remember { mutableStateOf(today) }
    var due by remember { mutableStateOf(addDays(today, 7)) }
    var pact by remember { mutableStateOf(false) }
    var amount by remember { mutableIntStateOf(5) }
    var error by remember { mutableStateOf<String?>(null) }

    Sheet(onDismiss) {
        Text("Nueva misión", color = RColors.Text, style = MaterialTheme.typography.titleLarge)
        OutlinedTextField(name, { name = it.take(80) }, label = { Text("¿Qué quieres lograr?") }, singleLine = true, modifier = Modifier.fillMaxWidth(), colors = fieldColors())
        Sub("Tipo")
        Pills(listOf("mission" to "Misión", "challenge" to "⚔️ Desafío · XP + 🪙"), type, { type = it })
        Sub("Recompensa")
        Pills(listOf(25, 50, 100, 200, 500).map { it to "$it XP" }, xp, { xp = it })
        DatePick("Empieza", start, today) { start = it; if (due < it) due = it }
        DatePick("Termina", due, start) { due = it }
        Row(verticalAlignment = Alignment.CenterVertically) {
            Column(Modifier.weight(1f)) { Text("🤝 Pacto de monedas", color = RColors.Text, fontWeight = FontWeight.Bold); Sub("Apuesta monedas: si la cumples a tiempo las recuperas con un bono.") }
            Switch(pact, { pact = it })
        }
        if (pact) { Sub("Monedas a apostar (1–50)"); Stepper(amount, 1, 50) { amount = it } }
        error?.let { Text(it, color = RColors.Danger, fontSize = 13.sp) }
        PrimaryButton("Crear misión", Modifier.fillMaxWidth(), enabled = name.isNotBlank()) {
            val err = RitualStore.act { it.addMission(name, xp, type, start, due, if (pact) amount else 0) }
            if (err == null) onDismiss() else error = err
        }
    }
}
