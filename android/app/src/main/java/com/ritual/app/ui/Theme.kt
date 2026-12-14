package com.ritual.app.ui

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

object RColors {
    val Bg = Color(0xFF0D0708)
    val Text = Color(0xFFF7ECE3)
    val Muted = Color(0xFFC2ACA2)
    val Faint = Color(0xFF8D766E)
    val Gold = Color(0xFFF3C77F)
    val Accent = Color(0xFFEF554F)
    val Accent2 = Color(0xFFFFAE6B)
    val Glass = Color(0xFF1E1113)
    val GlassStrong = Color(0xFF160D0F)
    val Line = Color(0x1CFFE1CD)
    val Ok = Color(0xFF7AD69A)
    val Danger = Color(0xFFFF6B6B)
    val CategoryColors = mapOf(
        "Salud" to Color(0xFF5FC8FF), "Movimiento" to Color(0xFF7AD69A), "Enfoque" to Color(0xFFF3C77F),
        "Bienestar" to Color(0xFFC79BFF), "Personal" to Color(0xFFFF8F8F),
    )
}

private val scheme = darkColorScheme(
    primary = RColors.Accent, onPrimary = Color.White, secondary = RColors.Accent2, tertiary = RColors.Gold,
    background = RColors.Bg, onBackground = RColors.Text, surface = RColors.Glass, onSurface = RColors.Text,
    surfaceVariant = RColors.GlassStrong, onSurfaceVariant = RColors.Muted, outline = RColors.Line,
    error = RColors.Danger,
)

private val display = FontFamily.Serif
private val typography = Typography(
    headlineMedium = TextStyle(fontFamily = display, fontWeight = FontWeight.Bold, fontSize = 26.sp),
    titleLarge = TextStyle(fontFamily = display, fontWeight = FontWeight.Bold, fontSize = 21.sp),
    titleMedium = TextStyle(fontFamily = display, fontWeight = FontWeight.Bold, fontSize = 17.sp),
    bodyLarge = TextStyle(fontSize = 16.sp),
    bodyMedium = TextStyle(fontSize = 14.sp),
    bodySmall = TextStyle(fontSize = 12.sp, color = RColors.Muted),
    labelLarge = TextStyle(fontWeight = FontWeight.Bold, fontSize = 15.sp),
)

@Composable
fun RitualTheme(content: @Composable () -> Unit) {
    @Suppress("UNUSED_VARIABLE") val unused = isSystemInDarkTheme()
    MaterialTheme(colorScheme = scheme, typography = typography, content = content)
}
