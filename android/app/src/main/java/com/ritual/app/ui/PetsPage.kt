package com.ritual.app.ui

import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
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
import com.ritual.app.engine.Evolution
import com.ritual.app.model.*

@Composable
fun PetsPage(snap: Snap, onBack: () -> Unit, onChest: () -> Unit, onEvolve: (Evolution) -> Unit) {
    val s = snap.s
    val e = remember(snap.rev) { Engine(s) }
    var tab by remember { mutableStateOf("eggs") }
    PageScaffold("Mascotas", onBack) {
        item {
            SegmentedTabs(listOf("eggs" to "Huevos", "pets" to "Mascotas", "album" to "Álbum"), tab, { tab = it })
        }
        if (s.petSystem.chests.isNotEmpty()) item {
            Glass(onClick = onChest) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                    ChestSprite(s.petSystem.chests.first().look, 56.dp)
                    Column { Title("Tienes ${s.petSystem.chests.size} cofre(s) sin abrir"); Sub("Toca para abrir") }
                }
            }
        }
        when (tab) {
            "eggs" -> {
                item { Sub("Incubadora: ${s.petSystem.activeEggIds.size}/${s.petSystem.incubatorSlots} plazas. Los huevos avanzan 1 día cada vez que cumples tu meta diaria.") }
                if (s.petSystem.eggs.isEmpty()) item { Empty("🥚", "No tienes huevos.\nConsíguelos con rachas, logros, cofres semanales o en la Tienda.") }
                items(s.petSystem.eggs, key = { it.id }) { egg ->
                    val sp = SPECIES[egg.species]
                    val active = egg.id in s.petSystem.activeEggIds
                    Glass {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                            PetSprite(egg.species, Sprites.loopRow(e.eggStage(egg)), 84.dp)
                            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text("Huevo de ${sp?.name}", color = RColors.Text, fontWeight = FontWeight.Bold)
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Tag(rarityOf(egg.rarity).name, Color(rarityOf(egg.rarity).color))
                                    Tag(if (active) "Incubando" else "En reposo", if (active) RColors.Ok else RColors.Muted)
                                }
                                XpBar(egg.progress.toFloat() / e.eggGoal(egg))
                                Sub("${egg.progress} / ${e.eggGoal(egg)} días · ${sp?.powerText}")
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    GhostButton(if (active) "Quitar" else "Incubar") { RitualStore.act { it.toggleIncubating(egg.id) } }
                                    if (e.eggReady(egg)) SmallButton(if (e.eggStage(egg) == 3) "Eclosionar 🐣" else "Evolucionar ✨") {
                                        RitualStore.act { it.evolveEgg(egg.id) }?.let(onEvolve)
                                    }
                                }
                            }
                        }
                    }
                }
            }
            "pets" -> {
                if (s.petSystem.pets.isEmpty()) item { Empty("🐾", "Aún no ha eclosionado ninguna mascota.") }
                items(s.petSystem.pets, key = { it.id }) { p ->
                    val sp = SPECIES[p.species]
                    val st = e.petStage(p)
                    val isCompanion = p.id == s.petSystem.companionId
                    Glass {
                        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
                            PetSprite(p.species, Sprites.loopRow(st), 84.dp)
                            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                                Text(sp?.name ?: p.species, color = RColors.Text, fontWeight = FontWeight.Bold)
                                Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) {
                                    Tag(rarityOf(p.rarity).name, Color(rarityOf(p.rarity).color))
                                    Tag("Etapa $st/8 · ${STAGE_NAMES[st - 1]}")
                                    if (isCompanion) Tag("Compañera", RColors.Gold, filled = true)
                                }
                                if (st < 8) XpBar(((p.growth - GROWTH[st - 4]).toFloat() / (GROWTH[st - 3] - GROWTH[st - 4])).coerceIn(0f, 1f))
                                Sub(sp?.powerText ?: "")
                                Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    if (!isCompanion) GhostButton("Hacer compañera") { RitualStore.act { it.setCompanion(p.id) } }
                                    if (e.petReady(p)) SmallButton("Evolucionar ✨") { RitualStore.act { it.evolvePet(p.id) }?.let(onEvolve) }
                                }
                            }
                        }
                    }
                }
            }
            else -> {
                item { Sub("Completa cada rareza del álbum para ganar un título y un cofre de la rareza siguiente.") }
                RARITY_ORDER.forEach { r ->
                    val list = speciesIn(r)
                    val total = ALBUM_TOTALS[r] ?: list.size
                    val have = list.count { s.petSystem.collected[it.id] == true }
                    item(key = "alb-$r") {
                        Glass {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Text(rarityOf(r).name, color = Color(rarityOf(r).color), fontWeight = FontWeight.Bold, modifier = Modifier.weight(1f))
                                Sub("$have / $total" + if (s.petSystem.collectionRewards[r] == true) " ✓" else "")
                            }
                            Spacer(Modifier.height(8.dp))
                            list.chunked(4).forEach { row ->
                                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp)) {
                                    row.forEach { sp ->
                                        val got = s.petSystem.collected[sp.id] == true
                                        Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally) {
                                            PetSprite(sp.id, 7, 64.dp, silhouette = !got, animate = got)
                                            Text(if (got) sp.name else "???", color = if (got) RColors.Text else RColors.Faint, fontSize = 11.sp, maxLines = 1)
                                        }
                                    }
                                    repeat(4 - row.size) { Spacer(Modifier.weight(1f)) }
                                }
                            }
                            val w = ALBUM_REWARDS[r]
                            if (w != null) Sub("Premio: título «${w.title}»" + (w.chest?.let { " + cofre ${rarityOf(it).name.lowercase()}" } ?: ""))
                        }
                    }
                }
            }
        }
    }
}

/** Página a pantalla completa con botón de volver. */
@Composable
fun PageScaffold(title: String, onBack: () -> Unit, content: androidx.compose.foundation.lazy.LazyListScope.() -> Unit) {
    androidx.activity.compose.BackHandler(onBack = onBack)
    Column(Modifier.fillMaxSize().statusBarsPadding()) {
        Row(Modifier.fillMaxWidth().padding(8.dp, 6.dp), verticalAlignment = Alignment.CenterVertically) {
            Text("←", color = RColors.Text, fontSize = 24.sp, modifier = Modifier.clickableNoRipple(onBack).padding(horizontal = 12.dp, vertical = 6.dp))
            Text(title, color = RColors.Text, style = androidx.compose.material3.MaterialTheme.typography.titleLarge)
        }
        LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp, 4.dp, 16.dp, 40.dp), verticalArrangement = Arrangement.spacedBy(12.dp), content = content)
    }
}
