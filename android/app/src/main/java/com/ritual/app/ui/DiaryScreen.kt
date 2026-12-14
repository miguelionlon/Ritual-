package com.ritual.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ritual.app.data.RitualStore
import com.ritual.app.data.Snap
import com.ritual.app.engine.*
import com.ritual.app.model.*
import java.time.YearMonth

private val MONTHS = listOf("Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre")

@Composable
fun DiaryScreen(snap: Snap) {
    val s = snap.s
    val e = remember(snap.rev) { Engine(s) }
    var month by remember { mutableStateOf(YearMonth.from(fromKey(s.date))) }
    var sel by remember { mutableStateOf(s.date) }
    val first = month.atDay(1)
    val offset = (first.dayOfWeek.value - 1)
    val hits = (1..month.lengthOfMonth()).count { e.dayMark(dayKey(month.atDay(it))) == DayMark.HIT }

    LazyColumn(Modifier.fillMaxSize().statusBarsPadding(), contentPadding = PaddingValues(16.dp, 8.dp, 16.dp, 110.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item { Title("Diario") }
        item {
            Glass {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text("‹", color = RColors.Text, fontSize = 28.sp, modifier = Modifier.clickableNoRipple { month = month.minusMonths(1) }.padding(12.dp, 0.dp))
                    Text("${MONTHS[month.monthValue - 1]} ${month.year}", color = RColors.Text, fontWeight = FontWeight.Bold, textAlign = TextAlign.Center, modifier = Modifier.weight(1f))
                    Text("›", color = RColors.Text, fontSize = 28.sp, modifier = Modifier.clickableNoRipple { month = month.plusMonths(1) }.padding(12.dp, 0.dp))
                }
                Row(Modifier.fillMaxWidth().padding(top = 6.dp)) {
                    listOf("L", "M", "X", "J", "V", "S", "D").forEach { Text(it, color = RColors.Muted, fontSize = 12.sp, textAlign = TextAlign.Center, modifier = Modifier.weight(1f)) }
                }
                val cells = offset + month.lengthOfMonth()
                for (row in 0 until (cells + 6) / 7) {
                    Row(Modifier.fillMaxWidth().padding(top = 4.dp)) {
                        for (col in 0 until 7) {
                            val d = row * 7 + col - offset + 1
                            Box(Modifier.weight(1f).aspectRatio(1f).padding(2.dp), contentAlignment = Alignment.Center) {
                                if (d in 1..month.lengthOfMonth()) {
                                    val key = dayKey(month.atDay(d))
                                    val m = e.dayMark(key)
                                    val bg = when (m) {
                                        DayMark.HIT -> RColors.Ok.copy(alpha = 0.55f)
                                        DayMark.MISS -> RColors.Danger.copy(alpha = 0.35f)
                                        DayMark.REST -> Color(0xFF60A5FA).copy(alpha = 0.4f)
                                        DayMark.PROTECTED -> RColors.Gold.copy(alpha = 0.45f)
                                        else -> Color.White.copy(alpha = 0.05f)
                                    }
                                    Box(
                                        Modifier.fillMaxSize().clip(CircleShape).background(bg)
                                            .then(if (key == sel) Modifier.background(Color.White.copy(alpha = 0.18f)) else Modifier)
                                            .clickableNoRipple { sel = key },
                                        contentAlignment = Alignment.Center,
                                    ) { Text("$d", color = if (key == s.date) RColors.Accent else RColors.Text, fontSize = 13.sp, fontWeight = if (key == s.date) FontWeight.Bold else FontWeight.Normal) }
                                }
                            }
                        }
                    }
                }
                Spacer(Modifier.height(8.dp))
                Sub("🟢 meta cumplida · 🔴 fallado · 🔵 descanso · 🟡 protegido")
            }
        }
        item {
            Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                StatBox("🔥", "${s.streak}", "Racha", Modifier.weight(1f), hot = s.streak > 0)
                StatBox("🏆", "${s.bestStreak}", "Mejor", Modifier.weight(1f))
                StatBox("📅", "$hits", "Días del mes", Modifier.weight(1f))
            }
        }
        item {
            val day = s.diary[sel]
            var note by remember(sel) { mutableStateOf(day?.note ?: "") }
            Glass {
                Title(prettyDate(sel))
                if (day == null || (day.events.isEmpty() && day.incomplete.isEmpty())) Sub("Sin actividad este día.")
                day?.events?.forEach { ev ->
                    Row(Modifier.padding(vertical = 3.dp), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                        Text(ev.at.takeLast(5).ifBlank { "·" }, color = RColors.Muted, fontSize = 12.sp)
                        Text(ev.text, color = RColors.Text, fontSize = 14.sp, modifier = Modifier.weight(1f))
                        if (ev.xp != 0) Text("${if (ev.xp > 0) "+" else ""}${ev.xp} XP", color = RColors.Accent, fontSize = 12.sp)
                        if (ev.coins != 0) Text("${if (ev.coins > 0) "+" else ""}${ev.coins} 🪙", color = RColors.Gold, fontSize = 12.sp)
                    }
                }
                if (day != null && day.incomplete.isNotEmpty()) { Spacer(Modifier.height(6.dp)); Sub("Sin completar: " + day.incomplete.joinToString { it.name }) }
                Spacer(Modifier.height(10.dp))
                OutlinedTextField(note, { note = it.take(500) }, label = { Text("Nota del día") }, modifier = Modifier.fillMaxWidth(), colors = fieldColors())
                Spacer(Modifier.height(8.dp))
                SmallButton("Guardar nota") { RitualStore.act(widgets = false) { it.setNote(sel, note) } }
            }
        }
    }
}
