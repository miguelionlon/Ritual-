package com.ritual.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ritual.app.data.RitualStore
import com.ritual.app.data.Snap
import com.ritual.app.engine.*
import com.ritual.app.model.*
import java.time.format.DateTimeFormatter
import java.util.Locale

private val dateFmt = DateTimeFormatter.ofPattern("EEEE d 'de' MMMM", Locale("es"))
fun prettyDate(key: String): String = fromKey(key).format(dateFmt).replaceFirstChar { it.uppercase() }

private val ENCOURAGE = mapOf(
    "none" to listOf("Cada hábito completado suma experiencia. ¡Tú puedes!", "Empieza por el más pequeño: el impulso hace el resto.", "Hoy es un buen día para avanzar un paso."),
    "some" to listOf("¡Buen ritmo! Sigue así.", "Vas encendiendo la llama. Uno más.", "Cada marca cuenta. ¡Adelante!"),
    "goal" to listOf("Meta diaria cumplida: tu racha está a salvo. 🔥", "¡Meta cumplida! Lo que sumes ahora es extra."),
    "all" to listOf("¡Rutina completada! Hoy has cumplido contigo. 🎉", "Día perfecto. Tu mascota está orgullosa. 🐾"),
)

@Composable
fun TodayScreen(snap: Snap, onChest: () -> Unit) {
    val s = snap.s
    val e = remember(snap.rev) { Engine(s) }
    var editing by remember { mutableStateOf<String?>(null) }
    var creating by remember { mutableStateOf(false) }

    val daily = e.dailyHabits()
    val done = e.dailyDoneCount()
    val all = daily.size
    val goal = e.dailyGoalCount()
    val pct = if (all > 0) done.toFloat() / all else 0f
    val mood = when { all > 0 && done == all -> "all"; all > 0 && done >= goal -> "goal"; done > 0 -> "some"; else -> "none" }
    val phrase = remember(mood) { ENCOURAGE.getValue(mood).random() }
    val heroTitle = when (mood) { "all" -> "¡Día perfecto!"; "goal" -> "Meta cumplida"; "some" -> "Vas encendido"; else -> "Un paso a la vez" }
    val xpToday = daily.filter { it.done }.sumOf { it.xpAwarded ?: it.xp }

    val tab = s.habitTab
    val all_ = s.habits.filter { it.period == tab }
    val list = if (tab == "daily") all_.filter { e.isScheduled(it) } else all_
    val resting = if (tab == "daily") all_.filter { !e.isScheduled(it) } else emptyList()

    Box(Modifier.fillMaxSize()) {
        LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp, 8.dp, 16.dp, 110.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
            item {
                Glass {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(16.dp)) {
                        Ring(pct, 116.dp, "${(pct * 100).toInt()}%", if (all > 0) "$done de $all" else "sin hábitos", all > 0 && done == all)
                        Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                            Text(heroTitle, color = RColors.Text, style = MaterialTheme.typography.titleLarge)
                            Sub(phrase)
                            Sub(if (all > 0) "Meta diaria: $goal de $all" else if (resting.isNotEmpty()) "Hoy es día de descanso 🌙" else "Añade tu primer hábito con ＋")
                        }
                    }
                    Spacer(Modifier.height(12.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        StatBox("🔥", "${s.streak}", "racha", Modifier.weight(1f), hot = s.lastDone == s.date && s.streak > 0)
                        StatBox("⚡", "$xpToday", "XP hoy", Modifier.weight(1f))
                        StatBox("✅", "${s.totalDone}", "completados", Modifier.weight(1f))
                    }
                }
            }
            if (s.petSystem.chests.isNotEmpty()) item {
                Glass(onClick = onChest) {
                    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                        ChestSprite(s.petSystem.chests.first().look, 56.dp)
                        Column {
                            Title("¡Tienes un cofre de mascota!")
                            Sub("Ábrelo para descubrir qué mascota te sale")
                        }
                    }
                }
            }
            item {
                val q = minOf(done, 3)
                Glass {
                    Row(verticalAlignment = Alignment.CenterVertically) {
                        Title("🎯 Misión de hoy", Modifier.weight(1f))
                        Tag(if (s.questClaimed) "¡Cumplida! +30 XP" else "$q/3", RColors.Gold, s.questClaimed)
                    }
                    Sub("Completa 3 hábitos en el día y ganas 30 XP extra.")
                    Spacer(Modifier.height(8.dp))
                    XpBar(q / 3f, color = RColors.Gold)
                }
            }
            item { WeekCard(s, e) }
            item {
                SegmentedTabs(
                    listOf("daily" to "Diarios", "weekly" to "Semanales", "monthly" to "Mensuales"), tab,
                    { t -> RitualStore.act { it.s.habitTab = t } },
                )
            }
            if (list.isEmpty()) item {
                Empty(if (tab == "daily") "🌱" else "🗓️",
                    if (resting.isNotEmpty()) "Hoy no te toca ningún hábito.\nDescansa: tu racha no se rompe."
                    else "No hay ${mapOf("daily" to "hábitos diarios", "weekly" to "misiones semanales", "monthly" to "misiones mensuales")[tab]} todavía.\nPulsa ＋ para crear uno.")
            }
            items(list, key = { it.id }) { h -> HabitRow(h, e) { editing = h.id } }
            if (resting.isNotEmpty()) {
                item { Sub("Hoy descansan") }
                items(resting, key = { "r" + it.id }) { h ->
                    Glass(onClick = { editing = h.id }) { Row { Text(h.name, color = RColors.Muted, modifier = Modifier.weight(1f)); Sub(daysLabel(h.days)) } }
                }
            }
        }
        FloatingActionButton(
            onClick = { creating = true }, containerColor = RColors.Accent, contentColor = Color.White,
            modifier = Modifier.align(Alignment.BottomEnd).padding(end = 18.dp, bottom = 92.dp),
        ) { Text("＋", fontSize = 26.sp) }
    }
    if (creating) HabitSheet(null, tab) { creating = false }
    editing?.let { id -> HabitSheet(id, tab) { editing = null } }
}

fun daysLabel(days: List<Int>?): String {
    if (days == null) return "Todos los días"
    val k = days.sorted().joinToString("")
    return when (k) { "01234" -> "Lun a vie"; "56" -> "Fines de semana"; else -> days.sorted().joinToString(" · ") { WEEKDAYS[it] } }
}

@Composable
private fun WeekCard(s: GameState, e: Engine) {
    val today = s.date
    val monday = periodKey("week", today)
    Glass {
        Title("Tu semana")
        Spacer(Modifier.height(8.dp))
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            WEEKDAYS.forEachIndexed { i, n ->
                val key = addDays(monday, i)
                val mark = e.dayMark(key)
                val hit = mark == DayMark.HIT || (key == today && e.goalMet())
                val rest = mark == DayMark.REST || (!hit && e.isRestDay(key))
                val label = when { mark == DayMark.PROTECTED -> "🛡️"; hit -> "✓"; rest -> "🌙"; else -> "${fromKey(key).dayOfMonth}" }
                Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Sub(n)
                    Box(
                        Modifier.size(36.dp).clip(CircleShape).background(if (hit) RColors.Accent.copy(alpha = 0.85f) else Color.White.copy(alpha = if (key > today) 0.02f else 0.06f))
                            .border(1.dp, if (key == today) RColors.Gold else RColors.Line, CircleShape),
                        contentAlignment = Alignment.Center,
                    ) { Text(label, color = if (hit) Color.White else RColors.Muted, fontSize = 13.sp, fontWeight = FontWeight.Bold) }
                }
            }
        }
        Spacer(Modifier.height(6.dp))
        Sub("Cumple 5 días en una semana y abres un cofre.")
    }
}

@Composable
private fun HabitRow(h: Habit, e: Engine, onEdit: () -> Unit) {
    val p = e.habitProgress(h)
    val color = RColors.CategoryColors[h.category] ?: RColors.Accent
    val shape = RoundedCornerShape(18.dp)
    Row(
        Modifier.fillMaxWidth().clip(shape).background(if (p.done) color.copy(alpha = 0.10f) else RColors.Glass.copy(alpha = 0.86f))
            .border(1.dp, if (p.done) color.copy(alpha = 0.5f) else RColors.Line, shape).padding(12.dp),
        verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        Box(
            Modifier.size(46.dp).clip(CircleShape).background(if (p.done) color else color.copy(alpha = 0.16f)).border(2.dp, color, CircleShape)
                .clickable { RitualStore.act { it.bump(h.id) } },
            contentAlignment = Alignment.Center,
        ) {
            Text(if (p.done) "✓" else if (p.t > 1) "${p.n}/${p.t}" else "＋", color = if (p.done) Color(0xFF1D1208) else color, fontWeight = FontWeight.Bold, fontSize = if (p.t > 1 && !p.done) 12.sp else 20.sp)
        }
        Column(Modifier.weight(1f).clickable(onClick = onEdit), verticalArrangement = Arrangement.spacedBy(4.dp)) {
            Text(h.name, color = RColors.Text, fontWeight = FontWeight.Bold, fontSize = 16.sp)
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
                Tag(h.category, color)
                val unit = when (h.period) { "daily" -> "hoy"; "weekly" -> "esta semana"; else -> "este mes" }
                Sub(if (p.t > 1) "${p.n}/${p.t} $unit" else when (h.period) { "daily" -> "Diario"; "weekly" -> "Semanal"; else -> "Mensual" })
                if (h.period == "daily" && h.days != null) Sub("· ${daysLabel(h.days)}")
            }
        }
        Column(horizontalAlignment = Alignment.End) {
            Text("+${h.xp} XP" + if (h.period != "daily" && h.coins > 0) " · ${h.coins} 🪙" else "", color = RColors.Gold, fontWeight = FontWeight.Bold, fontSize = 13.sp)
            if (p.n > 0) Text(
                "−", color = RColors.Muted, fontSize = 22.sp,
                modifier = Modifier.clip(CircleShape).clickable { RitualStore.act { it.minus(h.id) } }.padding(horizontal = 12.dp),
            )
        }
    }
}

@Composable
fun HabitSheet(habitId: String?, defaultPeriod: String, onDismiss: () -> Unit) {
    val existing = remember { habitId?.let { id -> RitualStore.snap.value.s.habits.firstOrNull { it.id == id } } }
    var name by remember { mutableStateOf(existing?.name ?: "") }
    var category by remember { mutableStateOf(existing?.category ?: "Personal") }
    var xp by remember { mutableIntStateOf(existing?.xp ?: 10) }
    var period by remember { mutableStateOf(existing?.period ?: defaultPeriod) }
    var target by remember { mutableIntStateOf(existing?.targetRepeats ?: 1) }
    var days by remember { mutableStateOf(existing?.days?.toSet() ?: emptySet()) }
    var coins by remember { mutableIntStateOf(existing?.coins ?: 0) }
    var confirmDelete by remember { mutableStateOf(false) }

    Sheet(onDismiss) {
        Text(if (existing == null) "Nuevo hábito" else "Editar hábito", color = RColors.Text, style = MaterialTheme.typography.titleLarge)
        OutlinedTextField(name, { name = it.take(60) }, label = { Text("Nombre") }, singleLine = true, modifier = Modifier.fillMaxWidth(), colors = fieldColors())
        Sub("Categoría")
        Pills(CATEGORIES.map { it to "${CAT_ICONS[it]} $it" }, category, { category = it })
        Sub("Puntos de experiencia")
        Pills(listOf(5, 10, 15, 20, 30, 50).map { it to "$it XP" }, xp, { xp = it })
        if (existing == null) {
            Sub("Frecuencia")
            Pills(listOf("daily" to "Diario", "weekly" to "Semanal", "monthly" to "Mensual"), period, { period = it })
        }
        Sub(if (period == "daily") "Veces al día" else if (period == "weekly") "Veces por semana" else "Veces al mes")
        Stepper(target, 1, 30) { target = it }
        if (period == "daily") {
            Sub("Días que te toca (sin marcar = todos)")
            Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                WEEKDAYS.forEachIndexed { i, d ->
                    val on = i in days
                    Box(
                        Modifier.size(40.dp).clip(CircleShape).background(if (on) RColors.Accent else Color.White.copy(alpha = 0.06f))
                            .border(1.dp, RColors.Line, CircleShape).clickable { days = if (on) days - i else days + i },
                        contentAlignment = Alignment.Center,
                    ) { Text(d, color = if (on) Color.White else RColors.Muted, fontWeight = FontWeight.Bold) }
                }
            }
        } else {
            Sub("Monedas de premio al completarla")
            Stepper(coins, 0, 20) { coins = it }
        }
        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
            if (existing != null) GhostButton("Eliminar", Modifier.weight(1f), danger = true) { confirmDelete = true }
            PrimaryButton("Guardar", Modifier.weight(1f), enabled = name.isNotBlank()) {
                RitualStore.act { it.saveHabit(existing?.id, name.trim(), category, xp, period, target, days.toList(), if (period == "daily") 0 else coins) }
                onDismiss()
            }
        }
    }
    if (confirmDelete) ConfirmDialog("¿Eliminar hábito?", "«${existing?.name}» se eliminará.", "Eliminar", { RitualStore.act { it.deleteHabit(existing!!.id) }; onDismiss() }, { confirmDelete = false })
}

