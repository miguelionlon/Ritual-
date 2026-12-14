package com.ritual.app.ui

import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import com.ritual.app.data.RitualStore
import com.ritual.app.engine.Evolution
import com.ritual.app.model.*
import kotlinx.coroutines.delay

@Composable
private fun Card(content: @Composable ColumnScope.() -> Unit) {
    val shape = RoundedCornerShape(24.dp)
    Column(
        Modifier.fillMaxWidth().clip(shape).background(RColors.GlassStrong).border(1.dp, RColors.Line, shape).padding(22.dp),
        horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(10.dp), content = content,
    )
}

@Composable
fun LevelUpDialog(level: Int, rank: String, onClose: () -> Unit) {
    Dialog(onClose) {
        Card {
            Text("¡SUBISTE DE NIVEL!", color = RColors.Accent2, fontWeight = FontWeight.Bold, fontSize = 13.sp)
            Text("$level", color = RColors.Gold, fontSize = 64.sp, fontWeight = FontWeight.Bold)
            Sub("Nivel $level · Rango $rank. ¡Tu constancia te hace más fuerte!", align = TextAlign.Center)
            PrimaryButton("¡A seguir!", Modifier.fillMaxWidth(), onClick = onClose)
        }
    }
}

@Composable
fun RevealDialog(n: Notice.Reveal, onClose: () -> Unit) {
    Dialog(onClose) {
        Card {
            Text(n.title, color = RColors.Text, style = MaterialTheme.typography.titleLarge, textAlign = TextAlign.Center)
            if (n.species != null) {
                PetSprite(n.species, 0, 150.dp)
                Text(rarityOf(n.rarity).name, color = Color(rarityOf(n.rarity).color), fontWeight = FontWeight.Bold)
            } else ChestSprite("comun", 100.dp)
            Sub(n.text, align = TextAlign.Center)
            PrimaryButton("¡Genial!", Modifier.fillMaxWidth(), onClick = onClose)
        }
    }
}

@Composable
fun StreakEggDialog(snap: com.ritual.app.data.Snap, onClose: () -> Unit) {
    val sel = snap.s.petSystem.selectedReward
    var msg by remember { mutableStateOf<String?>(null) }
    Dialog(onClose) {
        Card {
            Text("🔥 ¡Hito de racha!", color = RColors.Text, style = MaterialTheme.typography.titleLarge)
            Sub(
                "¡Racha de ${sel?.streak ?: snap.s.streak} días! Elige un huevo ${rarityOf(sel?.rarity).name} o +3 puntos para un huevo que estés incubando.",
                align = TextAlign.Center,
            )
            PrimaryButton("Recibir huevo ${rarityOf(sel?.rarity).name}", Modifier.fillMaxWidth()) { RitualStore.act { it.claimStreakEgg() }; onClose() }
            GhostButton("+3 de incubación", Modifier.fillMaxWidth()) {
                val ok = RitualStore.act { it.claimStreakBoost() }
                if (ok) onClose() else msg = "No hay un huevo incubándose: elige primero uno en Mascotas."
            }
            msg?.let { Text(it, color = RColors.Danger, fontSize = 13.sp, textAlign = TextAlign.Center) }
        }
    }
}

/** Animación de evolución: bucle → destello → transición → nueva etapa. */
@Composable
fun EvolveDialog(ev: Evolution, onClose: () -> Unit) {
    val sp = SPECIES[ev.species]
    var phase by remember { mutableIntStateOf(0) } // 0 bucle, 1 transición, 2 resultado
    val flash = remember { Animatable(0f) }
    LaunchedEffect(Unit) {
        delay(700)
        flash.snapTo(0f); flash.animateTo(1f, tween(250)); phase = 1
        flash.animateTo(0f, tween(500))
    }
    Dialog({ if (phase == 2) onClose() }) {
        Card {
            Text(
                when { phase < 2 -> if (ev.from == 3) "¡Está eclosionando!" else "¡Está evolucionando!"; ev.to == 4 -> "¡Nació ${sp?.name}!"; else -> "¡${sp?.name} evolucionó!" },
                color = RColors.Text, style = MaterialTheme.typography.titleLarge, textAlign = TextAlign.Center,
            )
            Box(Modifier.size(200.dp), contentAlignment = Alignment.Center) {
                when (phase) {
                    0 -> PetSprite(ev.species, Sprites.loopRow(ev.from), 192.dp)
                    1 -> PetSprite(ev.species, Sprites.transitionRow(ev.from), 192.dp, once = true, onEnd = { phase = 2 })
                    else -> PetSprite(ev.species, Sprites.loopRow(ev.to), 192.dp)
                }
                Box(Modifier.fillMaxSize().alpha(flash.value).background(Color.White.copy(alpha = 0.8f), RoundedCornerShape(100.dp)))
            }
            if (phase == 2) {
                Text("Etapa ${ev.to} de 8 · ${STAGE_NAMES[ev.to - 1]}", color = RColors.Gold, fontWeight = FontWeight.Bold)
                Sub(if (ev.to == 8) "¡Alcanzó su forma final!" else "Sigue cumpliendo tu meta diaria para que siga creciendo.", align = TextAlign.Center)
                PrimaryButton("¡Genial!", Modifier.fillMaxWidth(), onClick = onClose)
            } else Text("…", color = RColors.Muted)
        }
    }
}

/** Abre el primer cofre: toca para abrir, animación y huevo resultante. */
@Composable
fun ChestDialog(look: String, welcome: Boolean, onClose: () -> Unit) {
    var stage by remember { mutableIntStateOf(0) } // 0 cerrado, 1 abriendo, 2 resultado
    var egg by remember { mutableStateOf<Egg?>(null) }
    Dialog({ if (stage != 1) onClose() }) {
        Card {
            Text(
                when (stage) { 2 -> "¡Te salió un huevo!"; else -> if (welcome) "🎁 Cofre de bienvenida" else "🎁 Cofre ${rarityOf(look).name.lowercase()}" },
                color = RColors.Text, style = MaterialTheme.typography.titleLarge, textAlign = TextAlign.Center,
            )
            when (stage) {
                0 -> ChestSprite(look, 190.dp, modifier = Modifier.clickableNoRipple { stage = 1; egg = RitualStore.act { it.openChest() } })
                1 -> ChestSprite(look, 190.dp, open = true, onEnd = { stage = 2 })
                else -> egg?.let { e ->
                    PetSprite(e.species, 0, 170.dp)
                    Text("${rarityOf(e.rarity).name} · ${SPECIES[e.species]?.name}", color = Color(rarityOf(e.rarity).color), fontWeight = FontWeight.Bold)
                    Sub("Incúbalo: nace en ${e.goal} días con tu meta cumplida. Poder: ${SPECIES[e.species]?.powerText}.", align = TextAlign.Center)
                }
            }
            if (stage == 0) Sub(if (welcome) "Dentro está el huevo de una mascota: puede salir común… ¡o hasta mítica! Toca el cofre." else "Toca el cofre para abrirlo.", align = TextAlign.Center)
            if (stage == 2) PrimaryButton("¡A incubar!", Modifier.fillMaxWidth(), onClick = onClose)
        }
    }
}
