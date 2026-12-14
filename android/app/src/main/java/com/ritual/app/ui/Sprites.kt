package com.ritual.app.ui

import android.content.Context
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import androidx.compose.animation.core.Animatable
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.tween
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.layout.size
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.produceState
import androidx.compose.runtime.remember
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.ColorFilter
import androidx.compose.ui.graphics.FilterQuality
import androidx.compose.ui.graphics.ImageBitmap
import androidx.compose.ui.graphics.asImageBitmap
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.IntOffset
import androidx.compose.ui.unit.IntSize
import com.ritual.app.model.SPECIES
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext

/**
 * Las hojas de mascotas son de 512×960: 8 columnas × 15 filas de 64 px.
 * Fila 0–7 = bucle de cada etapa (1–8); fila 8–14 = transición de la etapa 1→2 … 7→8.
 */
object Sprites {
    const val CELL = 64
    private val cache = HashMap<String, Bitmap?>()

    fun bitmap(context: Context, path: String): Bitmap? = synchronized(cache) {
        cache.getOrPut(path) {
            runCatching { context.assets.open(path).use { BitmapFactory.decodeStream(it) } }.getOrNull()
        }
    }

    /** Un cuadro de la hoja de la especie, ya recortado (para los widgets). */
    fun frame(context: Context, speciesId: String, row: Int, col: Int, scale: Int = 4): Bitmap? {
        val sheet = bitmap(context, "pet/${SPECIES[speciesId]?.sheet ?: speciesId}.webp") ?: return null
        val c = Bitmap.createBitmap(sheet, col * CELL, row * CELL, CELL, CELL)
        return Bitmap.createScaledBitmap(c, CELL * scale, CELL * scale, false)
    }

    /** Fila de la hoja para una etapa (1–8). */
    fun loopRow(stage: Int) = (stage - 1).coerceIn(0, 7)
    fun transitionRow(from: Int) = (8 + from - 1).coerceIn(8, 14)
}

@Composable
private fun rememberAsset(path: String): ImageBitmap? {
    val ctx = LocalContext.current
    val bmp by produceState<ImageBitmap?>(null, path) {
        value = withContext(Dispatchers.IO) { Sprites.bitmap(ctx, path)?.asImageBitmap() }
    }
    return bmp
}

/** Mascota o huevo animado (8 cuadros). [once] reproduce la animación una sola vez. */
@Composable
fun PetSprite(
    speciesId: String,
    row: Int,
    size: Dp,
    modifier: Modifier = Modifier,
    once: Boolean = false,
    silhouette: Boolean = false,
    animate: Boolean = true,
    onEnd: () -> Unit = {},
) {
    val sp = SPECIES[speciesId]
    val image = rememberAsset("pet/${sp?.sheet ?: speciesId}.webp")
    val frame = remember { Animatable(0f) }
    if (once) {
        LaunchedEffect(row, speciesId) {
            frame.snapTo(0f)
            frame.animateTo(7.99f, tween(1400, easing = LinearEasing))
            onEnd()
        }
    }
    val infinite = rememberInfiniteTransition(label = "sprite")
    val loop by infinite.animateFloat(
        0f, 7.99f, infiniteRepeatable(tween(1120, easing = LinearEasing), RepeatMode.Restart), label = "frame",
    )
    val col = when {
        once -> frame.value.toInt()
        animate -> loop.toInt()
        else -> 0
    }.coerceIn(0, 7)
    val aura = Color(sp?.aura ?: 0xFFFFFFFF)
    Canvas(modifier.size(size)) {
        val d = this.size.minDimension
        if (!silhouette) {
            drawCircle(Brush.radialGradient(listOf(aura.copy(alpha = 0.34f), Color.Transparent), center = center, radius = d * 0.48f), radius = d * 0.48f)
        }
        image?.let {
            drawImage(
                it, srcOffset = IntOffset(col * Sprites.CELL, row * Sprites.CELL), srcSize = IntSize(Sprites.CELL, Sprites.CELL),
                dstSize = IntSize(d.toInt(), d.toInt()), filterQuality = FilterQuality.None,
                colorFilter = if (silhouette) ColorFilter.tint(Color.Black.copy(alpha = 0.75f), androidx.compose.ui.graphics.BlendMode.SrcIn) else null,
            )
        }
    }
}

/** Cofre: "idle" son 8 cuadros en bucle; "abrir" son 16 cuadros, una vez. */
@Composable
fun ChestSprite(look: String, size: Dp, open: Boolean = false, modifier: Modifier = Modifier, onEnd: () -> Unit = {}) {
    val image = rememberAsset("pet/cofre-$look-${if (open) "abrir" else "idle"}.png")
    val n = if (open) 16 else 8
    val a = remember(open) { Animatable(0f) }
    LaunchedEffect(open) {
        if (open) { a.animateTo(n - 0.01f, tween(1600, easing = LinearEasing)); onEnd() }
        else while (true) { a.snapTo(0f); a.animateTo(n - 0.01f, tween(1100, easing = LinearEasing)) }
    }
    Canvas(modifier.size(size)) {
        val d = this.size.minDimension
        image?.let {
            drawImage(
                it, srcOffset = IntOffset(a.value.toInt().coerceIn(0, n - 1) * Sprites.CELL, 0), srcSize = IntSize(Sprites.CELL, Sprites.CELL),
                dstSize = IntSize(d.toInt(), d.toInt()), filterQuality = FilterQuality.None,
            )
        }
    }
}

