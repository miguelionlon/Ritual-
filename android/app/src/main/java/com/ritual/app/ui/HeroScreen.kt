package com.ritual.app.ui

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.ritual.app.data.RitualStore
import com.ritual.app.data.Snap
import com.ritual.app.engine.Engine
import com.ritual.app.engine.Evolution
import com.ritual.app.model.*

enum class Page { Pets, Shop, Collection, Inventory, Settings, Profile }

@Composable
fun Avatar(s: GameState, size: androidx.compose.ui.unit.Dp) {
    val frame = AVATAR_FRAMES.firstOrNull { it.name == s.equippedFrame }
    val ring = frame?.colors
    Box(
        Modifier.size(size).clip(CircleShape).background(Color.White.copy(alpha = 0.07f))
            .border(if (ring != null) 4.dp else 2.dp, if (ring != null) Brush.linearGradient(listOf(Color(ring.first), Color(ring.second))) else Brush.linearGradient(listOf(RColors.Line, RColors.Line)), CircleShape),
        contentAlignment = Alignment.Center,
    ) { Text(s.profile.avatar, fontSize = (size.value * 0.5f).sp) }
}

@Composable
fun HeroScreen(snap: Snap, open: (Page) -> Unit, onChest: () -> Unit, onEvolve: (Evolution) -> Unit) {
    val s = snap.s
    val e = remember(snap.rev) { Engine(s) }
    val lv = levelOf(s.totalXp)
    val rank = activeRank(s)
    val inLevel = if (lv >= MAX_LEVEL) 1f else (s.totalXp % XP_PER_LEVEL) / XP_PER_LEVEL.toFloat()

    LazyColumn(Modifier.fillMaxSize(), contentPadding = PaddingValues(16.dp, 8.dp, 16.dp, 110.dp), verticalArrangement = Arrangement.spacedBy(12.dp)) {
        item {
            Glass(onClick = { open(Page.Profile) }) {
                Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
                    Avatar(s, 72.dp)
                    Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(3.dp)) {
                        Text(s.profile.name, color = RColors.Text, style = MaterialTheme.typography.titleLarge)
                        Sub("Nivel $lv · Rango ${rank.rank} · ${rank.name}")
                        if (s.profile.description.isNotBlank()) Sub(s.profile.description)
                    }
                    Tag("🪙 ${s.coins}", RColors.Gold)
                }
                Spacer(Modifier.height(10.dp))
                XpBar(inLevel)
                Spacer(Modifier.height(4.dp))
                Sub(if (lv >= MAX_LEVEL) "Nivel máximo · ${s.totalXp} XP" else "${s.totalXp % XP_PER_LEVEL} / $XP_PER_LEVEL XP para el nivel ${lv + 1}")
                if (s.equippedTitles.isNotEmpty()) {
                    Spacer(Modifier.height(8.dp))
                    Row(horizontalArrangement = Arrangement.spacedBy(6.dp)) { s.equippedTitles.forEach { Tag("🏷️ $it", RColors.Accent2) } }
                }
            }
        }
        item { PetShowcase(s, e, onChest, onEvolve) { open(Page.Pets) } }
        item {
            val tiles = listOf(
                Triple("🐾", "Mascotas", Page.Pets), Triple("🛒", "Tienda", Page.Shop),
                Triple("🏅", "Colección", Page.Collection), Triple("🎒", "Inventario", Page.Inventory),
            )
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                tiles.chunked(2).forEach { row ->
                    Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                        row.forEach { (ico, label, page) ->
                            Glass(Modifier.weight(1f), onClick = { open(page) }) {
                                Column(Modifier.fillMaxWidth(), horizontalAlignment = Alignment.CenterHorizontally) {
                                    Text(ico, fontSize = 28.sp)
                                    Text(label, color = RColors.Text, fontWeight = FontWeight.Bold)
                                    Sub(when (page) {
                                        Page.Pets -> "${s.petSystem.pets.size} · ${s.petSystem.eggs.size} 🥚"
                                        Page.Shop -> "Títulos, mejoras"
                                        Page.Collection -> "Títulos y logros"
                                        else -> "${s.inventory.count { it.redeemedAt == null }} artículos"
                                    })
                                }
                            }
                        }
                    }
                }
            }
        }
        item {
            Glass(onClick = { open(Page.Collection) }) {
                Row { Title("Logros", Modifier.weight(1f)); Text("Ver todos", color = RColors.Accent2, fontWeight = FontWeight.Bold, fontSize = 13.sp) }
                Spacer(Modifier.height(8.dp))
                Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceEvenly) {
                    ACHIEVEMENTS.take(4).forEach { a ->
                        val on = a.check(s)
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text(a.icon, fontSize = 30.sp, modifier = Modifier.then(if (on) Modifier else Modifier.background(Color.Transparent)), color = if (on) Color.Unspecified else Color.Unspecified.copy(alpha = 0.3f))
                            Sub(a.name)
                        }
                    }
                }
            }
        }
        item { GhostButton("⚙️ Ajustes", Modifier.fillMaxWidth()) { open(Page.Settings) } }
    }
}

@Composable
private fun PetShowcase(s: GameState, e: Engine, onChest: () -> Unit, onEvolve: (Evolution) -> Unit, openPets: () -> Unit) {
    val pet = e.companion()
    val egg = s.petSystem.eggs.firstOrNull { it.id in s.petSystem.activeEggIds }
    Glass(onClick = openPets) {
        Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
            when {
                pet != null -> PetSprite(pet.species, Sprites.loopRow(e.petStage(pet)), 104.dp)
                egg != null -> PetSprite(egg.species, Sprites.loopRow(e.eggStage(egg)), 104.dp)
                else -> Box(Modifier.size(104.dp), contentAlignment = Alignment.Center) { Text("🥚", fontSize = 44.sp) }
            }
            Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                when {
                    pet != null -> {
                        val sp = SPECIES.getValue(pet.species)
                        val st = e.petStage(pet)
                        Text("${sp.name} · Etapa $st/8 · ${STAGE_NAMES[st - 1]}", color = RColors.Text, style = MaterialTheme.typography.titleMedium)
                        Sub("Compañera: ${sp.powerText}")
                        if (st < 8) {
                            val lo = GROWTH[st - 4]; val hi = GROWTH[st - 3]
                            XpBar(((pet.growth - lo).toFloat() / (hi - lo)).coerceIn(0f, 1f))
                            Sub("Día ${pet.growth} de $hi para la siguiente etapa")
                        }
                        if (e.petReady(pet)) SmallButton("Evolucionar ✨") { RitualStore.act { it.evolvePet(pet.id) }?.let(onEvolve) }
                    }
                    egg != null -> {
                        val sp = SPECIES[egg.species]
                        Text("Huevo de ${sp?.name} · ${rarityOf(egg.rarity).name}", color = RColors.Text, style = MaterialTheme.typography.titleMedium)
                        Sub(if (e.eggReady(egg)) "¡Listo para avanzar!" else "Cumple tu meta diaria para incubarlo.")
                        XpBar(egg.progress.toFloat() / e.eggGoal(egg))
                        Sub("${egg.progress} / ${e.eggGoal(egg)} días")
                        if (e.eggReady(egg)) SmallButton(if (e.eggStage(egg) == 3) "Eclosionar 🐣" else "Evolucionar ✨") { RitualStore.act { it.evolveEgg(egg.id) }?.let(onEvolve) }
                    }
                    s.petSystem.chests.isNotEmpty() -> {
                        Text("Tienes un cofre sin abrir", color = RColors.Text, style = MaterialTheme.typography.titleMedium)
                        SmallButton("Abrir cofre 🎁", onClick = onChest)
                    }
                    else -> { Text("Sin mascota todavía", color = RColors.Text, style = MaterialTheme.typography.titleMedium); Sub("Consigue huevos con rachas, logros y cofres semanales.") }
                }
            }
        }
    }
}
