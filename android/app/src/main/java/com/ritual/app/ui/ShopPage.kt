package com.ritual.app.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.items
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ritual.app.data.RitualStore
import com.ritual.app.data.Snap
import com.ritual.app.engine.Engine
import com.ritual.app.model.*

@Composable
private fun ShopCard(title: String, price: Int?, tags: List<Triple<String, Color, Boolean>>, desc: String = "", locked: Boolean = false, action: @Composable () -> Unit = {}) {
    Glass(Modifier.then(if (locked) Modifier else Modifier)) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Text(title, color = if (locked) RColors.Muted else RColors.Text, fontWeight = FontWeight.Bold, fontSize = 16.sp, modifier = Modifier.weight(1f))
            if (price != null) Text(if (price == 0) "Gratis" else "$price 🪙", color = RColors.Gold, fontWeight = FontWeight.Bold)
        }
        if (tags.isNotEmpty()) { Spacer(Modifier.height(4.dp)); Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) { tags.forEach { Tag(it.first, it.second, it.third) } } }
        if (desc.isNotEmpty()) { Spacer(Modifier.height(6.dp)); Sub(desc) }
        Spacer(Modifier.height(8.dp))
        action()
    }
}

@Composable
fun ShopPage(snap: Snap, onBack: () -> Unit) {
    val s = snap.s
    val e = remember(snap.rev) { Engine(s) }
    var tab by remember { mutableStateOf("titles") }
    var msg by remember { mutableStateOf<String?>(null) }
    var newItem by remember { mutableStateOf(false) }

    PageScaffold("Tienda · 🪙 ${s.coins}", onBack) {
        item { SegmentedTabs(listOf("titles" to "Títulos", "frames" to "Marcos", "upgrades" to "Mejoras", "mine" to "Tuyas"), tab, { tab = it }) }
        when (tab) {
            "titles" -> {
                item { Title("Títulos de rango") }
                items(RANGE_TITLES, key = { "r" + it.name }) { t ->
                    val owned = t.name in s.purchasedTitles
                    val ok = t.unlocked(s)
                    ShopCard(
                        "Rango ${t.rank} · ${t.name}", t.price, listOf(Triple(if (owned) "Poseído" else if (ok) "Disponible" else "🔒 Requisitos pendientes", if (owned) RColors.Ok else if (ok) RColors.Gold else RColors.Muted, false), Triple("${t.xp} XP · nivel ${t.level}", RColors.Muted, false)),
                        t.description + (t.extra?.let { "\n$it" } ?: ""), locked = !ok && !owned,
                    ) { if (!owned) SmallButton(if (t.price == 0) "Reclamar gratis" else "Comprar", enabled = ok) { msg = RitualStore.act { it.buyTitle(t.name) } } }
                }
                item { Title("Títulos especiales") }
                items(SPECIAL_TITLES, key = { "s" + it.name }) { t ->
                    val owned = t.name in s.purchasedTitles
                    val ok = t.check(s) || s.qualifiedTitles[t.name] == true
                    ShopCard(t.name, t.price, listOf(Triple(if (owned) "Poseído" else if (ok) "Disponible" else "🔒 Pendiente", if (owned) RColors.Ok else if (ok) RColors.Gold else RColors.Muted, false)), t.req, locked = !ok && !owned) {
                        if (!owned) SmallButton("Comprar", enabled = ok) { msg = RitualStore.act { it.buyTitle(t.name) } }
                    }
                }
            }
            "frames" -> {
                item { Title("Marcos de avatar") }
                items(AVATAR_FRAMES, key = { it.name }) { f ->
                    val owned = f.name in s.purchasedFrames
                    val ok = f.check(s)
                    ShopCard(
                        if (owned || ok) f.name else "Marco secreto", f.price,
                        listOf(Triple(if (owned) "En colección" else if (ok) "Revelado" else "🔒 Secreto", if (owned) RColors.Ok else if (ok) RColors.Gold else RColors.Muted, false)),
                        if (owned || ok) f.req else "Pista: ${f.hint}", locked = !ok && !owned,
                    ) { if (!owned && ok) SmallButton("Comprar") { msg = RitualStore.act { it.buyFrame(f.name) } } }
                }
            }
            "upgrades" -> {
                item { Title("Mejoras permanentes") }
                item {
                    ShopCard("Tercer espacio para títulos", 60, listOf(Triple(if (s.extraTitleSlot) "Desbloqueado" else "Compra única", if (s.extraTitleSlot) RColors.Ok else RColors.Muted, false))) {
                        if (!s.extraTitleSlot) SmallButton("Comprar") { msg = RitualStore.act { it.buySlot() } }
                    }
                }
                item {
                    val on = s.petSystem.incubatorSlots > 1
                    ShopCard("Segunda plaza de incubación", 60, listOf(Triple(if (on) "Desbloqueado" else "Incuba 2 huevos a la vez", if (on) RColors.Ok else RColors.Muted, false))) {
                        if (!on) SmallButton("Comprar") { msg = RitualStore.act { it.buyIncubator() } }
                    }
                }
                item { Title("Huevos") }
                item {
                    val bought = s.eggPurchases[com.ritual.app.engine.periodKey("week")] == true
                    ShopCard("🥚 Huevo común", EGG_SHOP_PRICE, listOf(Triple(if (bought) "Ya compraste uno esta semana" else "1 por semana", RColors.Muted, false)), "Se incuba en 20 días con meta cumplida. Los demás huevos solo se ganan con constancia.") {
                        SmallButton("Comprar", enabled = !bought) { msg = RitualStore.act { it.buyEgg() } }
                    }
                }
                item { Title("Objetos de apoyo") }
                item {
                    ShopCard("🛡️ Recuperación de racha", 7, listOf(Triple("En inventario: ${e.recoveryOwned()}/2", RColors.Muted, false), Triple("Esta semana: ${e.recoveryBoughtThisWeek()}/2", RColors.Muted, false)), "Si al cerrar el día no cumples tu meta, se consume sola y protege tu racha.") {
                        SmallButton("Comprar", enabled = e.recoveryOwned() < 2 && e.recoveryBoughtThisWeek() < 2) { msg = RitualStore.act { it.buyRecovery() } }
                    }
                }
            }
            else -> {
                item { Title("Tus recompensas"); Sub("Crea premios para ti (ej. «una hora de juego») y cómpralos con lo que ganes.") }
                item { PrimaryButton("＋ Crear artículo", Modifier.fillMaxWidth()) { newItem = true } }
                val items = s.shopItems.filter { !it.deleted }
                if (items.isEmpty()) item { Empty("🎁", "Aún no has creado artículos.") }
                items(items, key = { it.id }) { i ->
                    val left = i.limit?.let { maxOf(0, it - i.purchasedCount) }
                    ShopCard(i.name, i.price, listOf(Triple(if (left == null) "Ilimitado" else "$left disponibles", RColors.Muted, false)), i.description) {
                        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                            SmallButton("Comprar", enabled = left != 0) { msg = RitualStore.act { it.buyShopItem(i.id) } }
                            GhostButton("Retirar") { RitualStore.act { it.removeShopItem(i.id) } }
                        }
                    }
                }
            }
        }
    }
    msg?.let { InfoDialog("Tienda", it) { msg = null } }
    if (newItem) ItemSheet { newItem = false }
}

@Composable
private fun ItemSheet(onDismiss: () -> Unit) {
    var name by remember { mutableStateOf("") }
    var desc by remember { mutableStateOf("") }
    var price by remember { mutableIntStateOf(10) }
    var limited by remember { mutableStateOf(false) }
    var limit by remember { mutableIntStateOf(1) }
    Sheet(onDismiss) {
        Text("Nuevo artículo", color = RColors.Text, style = androidx.compose.material3.MaterialTheme.typography.titleLarge)
        OutlinedTextField(name, { name = it.take(60) }, label = { Text("Nombre") }, singleLine = true, modifier = Modifier.fillMaxWidth(), colors = fieldColors())
        OutlinedTextField(desc, { desc = it.take(120) }, label = { Text("Descripción (opcional)") }, modifier = Modifier.fillMaxWidth(), colors = fieldColors())
        Sub("Precio en monedas"); Stepper(price, 1, 500, 1) { price = it }
        Row(verticalAlignment = Alignment.CenterVertically) { Text("Cantidad limitada", color = RColors.Text, modifier = Modifier.weight(1f)); androidx.compose.material3.Switch(limited, { limited = it }) }
        if (limited) Stepper(limit, 1, 99) { limit = it }
        PrimaryButton("Crear", Modifier.fillMaxWidth(), enabled = name.isNotBlank()) { RitualStore.act { it.addShopItem(name, price, desc, if (limited) limit else null) }; onDismiss() }
    }
}
