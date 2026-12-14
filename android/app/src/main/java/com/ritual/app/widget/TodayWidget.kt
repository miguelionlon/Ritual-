package com.ritual.app.widget

import android.content.Context
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.*
import androidx.glance.action.ActionParameters
import androidx.glance.action.actionParametersOf
import androidx.glance.action.clickable
import androidx.glance.appwidget.*
import androidx.glance.action.clickable
import androidx.glance.unit.ColorProvider
import androidx.glance.appwidget.action.ActionCallback
import androidx.glance.appwidget.action.actionRunCallback
import androidx.glance.appwidget.lazy.LazyColumn
import androidx.glance.appwidget.lazy.items
import androidx.glance.layout.*
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import com.ritual.app.MainActivity
import com.ritual.app.data.RitualStore

private val BG = Color(0xFF1E1113)
private val TXT = Color(0xFFF7ECE3)
private val MUTED = Color(0xFFC2ACA2)
private val ACCENT = Color(0xFFEF554F)
private val OK = Color(0xFF7AD69A)
private val HID = ActionParameters.Key<String>("hid")

private data class Row(val id: String, val name: String, val done: Boolean, val n: Int, val t: Int)
private data class Data(val done: Int, val goal: Int, val streak: Int, val met: Boolean, val rows: List<Row>)

class TodayWidget : GlanceAppWidget() {
    override val sizeMode = SizeMode.Responsive(setOf(DpSize(110.dp, 110.dp), DpSize(250.dp, 110.dp), DpSize(250.dp, 250.dp)))

    override suspend fun provideGlance(context: Context, id: GlanceId) {
        RitualStore.init(context)
        RitualStore.ensureToday()
        val d = RitualStore.read { e ->
            Data(e.dailyDoneCount(), e.dailyGoalCount(), e.s.streak, e.goalMet(), e.dailyHabits().map {
                val p = e.habitProgress(it); Row(it.id, it.name, p.done, p.n, p.t)
            })
        }
        provideContent { Content(context, d) }
    }

    @Composable
    private fun Content(context: Context, d: Data) {
        val tall = LocalSize.current.height >= 200.dp
        val wide = LocalSize.current.width >= 200.dp
        Column(
            GlanceModifier.fillMaxSize().background(BG).cornerRadius(20.dp).padding(12.dp).clickable(androidx.glance.appwidget.action.actionStartActivity(android.content.Intent(context, MainActivity::class.java))),
        ) {
            Row(GlanceModifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically) {
                Text(if (d.met) "✅ Meta cumplida" else "🌱 Hoy ${d.done}/${d.goal}", style = TextStyle(color = ColorProvider(TXT), fontWeight = FontWeight.Bold, fontSize = 15.sp), modifier = GlanceModifier.defaultWeight())
                Text("🔥 ${d.streak}", style = TextStyle(color = ColorProvider(if (d.streak > 0) ACCENT else MUTED), fontWeight = FontWeight.Bold, fontSize = 15.sp))
            }
            if (wide) {
                Spacer(GlanceModifier.height(6.dp))
                LazyColumn(GlanceModifier.fillMaxSize()) {
                    items(if (tall) d.rows else d.rows.take(3), itemId = { it.id.hashCode().toLong() }) { r ->
                        Row(GlanceModifier.fillMaxWidth().padding(vertical = 3.dp).clickable(actionRunCallback<ToggleAction>(actionParametersOf(HID to r.id))), verticalAlignment = Alignment.CenterVertically) {
                            Text(if (r.done) "☑" else "☐", style = TextStyle(color = ColorProvider(if (r.done) OK else MUTED), fontSize = 18.sp))
                            Spacer(GlanceModifier.width(8.dp))
                            Text(r.name + if (r.t > 1) "  ${r.n}/${r.t}" else "", maxLines = 1, style = TextStyle(color = ColorProvider(if (r.done) MUTED else TXT), fontSize = 14.sp))
                        }
                    }
                }
            }
        }
    }
}

class ToggleAction : ActionCallback {
    override suspend fun onAction(context: Context, glanceId: GlanceId, parameters: ActionParameters) {
        val id = parameters[HID] ?: return
        RitualStore.init(context)
        RitualStore.ensureToday()
        RitualStore.act { it.bump(id) }
    }
}

class TodayWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = TodayWidget()
}
