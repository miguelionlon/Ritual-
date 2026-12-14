package com.ritual.app.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyRow
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** Tarjeta de vidrio oscuro, como las de la versión web. */
@Composable
fun Glass(modifier: Modifier = Modifier, onClick: (() -> Unit)? = null, content: @Composable ColumnScope.() -> Unit) {
    val shape = RoundedCornerShape(20.dp)
    val m = modifier.fillMaxWidth().clip(shape).background(RColors.Glass.copy(alpha = 0.86f)).border(1.dp, RColors.Line, shape)
        .let { if (onClick != null) it.clickable(onClick = onClick) else it }
    Column(m.padding(14.dp), content = content)
}

@Composable
fun Title(text: String, modifier: Modifier = Modifier) =
    Text(text, modifier, color = RColors.Text, style = MaterialTheme.typography.titleMedium)

@Composable
fun Sub(text: String, modifier: Modifier = Modifier, align: TextAlign? = null) =
    Text(text, modifier, color = RColors.Muted, fontSize = 13.sp, textAlign = align)

@Composable
fun Tag(text: String, color: Color = RColors.Muted, filled: Boolean = false) {
    val shape = RoundedCornerShape(8.dp)
    Text(
        text, color = if (filled) Color(0xFF1D1208) else color, fontSize = 11.sp, fontWeight = FontWeight.Bold,
        modifier = Modifier.clip(shape).background(if (filled) color else color.copy(alpha = 0.12f))
            .border(1.dp, color.copy(alpha = 0.5f), shape).padding(horizontal = 7.dp, vertical = 2.dp),
    )
}

@Composable
fun PrimaryButton(text: String, modifier: Modifier = Modifier, enabled: Boolean = true, onClick: () -> Unit) {
    Button(
        onClick, modifier, enabled = enabled, shape = RoundedCornerShape(14.dp),
        colors = ButtonDefaults.buttonColors(containerColor = RColors.Accent, contentColor = Color.White),
    ) { Text(text, fontWeight = FontWeight.Bold) }
}

@Composable
fun GhostButton(text: String, modifier: Modifier = Modifier, danger: Boolean = false, onClick: () -> Unit) {
    OutlinedButton(
        onClick, modifier, shape = RoundedCornerShape(14.dp), border = BorderStroke(1.dp, RColors.Line),
        colors = ButtonDefaults.outlinedButtonColors(contentColor = if (danger) RColors.Danger else RColors.Text),
    ) { Text(text, fontWeight = FontWeight.SemiBold) }
}

@Composable
fun SmallButton(text: String, enabled: Boolean = true, onClick: () -> Unit) {
    Button(
        onClick, enabled = enabled, shape = RoundedCornerShape(10.dp), contentPadding = PaddingValues(horizontal = 12.dp, vertical = 4.dp),
        colors = ButtonDefaults.buttonColors(containerColor = RColors.Accent, contentColor = Color.White),
        modifier = Modifier.heightIn(min = 32.dp),
    ) { Text(text, fontSize = 13.sp, fontWeight = FontWeight.Bold) }
}

/** Fila de píldoras para elegir una opción. */
@Composable
fun <T> Pills(options: List<Pair<T, String>>, selected: T, onSelect: (T) -> Unit, modifier: Modifier = Modifier) {
    LazyRow(modifier, horizontalArrangement = Arrangement.spacedBy(8.dp)) {
        items(options) { (value, label) ->
            val on = value == selected
            val shape = RoundedCornerShape(999.dp)
            Text(
                label, color = if (on) Color.White else RColors.Muted, fontSize = 13.sp, fontWeight = FontWeight.Bold,
                modifier = Modifier.clip(shape).background(if (on) RColors.Accent.copy(alpha = 0.85f) else Color.White.copy(alpha = 0.06f))
                    .border(1.dp, if (on) RColors.Accent else RColors.Line, shape).clickable { onSelect(value) }
                    .padding(horizontal = 14.dp, vertical = 8.dp),
            )
        }
    }
}

@Composable
fun SegmentedTabs(options: List<Pair<String, String>>, selected: String, onSelect: (String) -> Unit, modifier: Modifier = Modifier) {
    val shape = RoundedCornerShape(14.dp)
    Row(modifier.fillMaxWidth().clip(shape).background(Color.White.copy(alpha = 0.05f)).border(1.dp, RColors.Line, shape).padding(3.dp)) {
        options.forEach { (id, label) ->
            val on = id == selected
            Box(
                Modifier.weight(1f).clip(RoundedCornerShape(11.dp)).background(if (on) RColors.Accent.copy(alpha = 0.8f) else Color.Transparent)
                    .clickable { onSelect(id) }.padding(vertical = 9.dp),
                contentAlignment = Alignment.Center,
            ) { Text(label, color = if (on) Color.White else RColors.Muted, fontWeight = FontWeight.Bold, fontSize = 13.sp, maxLines = 1) }
        }
    }
}

@Composable
fun XpBar(fraction: Float, modifier: Modifier = Modifier, color: Color = RColors.Accent) {
    Box(modifier.fillMaxWidth().height(10.dp).clip(CircleShape).background(Color.White.copy(alpha = 0.08f))) {
        Box(Modifier.fillMaxHeight().fillMaxWidth(fraction.coerceIn(0f, 1f)).clip(CircleShape).background(Brush.horizontalGradient(listOf(color, RColors.Accent2))))
    }
}

/** Anillo de progreso del día. */
@Composable
fun Ring(fraction: Float, size: Dp, label: String, sub: String, complete: Boolean) {
    Box(Modifier.size(size), contentAlignment = Alignment.Center) {
        Canvas(Modifier.fillMaxSize()) {
            val w = 12.dp.toPx()
            val tl = Offset(w / 2, w / 2)
            val sz = Size(this.size.width - w, this.size.height - w)
            drawArc(Color.White.copy(alpha = 0.08f), 0f, 360f, false, tl, sz, style = Stroke(w))
            drawArc(
                Brush.sweepGradient(listOf(RColors.Accent, RColors.Accent2, if (complete) RColors.Gold else RColors.Accent)),
                -90f, 360f * fraction.coerceIn(0f, 1f), false, tl, sz, style = Stroke(w, cap = StrokeCap.Round),
            )
        }
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(label, color = RColors.Text, fontSize = 28.sp, fontWeight = FontWeight.Bold)
            Text(sub, color = RColors.Muted, fontSize = 12.sp)
        }
    }
}

@Composable
fun StatBox(icon: String, value: String, label: String, modifier: Modifier = Modifier, hot: Boolean = false) {
    val shape = RoundedCornerShape(16.dp)
    Column(
        modifier.clip(shape).background(Color.White.copy(alpha = 0.05f)).border(1.dp, if (hot) RColors.Gold.copy(alpha = 0.6f) else RColors.Line, shape).padding(10.dp),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        Text("$icon $value", color = if (hot) RColors.Gold else RColors.Text, fontWeight = FontWeight.Bold, fontSize = 18.sp)
        Text(label, color = RColors.Muted, fontSize = 11.sp)
    }
}

@Composable
fun Empty(icon: String, text: String) {
    Column(Modifier.fillMaxWidth().padding(vertical = 28.dp), horizontalAlignment = Alignment.CenterHorizontally) {
        Text(icon, fontSize = 34.sp)
        Spacer(Modifier.height(6.dp))
        Sub(text, align = TextAlign.Center)
    }
}

@Composable
fun ConfirmDialog(title: String, text: String, confirm: String, onConfirm: () -> Unit, onDismiss: () -> Unit) {
    AlertDialog(
        onDismissRequest = onDismiss, containerColor = RColors.GlassStrong, titleContentColor = RColors.Text, textContentColor = RColors.Muted,
        title = { Text(title) }, text = { Text(text) },
        confirmButton = { TextButton({ onConfirm(); onDismiss() }) { Text(confirm, color = RColors.Accent2, fontWeight = FontWeight.Bold) } },
        dismissButton = { TextButton(onDismiss) { Text("Cancelar", color = RColors.Muted) } },
    )
}

@Composable
fun InfoDialog(title: String, text: String, onDismiss: () -> Unit) {
    AlertDialog(
        onDismissRequest = onDismiss, containerColor = RColors.GlassStrong, titleContentColor = RColors.Text, textContentColor = RColors.Muted,
        title = { Text(title) }, text = { Text(text) },
        confirmButton = { TextButton(onDismiss) { Text("Entendido", color = RColors.Accent2, fontWeight = FontWeight.Bold) } },
    )
}

/** Hoja inferior con el estilo de la app. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun Sheet(onDismiss: () -> Unit, content: @Composable ColumnScope.() -> Unit) {
    ModalBottomSheet(
        onDismissRequest = onDismiss, containerColor = RColors.GlassStrong, contentColor = RColors.Text,
        sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
    ) {
        Column(Modifier.fillMaxWidth().padding(horizontal = 18.dp).padding(bottom = 28.dp).navigationBarsPadding(), verticalArrangement = Arrangement.spacedBy(12.dp), content = content)
    }
}

@Composable
fun fieldColors() = OutlinedTextFieldDefaults.colors(
    focusedTextColor = RColors.Text, unfocusedTextColor = RColors.Text,
    focusedBorderColor = RColors.Accent, unfocusedBorderColor = RColors.Line,
    focusedLabelColor = RColors.Accent2, unfocusedLabelColor = RColors.Muted, cursorColor = RColors.Accent,
)

@Composable
fun Stepper(value: Int, min: Int, max: Int, step: Int = 1, onChange: (Int) -> Unit) {
    Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(14.dp)) {
        GhostButton("−") { onChange((value - step).coerceAtLeast(min)) }
        Text("$value", color = RColors.Text, fontSize = 20.sp, fontWeight = FontWeight.Bold)
        GhostButton("＋") { onChange((value + step).coerceAtMost(max)) }
    }
}

fun Modifier.clickableNoRipple(onClick: () -> Unit): Modifier = this.clickable(
    interactionSource = androidx.compose.foundation.interaction.MutableInteractionSource(), indication = null, onClick = onClick,
)
