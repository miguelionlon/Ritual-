package com.ritual.app.widget

import android.content.Context
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.*
import androidx.glance.appwidget.*
import androidx.glance.action.clickable
import androidx.glance.unit.ColorProvider
import androidx.glance.appwidget.action.actionStartActivity
import androidx.glance.layout.*
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import com.ritual.app.MainActivity
import com.ritual.app.data.RitualStore
import com.ritual.app.model.SPECIES
import com.ritual.app.ui.Sprites

class PetWidget : GlanceAppWidget() {
    override suspend fun provideGlance(context: Context, id: GlanceId) {
        RitualStore.init(context)
        RitualStore.ensureToday()
        data class Info(val species: String, val stage: Int, val label: String, val streak: Int)
        val info = RitualStore.read { e ->
            val c = e.companion()
            if (c != null) Info(c.species, c.stage, "${SPECIES[c.species]?.name ?: "Mascota"} · #${c.number}", e.s.streak) else Info("", 0, "Sin mascota", e.s.streak)
        }
        val bmp = if (info.species.isNotEmpty()) Sprites.frame(context, info.species, Sprites.loopRow(info.stage), 0, 6) else null
        provideContent {
            Column(
                GlanceModifier.fillMaxSize().background(Color(0xFF1E1113)).cornerRadius(20.dp).padding(8.dp).clickable(actionStartActivity(android.content.Intent(context, MainActivity::class.java))),
                horizontalAlignment = Alignment.CenterHorizontally, verticalAlignment = Alignment.CenterVertically,
            ) {
                if (bmp != null) Image(ImageProvider(bmp), null, GlanceModifier.defaultWeight().fillMaxWidth())
                else Text("🥚", style = TextStyle(fontSize = 40.sp))
                Text(info.label, maxLines = 1, style = TextStyle(color = ColorProvider(Color(0xFFF7ECE3)), fontWeight = FontWeight.Bold, fontSize = 13.sp))
                Text("🔥 ${info.streak}", style = TextStyle(color = ColorProvider(Color(0xFFF3C77F)), fontSize = 12.sp))
            }
        }
    }
}

class PetWidgetReceiver : GlanceAppWidgetReceiver() {
    override val glanceAppWidget: GlanceAppWidget = PetWidget()
}
