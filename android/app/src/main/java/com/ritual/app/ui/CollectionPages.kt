package com.ritual.app.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ritual.app.data.RitualStore
import com.ritual.app.data.Snap
import com.ritual.app.engine.Engine
import com.ritual.app.model.*

@Composable
fun CollectionPage(snap: Snap, onBack: () -> Unit) {
    val s = snap.s
    val e = remember(snap.rev) { Engine(s) }
    var tab by remember { mutableStateOf("titles") }
    var msg by remember { mutableStateOf<String?>(null) }
    PageScaffold("Colección", onBack) {
        item { SegmentedTabs(listOf("titles" to "Títulos", "frames" to "Marcos", "ach" to "Logros"), tab, { tab = it }) }
        when (tab) {
            "titles" -> {
                item { Sub("Equipados ${s.equippedTitles.size}/${e.equipTitleSlots()}. Cambiarlos es gratis.") }
                items(s.purchasedTitles, key = { it }) { t ->
                    val on = t in s.equippedTitles
                    Glass {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text("🏷️ $t", color = RColors.Text, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                            if (on) GhostButton("Quitar") { RitualStore.act { it.toggleTitle(t) } }
                            else SmallButton("Equipar") { msg = RitualStore.act { it.toggleTitle(t) } }
                        }
                    }
                }
            }
            "frames" -> {
                item { Sub("Los marcos se compran en la Tienda cuando se revelan.") }
                item {
                    Glass {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text("Sin marco", color = RColors.Text, modifier = Modifier.weight(1f))
                            if (s.equippedFrame.isEmpty()) Tag("Equipado", RColors.Ok) else SmallButton("Equipar") { RitualStore.act { it.equipFrame("") } }
                        }
                    }
                }
                items(s.purchasedFrames, key = { it }) { name ->
                    Glass {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text("🖼️ $name", color = RColors.Text, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                            if (s.equippedFrame == name) Tag("Equipado", RColors.Ok) else SmallButton("Equipar") { RitualStore.act { it.equipFrame(name) } }
                        }
                    }
                }
            }
            else -> {
                item { Title("Logros") }
                items(ACHIEVEMENTS, key = { it.name }) { a ->
                    val on = a.check(s)
                    Glass {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                            Text(a.icon, fontSize = 30.sp)
                            Column(Modifier.weight(1f)) { Text(a.name, color = if (on) RColors.Text else RColors.Muted, fontWeight = FontWeight.Bold); Sub(a.req) }
                            Tag(if (on) "Conseguido" else "Pendiente", if (on) RColors.Ok else RColors.Muted)
                        }
                    }
                }
                item { Title("Maestría por categoría") }
                items(CATEGORIES, key = { "c$it" }) { cat ->
                    val n = s.catCount[cat] ?: 0
                    val tier = s.catTiers[cat] ?: -1
                    val next = CAT_TIERS.getOrNull(tier + 1)
                    Glass {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Text("${CAT_ICONS[cat]} $cat", color = RColors.Text, fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                            Text(CAT_TIERS.take(tier + 1).joinToString("") { it.icon }.ifEmpty { "—" }, fontSize = 18.sp)
                        }
                        Spacer(Modifier.height(6.dp))
                        if (next != null) { XpBar((n.toFloat() / next.n).coerceAtMost(1f)); Sub("$n / ${next.n} para ${next.name}: ${next.reward}") }
                        else Sub("$n completados · ¡Oro conseguido!")
                    }
                }
            }
        }
    }
    msg?.let { InfoDialog("Colección", it) { msg = null } }
}

@Composable
fun InventoryPage(snap: Snap, onBack: () -> Unit) {
    val s = snap.s
    PageScaffold("Inventario", onBack) {
        val groups = s.inventory.groupBy { it.itemId }
        if (groups.isEmpty()) item { Empty("🎒", "Tu inventario está vacío.\nCompra recompensas en la Tienda.") }
        items(groups.values.toList(), key = { it[0].itemId }) { units ->
            val avail = units.filter { it.redeemedAt == null }
            val recovery = units[0].itemId == "streak-recovery"
            Glass {
                Text("${if (recovery) "🛡️" else "🎁"} ${units[0].name} × ${avail.size}", color = RColors.Text, fontWeight = FontWeight.Bold)
                Sub("${units.size} comprados · ${units.size - avail.size} usados")
                if (recovery) Sub("Se usa automáticamente al fallar la meta diaria.")
                else if (avail.isNotEmpty()) { Spacer(Modifier.height(8.dp)); SmallButton("Canjear uno") { RitualStore.act { it.redeem(avail[0].id) } } }
            }
        }
    }
}
