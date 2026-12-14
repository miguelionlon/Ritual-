package com.ritual.app.engine

import java.time.DayOfWeek
import java.time.LocalDate
import java.time.temporal.ChronoUnit
import java.time.temporal.TemporalAdjusters

/** Las fechas del juego son claves "yyyy-MM-dd", igual que en la versión web. */
fun dayKey(d: LocalDate = LocalDate.now()): String = d.toString()
fun fromKey(key: String): LocalDate = LocalDate.parse(key.take(10))
fun addDays(key: String, n: Int): String = fromKey(key).plusDays(n.toLong()).toString()
fun daysBetween(a: String, b: String): Int = ChronoUnit.DAYS.between(fromKey(a), fromKey(b)).toInt()

/** 0 = lunes … 6 = domingo. */
fun weekdayOf(key: String): Int = fromKey(key).dayOfWeek.value - 1

/** "week": lunes de esa semana; "month": "yyyy-MM". */
fun periodKey(type: String, key: String = dayKey()): String {
    val d = fromKey(key)
    return if (type == "month") "%04d-%02d".format(d.year, d.monthValue)
    else d.with(TemporalAdjusters.previousOrSame(DayOfWeek.MONDAY)).toString()
}

fun periodEnd(type: String, key: String): String =
    if (type == "week") addDays(key, 6)
    else {
        val (y, m) = key.split("-").map { it.toInt() }
        LocalDate.of(y, m, 1).with(TemporalAdjusters.lastDayOfMonth()).toString()
    }
