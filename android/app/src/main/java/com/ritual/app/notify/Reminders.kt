package com.ritual.app.notify

import android.Manifest
import android.app.AlarmManager
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.content.ContextCompat
import com.ritual.app.MainActivity
import com.ritual.app.R
import com.ritual.app.data.RitualStore
import java.time.LocalDateTime
import java.time.LocalTime
import java.time.ZoneId

object Reminders {
    const val CHANNEL = "ritual-recordatorios"
    private const val MORNING = 1
    private const val NIGHT = 2

    fun createChannel(c: Context) {
        if (Build.VERSION.SDK_INT >= 26) {
            val ch = NotificationChannel(CHANNEL, "Recordatorios", NotificationManager.IMPORTANCE_DEFAULT)
            c.getSystemService(NotificationManager::class.java).createNotificationChannel(ch)
        }
    }

    private fun pending(c: Context, kind: Int): PendingIntent =
        PendingIntent.getBroadcast(c, kind, Intent(c, ReminderReceiver::class.java).putExtra("kind", kind), PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE)

    private fun nextAt(hhmm: String): Long {
        val t = runCatching { LocalTime.parse(hhmm) }.getOrDefault(LocalTime.of(9, 0))
        var at = LocalDateTime.now().toLocalDate().atTime(t)
        if (!at.isAfter(LocalDateTime.now())) at = at.plusDays(1)
        return at.atZone(ZoneId.systemDefault()).toInstant().toEpochMilli()
    }

    /** Programa (o cancela) los avisos según los ajustes guardados. */
    fun schedule(c: Context) {
        val am = c.getSystemService(AlarmManager::class.java)
        val r = RitualStore.read { it.s.reminders }
        for ((kind, on, time) in listOf(Triple(MORNING, r.enabled && r.morningOn, r.morning), Triple(NIGHT, r.enabled && r.nightOn, r.night))) {
            val p = pending(c, kind)
            if (on) am.setAndAllowWhileIdle(AlarmManager.RTC_WAKEUP, nextAt(time), p) else am.cancel(p)
        }
    }
}

class ReminderReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        RitualStore.init(c)
        val kind = i.getIntExtra("kind", 1)
        RitualStore.ensureToday()
        val (title, text) = RitualStore.read { e ->
            when {
                e.goalMet() -> null
                kind == 2 && e.s.streak > 0 -> "🔥 Tu racha de ${e.s.streak} días corre peligro" to "Te falta cumplir la meta de hoy (${e.dailyDoneCount()}/${e.dailyGoalCount()})."
                kind == 2 -> "🌙 Aún puedes cumplir tu meta" to "Llevas ${e.dailyDoneCount()}/${e.dailyGoalCount()} hábitos hoy."
                else -> "🌱 Tu ritual te espera" to "Meta de hoy: ${e.dailyGoalCount()} hábitos."
            }
        } ?: (null to null)
        val ok = Build.VERSION.SDK_INT < 33 || ContextCompat.checkSelfPermission(c, Manifest.permission.POST_NOTIFICATIONS) == PackageManager.PERMISSION_GRANTED
        if (title != null && text != null && ok) {
            Reminders.createChannel(c)
            val open = PendingIntent.getActivity(c, 0, Intent(c, MainActivity::class.java), PendingIntent.FLAG_IMMUTABLE)
            val n = NotificationCompat.Builder(c, Reminders.CHANNEL)
                .setSmallIcon(R.drawable.ic_stat).setContentTitle(title).setContentText(text)
                .setContentIntent(open).setAutoCancel(true).build()
            c.getSystemService(NotificationManager::class.java).notify(kind, n)
        }
        Reminders.schedule(c)
    }
}

class BootReceiver : BroadcastReceiver() {
    override fun onReceive(c: Context, i: Intent) {
        RitualStore.init(c)
        Reminders.schedule(c)
    }
}
