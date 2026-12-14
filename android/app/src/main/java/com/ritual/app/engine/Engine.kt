package com.ritual.app.engine

import com.ritual.app.model.*
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.booleanOrNull
import kotlinx.serialization.json.contentOrNull
import java.time.Instant
import java.util.UUID
import kotlin.random.Random

data class Progress(val n: Int, val t: Int, val done: Boolean, val locked: Boolean)

/** Resultado de eclosionar/evolucionar, para animarlo en la interfaz. */
data class Evolution(val species: String, val from: Int, val to: Int, val hatched: Boolean)

/**
 * Reglas de Ritual. Opera sobre un [GameState] mutable y deja los avisos en [notices].
 * Es lógica pura (sin Android) para poder probarla con tests de JVM.
 */
class Engine(
    val s: GameState,
    private val clock: () -> String = { dayKey() },
    private val rnd: Random = Random.Default,
) {
    val notices = mutableListOf<Notice>()

    private fun uid() = UUID.randomUUID().toString()
    private fun toast(text: String, icon: String = "✨") { notices += Notice.Toast(text, icon) }

    // ------------------------------------------------------------------ utilidades
    fun logEvent(text: String, kind: String = "event", xp: Int = 0, coins: Int = 0, hid: String? = null) {
        val d = s.date.ifEmpty { clock() }
        s.diary.getOrPut(d) { DiaryDay() }.events += DiaryEvent(Instant.now().toString(), text, kind, xp, coins, hid)
    }

    fun gainXp(n: Int) {
        val before = levelOf(s.totalXp)
        s.totalXp = maxOf(0, s.totalXp + n)
        val after = levelOf(s.totalXp)
        if (after > before) {
            logEvent("Subiste al nivel $after", "level-up")
            notices += Notice.LevelUp(after, activeRank(s).name)
        }
    }

    fun addCoins(n: Int, reason: String, icon: String = "🪙") {
        s.coins += n
        logEvent("$reason: +$n monedas", "coins", 0, n)
        toast("$reason: +$n monedas", icon)
    }

    fun awardCoinsOnce(key: String, n: Int, reason: String): Boolean {
        if (s.coinClaims[key] == true) return false
        s.coinClaims[key] = true
        addCoins(n, reason)
        return true
    }

    private fun bumpCategory(cat: String, n: Int) {
        val c = if (cat in CATEGORIES) cat else "Personal"
        s.catCount[c] = maxOf(0, (s.catCount[c] ?: 0) + n)
    }

    // ------------------------------------------------------------------ hábitos del día
    fun isDaily(h: Habit) = h.period == "daily"
    private fun cycleType(h: Habit) = if (h.period == "weekly") "week" else "month"
    fun isScheduled(h: Habit, key: String = s.date) = h.days == null || h.days!!.isEmpty() || weekdayOf(key) in h.days!!
    fun dailyHabits(key: String = s.date) = s.habits.filter { isDaily(it) && isScheduled(it, key) }
    fun dailyGoalCount(key: String = s.date) = maxOf(1, Math.ceil(dailyHabits(key).size * 0.6).toInt())
    fun dailyDoneCount() = dailyHabits().count { it.done }
    fun isRestDay(key: String = s.date) = s.habits.any { isDaily(it) } && dailyHabits(key).isEmpty()
    fun goalMet() = dailyHabits().isNotEmpty() && dailyDoneCount() >= dailyGoalCount()

    fun habitProgress(h: Habit): Progress {
        val t = maxOf(1, h.targetRepeats)
        if (isDaily(h)) return Progress(minOf(h.repeatsToday, t), t, h.done, false)
        val c = h.cycles[periodKey(cycleType(h), clock())]
        return Progress(minOf(c?.progress ?: 0, t), t, c?.done == true, c?.done == true)
    }

    // ------------------------------------------------------------------ historial
    fun mark(key: String): JsonElement? = s.history[key]
    private fun isTrue(e: JsonElement?) = (e as? JsonPrimitive)?.booleanOrNull == true
    private fun text(e: JsonElement?) = (e as? JsonPrimitive)?.takeIf { it.isString }?.contentOrNull
    private fun setMark(key: String, v: Boolean) { s.history[key] = JsonPrimitive(v) }
    private fun setMark(key: String, v: String) { s.history[key] = JsonPrimitive(v) }

    fun dayMark(key: String): DayMark {
        val e = s.history[key]
        return when {
            isTrue(e) -> DayMark.HIT
            text(e) == "rest" -> DayMark.REST
            text(e) == "protected" -> DayMark.PROTECTED
            e != null -> DayMark.MISS
            else -> DayMark.NONE
        }
    }

    // ------------------------------------------------------------------ mascotas: poderes
    fun companion(): Pet? = s.petSystem.pets.firstOrNull { it.id == s.petSystem.companionId }
    fun companionSpecies(): Species? = companion()?.let { SPECIES[it.species] }
    fun companionPower(): Power? = companionSpecies()?.power

    fun withPetBonus(xp: Int, category: String?): Int {
        val pw = companionPower() ?: return xp
        if (pw.pct == 0) return xp
        return if (pw.all || (category != null && category in pw.cats)) Math.round(xp * (1 + pw.pct / 100.0)).toInt() else xp
    }

    // ------------------------------------------------------------------ recompensas automáticas
    fun checkRewards() {
        val today = s.date
        if (goalMet()) awardCoinsOnce("daily:$today", 1, "Meta diaria")
        val run = s.streakRun
        listOf(Triple(3, 3, "Racha de 3 días"), Triple(7, 7, "Racha de 7 días"), Triple(14, 12, "Racha de 14 días")).forEach { (d, c, label) ->
            if (s.streak >= d && s.streakClaims["$d:$run"] != true) {
                s.streakClaims["$d:$run"] = true
                awardCoinsOnce("streak:$d:$run", c, label)
            }
        }
        if (s.streak > 14 && s.streak % 7 == 0) {
            val k = "weekly:$run:${s.streak}"
            if (s.streakClaims[k] != true) { s.streakClaims[k] = true; awardCoinsOnce("streak:$k", 5, "Hito de racha semanal") }
        }
        if (s.habits.size >= 3 && s.maxCombo >= 3) awardCoinsOnce("combo:$today", 1, "Combo diario")
        listOf(10, 25, 50, 100, 250).forEach { m ->
            val k = "habits:$m"
            if (s.totalDone >= m && s.monthMarks[k] != true) {
                s.monthMarks[k] = true
                addCoins(if (m < 50) 2 else 5, "Hito de $m completados")
            }
        }
        SPECIAL_TITLES.forEach { if (it.check(s)) s.qualifiedTitles[it.name] = true }

        CATEGORIES.forEach { cat ->
            val n = s.catCount[cat] ?: 0
            var tier = s.catTiers[cat] ?: -1
            while (tier + 1 < CAT_TIERS.size && n >= CAT_TIERS[tier + 1].n) {
                tier++
                s.catTiers[cat] = tier
                val t = CAT_TIERS[tier]
                logEvent("Logro ${t.name} de $cat", "achievement")
                when (tier) {
                    0 -> addCoins(3, "Logro ${t.name} · $cat", t.icon)
                    1 -> giveEgg("epico", "Logro ${t.name} · $cat")
                    2 -> {
                        giveEgg("legendario", "Logro ${t.name} · $cat")
                        val title = CAT_TITLES.getValue(cat)
                        if (title !in s.purchasedTitles) s.purchasedTitles += title
                        toast("Nuevo título: $title", "🏷️")
                    }
                }
            }
        }
        if (!s.mythicAllClaimed && ACHIEVEMENTS.all { it.check(s) } && CATEGORIES.all { (s.catTiers[it] ?: -1) >= 2 }) {
            s.mythicAllClaimed = true
            giveEgg("mitico", "Todos los logros completados")
        }
        if (dailyDoneCount() >= 3 && !s.questClaimed) {
            s.questClaimed = true
            gainXp(30)
            logEvent("Recompensa de la misión de hoy", "xp-reward", 30, 0)
            toast("¡Misión de hoy cumplida! +30 XP", "🎯")
        }
        grantCollectionRewards()
    }

    // ------------------------------------------------------------------ cambio de día y racha
    private fun closeDay(key: String) {
        val entry = s.diary.getOrPut(key) { DiaryDay() }
        entry.closed = true
        if (isRestDay(key)) {
            if (!isTrue(s.history[key])) setMark(key, "rest")
            if (s.streak > 0 && s.lastDone.isNotEmpty() && s.lastDone < key) s.lastDone = key
            entry.incomplete = emptyList()
            return
        }
        val valid = dailyHabits(key).isNotEmpty() && dailyDoneCount() >= dailyGoalCount(key)
        entry.incomplete = dailyHabits(key).filter { !it.done }.map { Incomplete("hábito diario", it.name) }
        if (valid) { setMark(key, true); return }
        if (companionPower()?.shield == true && s.streak > 0 && s.phoenixMonth != key.take(7)) {
            s.phoenixMonth = key.take(7)
            setMark(key, "protected")
            s.lastDone = key; s.lastValidDay = key
            logEvent("El Fénix protegió tu racha: día salvado", "streak-protection")
            toast("El Fénix renació y protegió tu racha", "🔥")
            return
        }
        val rescue = s.inventory.firstOrNull { it.itemId == "streak-recovery" && it.redeemedAt == null }
        if (rescue != null && s.streak > 0) {
            rescue.redeemedAt = Instant.now().toString()
            setMark(key, "protected")
            s.lastDone = key; s.lastValidDay = key
            logEvent("Recuperación de racha usada automáticamente: día protegido", "streak-protection")
            toast("Día protegido: tu racha sigue a salvo", "🛡️")
        } else setMark(key, false)
    }

    /** Cierra el día anterior, reinicia los hábitos y revisa la racha. Devuelve true si algo cambió. */
    fun rollover(): Boolean {
        val today = clock()
        var changed = false
        s.habits.filter { !isDaily(it) }.forEach { h ->
            val pk = periodKey(cycleType(h), today)
            val prev = h.currentPeriod
            if (prev == null) { h.currentPeriod = pk; changed = true }
            else if (prev != pk) {
                val c = h.cycles.getOrPut(prev) { Cycle() }
                if (!c.closed) {
                    c.closed = true
                    val end = periodEnd(cycleType(h), prev)
                    val label = if (h.period == "weekly") "semanal" else "mensual"
                    s.diary.getOrPut(end) { DiaryDay() }.events += DiaryEvent(
                        Instant.now().toString(),
                        "Cierre de misión $label: ${h.name} — ${if (c.done) "completada" else "no completada"}", "period-close",
                    )
                }
                h.currentPeriod = pk
                changed = true
            }
        }
        if (s.date != today) {
            if (s.date.isNotEmpty()) closeDay(s.date)
            s.date = today
            s.maxCombo = 0
            dailyHabits().forEach { it.repeatsToday = 0; it.done = false }
            s.questClaimed = false
            changed = true
        }
        if (s.streak > 0 && s.lastDone.isNotEmpty() && daysBetween(s.lastDone, today) > 1) {
            var broken = false
            var d = addDays(s.lastDone, 1)
            while (d < today) {
                val m = dayMark(d)
                if (m == DayMark.HIT || m == DayMark.PROTECTED || m == DayMark.REST) { d = addDays(d, 1); continue }
                if (isRestDay(d)) { setMark(d, "rest"); d = addDays(d, 1); continue }
                broken = true; break
            }
            if (broken) {
                logEvent("La racha de ${s.streak} días terminó", "streak-end")
                s.streak = 0
                s.streakRun += 1
            } else s.lastDone = addDays(today, -1)
            changed = true
        }
        expirePacts()
        return changed
    }

    private fun onDailyGoalReached() {
        setMark(s.date, true)
        if (s.currentWeekDays[s.date] != true) {
            s.currentWeekDays[s.date] = true
            s.daysAtGoal++
            weeklyGoalCheck(s.date)
        }
        if (s.petSystem.lastDailyProgress[s.date] != true) {
            s.petSystem.lastDailyProgress[s.date] = true
            progressActiveEggs(1)
            growPets(1)
            val pw = companionPower()
            if (pw != null && pw.coin > 0) addCoins(pw.coin, "Poder de ${companionSpecies()!!.name}", companionSpecies()!!.icon)
        }
        if (s.lastDone != s.date) {
            val yesterday = addDays(s.date, -1)
            s.streak = if (s.lastDone == yesterday) s.streak + 1 else 1
            s.bestStreak = maxOf(s.bestStreak, s.streak)
            s.lastDone = s.date
            s.lastValidDay = s.date
            offerStreakEggMilestone()
        }
    }

    private fun weeklyGoalCheck(key: String) {
        val wk = periodKey("week", key)
        val count = s.currentWeekDays.keys.count { periodKey("week", it) == wk }
        if (count >= 5 && s.weekClaims[wk] != true) {
            s.weekClaims[wk] = true
            addCoins(5, "Meta semanal cumplida")
            s.petSystem.chests += Chest("chest-week-$wk", "premio", rollChest())
            notices += Notice.Reveal("¡Cofre semanal!", "Cumpliste 5 días esta semana. Lo tienes en Mascotas.", null, "comun")
        }
    }

    // ------------------------------------------------------------------ marcar hábitos
    fun bump(id: String) {
        val h = s.habits.firstOrNull { it.id == id } ?: return
        if (isDaily(h)) {
            if (h.done) return
            val target = maxOf(1, h.targetRepeats)
            h.repeatsToday = minOf(target, h.repeatsToday + 1)
            h.done = h.repeatsToday >= target
            if (!h.done) logEvent("Marcaste ${h.name}: ${h.repeatsToday}/$target veces hoy", "habit-repeat")
            else {
                s.totalDone++
                s.maxCombo++
                bumpCategory(h.category, 1)
                h.xpAwarded = withPetBonus(h.xp, h.category)
                logEvent("Completaste el hábito: ${h.name}", "habit-complete", h.xpAwarded!!, 0, h.id)
                gainXp(h.xpAwarded!!)
                val doneNow = dailyDoneCount()
                if (doneNow >= dailyGoalCount()) onDailyGoalReached()
                if (doneNow == dailyHabits().size) perfectDay()
            }
        } else {
            val pk = periodKey(cycleType(h), clock())
            val c = h.cycles.getOrPut(pk) { Cycle() }
            if (c.done) { toast("Meta del ciclo completada. Usa − si te equivocaste.", "✅"); return }
            val target = maxOf(1, h.targetRepeats)
            c.progress = minOf(target, c.progress + 1)
            val label = if (h.period == "weekly") "semanal" else "mensual"
            if (c.progress >= target) {
                c.done = true; c.rewardPaid = true
                c.xp = withPetBonus(h.xp, h.category); c.coins = h.coins
                c.completedAt = Instant.now().toString()
                s.totalDone++
                s.periodicCompleted++
                bumpCategory(h.category, 1)
                logEvent("Completaste la misión $label: ${h.name}", "periodic-complete", c.xp, c.coins, h.id)
                gainXp(c.xp)
                if (c.coins > 0) addCoins(c.coins, "Misión $label")
            } else logEvent("Progreso $label: ${h.name} ${c.progress}/$target", "periodic-progress")
        }
        checkRewards()
    }

    private fun perfectDay() {
        if (s.lastPerfectDay == s.date) return
        s.lastPerfectDay = s.date
        s.perfectDays++
        logEvent("¡Día perfecto! Completaste todos tus hábitos diarios", "perfect-day")
        toast("¡Rutina completada! Día perfecto", "🎉")
    }

    fun minus(id: String) {
        val h = s.habits.firstOrNull { it.id == id } ?: return
        if (!isDaily(h)) return minusPeriodic(h)
        if (h.repeatsToday <= 0) return
        val target = maxOf(1, h.targetRepeats)
        val wasDone = h.done
        h.repeatsToday--
        h.done = h.repeatsToday >= target
        if (wasDone && !h.done) {
            val back = h.xpAwarded ?: h.xp
            gainXp(-back)
            s.totalDone = maxOf(0, s.totalDone - 1)
            s.maxCombo = maxOf(0, s.maxCombo - 1)
            bumpCategory(h.category, -1)
            logEvent("Desmarcaste el hábito diario: ${h.name}", "habit-uncheck", -back, 0, h.id)
        } else logEvent("Quitaste una repetición de ${h.name}; ahora ${h.repeatsToday}/$target", "habit-repeat")
    }

    private fun minusPeriodic(h: Habit) {
        val c = h.cycles[periodKey(cycleType(h), clock())] ?: return
        if (c.progress <= 0) return
        val label = if (h.period == "weekly") "semanal" else "mensual"
        if (c.done) {
            val xp = if (c.xp != 0) c.xp else h.xp
            gainXp(-xp)
            s.coins = maxOf(0, s.coins - c.coins)
            s.totalDone = maxOf(0, s.totalDone - 1)
            s.periodicCompleted = maxOf(0, s.periodicCompleted - 1)
            bumpCategory(h.category, -1)
            logEvent("Desmarcaste la misión $label: ${h.name}", "periodic-uncheck", -xp, -c.coins, h.id)
            c.done = false; c.rewardPaid = false; c.xp = 0; c.coins = 0
        } else logEvent("Quitaste progreso de ${h.name}", "periodic-progress")
        c.progress = maxOf(0, c.progress - 1)
    }

    fun saveHabit(
        id: String?, name: String, category: String, xp: Int, period: String, target: Int, days: List<Int>?, coins: Int,
    ) {
        val clean = days?.takeIf { it.isNotEmpty() && it.size < 7 }?.sorted()
        val existing = id?.let { i -> s.habits.firstOrNull { it.id == i } }
        if (existing != null) {
            existing.name = name; existing.category = category; existing.xp = xp
            existing.targetRepeats = target; existing.days = clean; existing.coins = coins
            if (isDaily(existing) && existing.repeatsToday >= target && !existing.done) existing.done = false
        } else {
            val h = Habit(uid(), name, category, xp, period, targetRepeats = target, days = clean, coins = coins)
            if (period != "daily") h.currentPeriod = periodKey(if (period == "weekly") "week" else "month", clock())
            s.habits += h
            logEvent("Añadiste el hábito: $name", "create")
        }
    }

    fun deleteHabit(id: String): Habit? {
        val i = s.habits.indexOfFirst { it.id == id }
        return if (i >= 0) s.habits.removeAt(i) else null
    }

    // ------------------------------------------------------------------ misiones generales y pactos
    private fun settlePact(m: Mission, completed: Boolean) {
        val p = m.pact ?: return
        if (p.resolved) return
        if (completed) {
            val bonus = minOf(5, Math.floor(p.amount * 0.2).toInt())
            s.coins += p.amount + bonus
            logEvent("Pacto cumplido: recuperaste ${p.amount} y ganaste $bonus monedas extra", "coins", 0, p.amount + bonus)
            toast("Pacto cumplido: +${p.amount + bonus} monedas", "🤝")
        } else {
            logEvent("Pacto fallido: perdiste ${p.amount} monedas comprometidas", "pact-failed")
            toast("El pacto «${m.name}» venció: se perdió la apuesta", "💔")
        }
        p.resolved = true; p.result = if (completed) "completed" else "failed"; p.resolvedAt = Instant.now().toString()
    }

    private fun expirePacts() {
        val today = clock()
        s.missions.forEach { m -> if (m.pact?.resolved == false && m.due < today) settlePact(m, false) }
    }

    /** Devuelve un mensaje de error o null si se creó. */
    fun addMission(name: String, xp: Int, type: String, start: String, due: String, pactAmount: Int): String? {
        val today = clock()
        if (name.isBlank()) return "Escribe un nombre."
        if (start < today || due < start) return "La misión no puede empezar en el pasado ni terminar antes de empezar."
        if (pactAmount > 0 && s.coins < pactAmount) return "Te faltan ${pactAmount - s.coins} monedas para este pacto."
        val pact = if (pactAmount > 0) Pact(pactAmount, start, createdAt = Instant.now().toString()) else null
        if (pact != null) { s.coins -= pactAmount; logEvent("Comprometiste $pactAmount monedas en el pacto: $name", "purchase", 0, -pactAmount) }
        s.missions += Mission(uid(), name.trim(), type, xp, start, due, pact)
        logEvent("Creaste ${if (type == "challenge") "el desafío" else "la misión"}: $name · hasta $due", "create")
        return null
    }

    fun completeMission(id: String) {
        val i = s.missions.indexOfFirst { it.id == id }
        if (i < 0) return
        val m = s.missions[i]
        val today = clock()
        val before = m.copy(pact = m.pact?.copy())
        val coinsBefore = s.coins
        if (m.pact?.resolved == false) settlePact(m, today >= m.pact!!.start && today <= m.due)
        s.missions.removeAt(i)
        s.totalDone++
        s.completedMissions++
        val mxp = withPetBonus(m.xp, null)
        logEvent("Completaste ${if (m.type == "challenge") "el desafío especial" else "la misión general"}: ${m.name}", "mission-complete", mxp, 0)
        gainXp(mxp)
        val challengeCoins = if (m.type == "challenge" && awardCoinsOnce("challenge:${m.id}", 3, "Desafío especial")) 3 else 0
        s.missionArchive.add(0, ArchiveEntry(before, Instant.now().toString(), today, mxp, s.coins - coinsBefore, challengeCoins))
        while (s.missionArchive.size > 30) s.missionArchive.removeAt(s.missionArchive.size - 1)
        toast("¡Misión completada! +$mxp XP", "🏆")
        checkRewards()
    }

    fun uncompleteMission(id: String) {
        val k = s.missionArchive.indexOfFirst { it.mission.id == id }
        if (k < 0) return
        val a = s.missionArchive.removeAt(k)
        val m = a.mission
        gainXp(-a.xp)
        s.coins = maxOf(0, s.coins - a.coinsGained)
        if (a.challengeCoins > 0) s.coinClaims.remove("challenge:${m.id}")
        s.totalDone = maxOf(0, s.totalDone - 1)
        s.completedMissions = maxOf(0, s.completedMissions - 1)
        s.missions += m
        logEvent("Desmarcaste ${if (m.type == "challenge") "el desafío especial" else "la misión general"}: ${m.name}", "mission-uncheck", -a.xp, -a.coinsGained)
    }

    /** null si se borró; mensaje si no se puede. */
    fun deleteMission(id: String): String? {
        val m = s.missions.firstOrNull { it.id == id } ?: return null
        if (m.pact?.resolved == false) return "No puedes borrar una misión mientras su pacto esté activo."
        s.missions.removeAll { it.id == id }
        logEvent("Eliminaste la misión: ${m.name}", "mission-delete")
        return null
    }

    fun cancelPact(id: String): String? {
        val m = s.missions.firstOrNull { it.id == id } ?: return null
        val p = m.pact ?: return null
        if (p.resolved) return null
        if (clock() >= p.start) return "Una vez iniciado, el pacto no se puede cancelar."
        s.coins += p.amount
        p.resolved = true; p.result = "cancelled"; p.resolvedAt = Instant.now().toString()
        logEvent("Cancelaste el pacto de ${m.name}; se devolvieron ${p.amount} monedas", "coins", 0, p.amount)
        toast("Pacto cancelado; apuesta devuelta", "↩️")
        return null
    }

    // ------------------------------------------------------------------ mascotas
    fun eggGoal(e: Egg) = if (e.goal > 0) e.goal else rarityOf(e.rarity).days
    fun eggTarget(e: Egg): Int {
        val g = eggGoal(e)
        if (e.progress >= g) return 4
        return minOf(3, 1 + Math.floor(e.progress.toDouble() / g * 3).toInt())
    }
    fun petTarget(p: Pet): Int {
        var st = 4
        for (i in 1 until GROWTH.size) if (p.growth >= GROWTH[i]) st = 4 + i
        return minOf(8, st)
    }
    fun eggStage(e: Egg) = e.stage.coerceIn(1, 3)
    fun petStage(p: Pet) = p.stage.coerceIn(4, 8)
    fun eggReady(e: Egg) = eggTarget(e) > eggStage(e)
    fun petReady(p: Pet) = petTarget(p) > petStage(p)

    fun rollChest(): String = weighted(CHEST_ODDS)

    private fun weighted(odds: List<Pair<String, Double>>): String {
        val total = odds.sumOf { it.second }
        var x = rnd.nextDouble() * total
        for ((k, w) in odds) { x -= w; if (x < 0) return k }
        return odds.last().first
    }

    /** Entrega un huevo; la especie sale al azar dentro de la rareza (las que no tienes pesan 10 veces más). */
    fun giveEgg(rarity: String, reason: String): Egg {
        val r = if (rarity in RARITY_ORDER) rarity else "comun"
        val ps = s.petSystem
        val pool = speciesIn(r)
        fun have(id: String) = ps.pets.any { it.species == id } || ps.eggs.any { it.species == id }
        val species = if (pool.isEmpty()) SPECIES_BY_RARITY.getValue(r) else {
            val w = pool.map { it.id to (if (have(it.id)) 1.0 else 10.0) }
            weighted(w)
        }
        val egg = Egg(uid(), species, r, rarityOf(r).days, 0, 1, clock(), reason)
        ps.eggs += egg
        if (ps.activeEggIds.size < ps.incubatorSlots) ps.activeEggIds += egg.id
        ps.collected[species] = true
        logEvent("Recibiste un huevo ${rarityOf(r).name}: $reason", "egg")
        notices += Notice.Reveal("¡Nuevo huevo!", "$reason. Dentro hay ${SPECIES[species]?.name}.", species, r)
        return egg
    }

    fun progressActiveEggs(n: Int = 1) {
        val ps = s.petSystem
        ps.eggs.filter { it.id in ps.activeEggIds }.forEach { e ->
            val was = eggReady(e)
            e.stage = eggStage(e)
            e.progress = minOf(eggGoal(e), e.progress + n)
            if (!was && eggReady(e)) {
                val name = SPECIES[e.species]?.name ?: "mascota"
                toast(if (eggTarget(e) == 4) "¡El huevo de $name está listo para eclosionar!" else "El huevo de $name puede evolucionar", "✨")
            }
        }
        if (ps.activeEggIds.isEmpty() && ps.eggs.isNotEmpty()) ps.activeEggIds += ps.eggs[0].id
    }

    fun growPets(n: Int = 1) {
        s.petSystem.pets.forEach { d ->
            val was = petReady(d)
            d.stage = petStage(d)
            d.growth = minOf(PET_MAX, d.growth + n)
            if (!was && petReady(d)) toast("¡${SPECIES[d.species]?.name} puede evolucionar!", "✨")
        }
    }

    fun evolveEgg(id: String): Evolution? {
        val ps = s.petSystem
        val e = ps.eggs.firstOrNull { it.id == id } ?: return null
        if (!eggReady(e)) return null
        val from = eggStage(e)
        val sp = SPECIES[e.species] ?: return null
        if (from < 3) {
            e.stage = from + 1
            logEvent("El huevo de ${sp.name} avanzó a: ${STAGE_NAMES[from]}", "pet-evolve")
            return Evolution(e.species, from, from + 1, false)
        }
        val pet = Pet(uid(), e.species, sp.rarity, ps.pets.size + 1, clock(), 0, 4)
        ps.eggs.removeAll { it.id == e.id }
        ps.activeEggIds.removeAll { it == e.id }
        if (ps.activeEggIds.isEmpty() && ps.eggs.isNotEmpty()) ps.activeEggIds += ps.eggs[0].id
        ps.pets += pet
        if (companion() == null) ps.companionId = pet.id
        ps.collected[e.species] = true
        logEvent("Eclosionó ${sp.name} (${rarityOf(e.rarity).name})", "pet-hatch")
        checkRewards()
        return Evolution(e.species, 3, 4, true)
    }

    fun evolvePet(id: String): Evolution? {
        val p = s.petSystem.pets.firstOrNull { it.id == id } ?: return null
        if (!petReady(p)) return null
        val from = petStage(p)
        p.stage = from + 1
        logEvent("${SPECIES[p.species]?.name} evolucionó a: ${STAGE_NAMES[from]}", "pet-evolve")
        return Evolution(p.species, from, from + 1, false)
    }

    fun setCompanion(id: String) { if (s.petSystem.pets.any { it.id == id }) s.petSystem.companionId = id }

    fun toggleIncubating(id: String) {
        val ps = s.petSystem
        if (id in ps.activeEggIds) { ps.activeEggIds.remove(id); return }
        if (ps.activeEggIds.size >= ps.incubatorSlots) ps.activeEggIds.removeAt(0)
        ps.activeEggIds += id
    }

    /** Abre el primer cofre; devuelve el huevo que salió. */
    fun openChest(): Egg? {
        val ps = s.petSystem
        val ch = ps.chests.firstOrNull() ?: return null
        val rarity = weighted(if (ch.kind == "bienvenida") WELCOME_ODDS else listOf(ch.look to 100.0))
        val pool = speciesIn(rarity).ifEmpty { speciesIn("comun") }
        fun owned(id: String) = ps.pets.any { it.species == id } || ps.eggs.any { it.species == id }
        val species = weighted(pool.map { it.id to (if (owned(it.id)) 1.0 else 10.0) })
        val r = rarityOf(pool.first().rarity)
        val name = if (ch.kind == "bienvenida") "cofre de bienvenida" else "cofre ${rarityOf(ch.look).name.lowercase()}"
        val egg = Egg(uid(), species, r.id, r.days, 0, 1, clock(), name)
        ps.chests.removeAt(0)
        ps.eggs += egg
        if (ps.activeEggIds.size < ps.incubatorSlots) ps.activeEggIds += egg.id
        ps.collected[species] = true
        logEvent("Abriste el $name: huevo de ${SPECIES[species]?.name} (${r.name})", "chest")
        grantCollectionRewards()
        return egg
    }

    private fun collectedIn(r: String) = s.petSystem.collected.keys.count { SPECIES[it]?.let { sp -> sp.rarity == r && !sp.exclusive } == true }
    fun collectedAll() = s.petSystem.collected.keys.count { SPECIES[it]?.exclusive == false }

    fun grantCollectionRewards() {
        val ps = s.petSystem
        RARITY_ORDER.forEach { r ->
            if (ps.collectionRewards[r] == true || collectedIn(r) < (ALBUM_TOTALS[r] ?: Int.MAX_VALUE)) return@forEach
            ps.collectionRewards[r] = true
            val w = ALBUM_REWARDS.getValue(r)
            if (w.chest != null) ps.chests += Chest("chest-album-$r", "premio", w.chest)
            if (w.title !in s.purchasedTitles) s.purchasedTitles += w.title
            toast("¡Completaste las mascotas ${rarityOf(r).name.lowercase()}! Título «${w.title}»${w.chest?.let { " y un cofre ${rarityOf(it).name.lowercase()}" } ?: ""}.", "🏆")
        }
    }

    private fun milestoneRarity(r: Int): String? = when {
        r == 7 -> "raro"; r == 14 -> "epico"; r == 30 -> "legendario"; r == 100 -> "mitico"
        r > 30 && (r - 30) % 10 == 0 -> "raro"
        else -> null
    }

    private fun offerStreakEggMilestone() {
        val r = s.streak
        val rar = milestoneRarity(r) ?: return
        val key = "${s.streakRun}:$r"
        if (s.petSystem.claimedStreakMilestones[key] == true) return
        s.petSystem.claimedStreakMilestones[key] = true
        s.petSystem.selectedReward = StreakReward(key, r, rar)
        notices += Notice.StreakEgg
    }

    fun claimStreakEgg() {
        val sel = s.petSystem.selectedReward ?: return
        s.petSystem.selectedReward = null
        giveEgg(sel.rarity, "Hito de racha de ${sel.streak} días")
    }

    fun claimStreakBoost(): Boolean {
        if (s.petSystem.activeEggIds.isEmpty()) return false
        s.petSystem.selectedReward = null
        progressActiveEggs(3)
        toast("El huevo recibió 3 puntos de incubación", "✨")
        return true
    }

    // ------------------------------------------------------------------ tienda
    private fun spend(price: Int): Boolean {
        if (s.coins < price) return false
        s.coins -= price
        return true
    }

    fun equipTitleSlots() = if (s.extraTitleSlot) 3 else 2

    fun titleAvailable(name: String): Boolean {
        RANGE_TITLES.firstOrNull { it.name == name }?.let { return it.unlocked(s) }
        return s.qualifiedTitles[name] == true || SPECIAL_TITLES.firstOrNull { it.name == name }?.check?.invoke(s) == true
    }

    /** null = comprado; texto = motivo del rechazo. */
    fun buyTitle(name: String): String? {
        if (name in s.purchasedTitles) return null
        val rank = RANGE_TITLES.firstOrNull { it.name == name }
        val special = SPECIAL_TITLES.firstOrNull { it.name == name }
        val price = rank?.price ?: special?.price ?: return "Título desconocido."
        SPECIAL_TITLES.forEach { if (it.check(s)) s.qualifiedTitles[it.name] = true }
        if (!titleAvailable(name)) return rank?.let { "Necesitas ${it.xp} XP y nivel ${it.level}. ${it.extra ?: ""}".trim() } ?: "Requisito: ${special!!.req}."
        if (!spend(price)) return "Te faltan ${price - s.coins} monedas."
        s.purchasedTitles += name
        logEvent("Compraste el título: $name", "purchase", 0, -price)
        if (s.equippedTitles.size < equipTitleSlots()) s.equippedTitles += name
        toast("Título obtenido: $name", "🏷️")
        return null
    }

    fun toggleTitle(name: String): String? {
        if (name in s.equippedTitles) { s.equippedTitles.remove(name); return null }
        if (s.equippedTitles.size >= equipTitleSlots()) return "Quita primero un título equipado."
        s.equippedTitles += name
        return null
    }

    fun buyFrame(name: String): String? {
        val f = AVATAR_FRAMES.firstOrNull { it.name == name } ?: return "Marco desconocido."
        if (name in s.purchasedFrames) return null
        if (!f.check(s)) return "Aún no está disponible."
        if (!spend(f.price)) return "Te faltan ${f.price - s.coins} monedas."
        s.purchasedFrames += name
        s.equippedFrame = name
        logEvent("Compraste el marco: $name", "purchase", 0, -f.price)
        toast("Marco equipado: $name", "🖼️")
        return null
    }

    fun equipFrame(name: String) { if (name.isEmpty() || name in s.purchasedFrames) s.equippedFrame = name }

    fun buySlot(): String? {
        if (s.extraTitleSlot) return null
        if (!spend(60)) return "Te faltan ${60 - s.coins} monedas."
        s.extraTitleSlot = true
        logEvent("Compraste el tercer espacio para títulos", "purchase", 0, -60)
        return null
    }

    fun buyIncubator(): String? {
        if (s.petSystem.incubatorSlots > 1) return null
        if (!spend(60)) return "Te faltan ${60 - s.coins} monedas."
        s.petSystem.incubatorSlots = 2
        logEvent("Compraste la segunda plaza de incubación", "purchase", 0, -60)
        return null
    }

    fun buyEgg(): String? {
        val wk = periodKey("week", clock())
        if (s.eggPurchases[wk] == true) return "Puedes comprar un huevo común por semana."
        if (!spend(EGG_SHOP_PRICE)) return "Te faltan ${EGG_SHOP_PRICE - s.coins} monedas."
        s.eggPurchases[wk] = true
        logEvent("Compraste un huevo común", "purchase", 0, -EGG_SHOP_PRICE)
        giveEgg("comun", "Comprado en la Tienda")
        return null
    }

    fun recoveryOwned() = s.inventory.count { it.itemId == "streak-recovery" && it.redeemedAt == null }
    fun recoveryBoughtThisWeek() = s.recoveryPurchases.count { it.week == periodKey("week", clock()) }

    fun buyRecovery(): String? {
        if (recoveryOwned() >= 2) return "Ya tienes 2 en el inventario."
        if (recoveryBoughtThisWeek() >= 2) return "Límite semanal alcanzado (2)."
        if (!spend(7)) return "Te faltan ${7 - s.coins} monedas."
        s.recoveryPurchases += RecoveryPurchase(periodKey("week", clock()), Instant.now().toString())
        s.inventory += InvItem(uid(), "streak-recovery", "Recuperación de racha", 7, Instant.now().toString())
        logEvent("Compraste una recuperación de racha", "purchase", 0, -7)
        toast("Recuperación guardada en el Inventario", "🛡️")
        return null
    }

    fun addShopItem(name: String, price: Int, description: String, limit: Int?) {
        s.shopItems += ShopItem(uid(), name.trim(), price.coerceAtLeast(1), description.trim(), limit)
    }

    fun removeShopItem(id: String) { s.shopItems.firstOrNull { it.id == id }?.deleted = true }

    fun buyShopItem(id: String): String? {
        val it = s.shopItems.firstOrNull { x -> x.id == id && !x.deleted } ?: return null
        if (it.limit != null && it.purchasedCount >= it.limit!!) return "Ya no quedan disponibles."
        if (!spend(it.price)) return "Te faltan ${it.price - s.coins} monedas."
        it.purchasedCount++
        s.inventory += InvItem(uid(), it.id, it.name, it.price, Instant.now().toString())
        logEvent("Compraste ${it.name}", "purchase", 0, -it.price)
        toast("Comprado: ${it.name}", "🎁")
        return null
    }

    fun redeem(unitId: String) {
        val u = s.inventory.firstOrNull { it.id == unitId && it.redeemedAt == null } ?: return
        u.redeemedAt = Instant.now().toString()
        logEvent("Canjeaste ${u.name}", "redeem")
    }

    // ------------------------------------------------------------------ perfil, notas y arranque
    fun setNote(day: String, note: String) { s.diary.getOrPut(day) { DiaryDay() }.note = note }

    /** Normaliza un estado recién creado o importado (equivale a migrate() de la web). */
    fun migrate() {
        if (s.date.isEmpty()) s.date = clock()
        s.habits.forEach { h ->
            if (h.days?.let { it.isEmpty() || it.size == 7 } == true) h.days = null
            if (h.targetRepeats < 1) h.targetRepeats = 1
            if (h.category.isEmpty()) h.category = "Personal"
            if (isDaily(h) && h.repeatsToday == 0 && h.done) h.repeatsToday = h.targetRepeats
        }
        if (s.streakRun < 1) s.streakRun = 1
        if ("Aspirante" !in s.purchasedTitles) s.purchasedTitles.add(0, "Aspirante")
        if (s.equippedTitles.isEmpty()) s.equippedTitles += "Aspirante"
        val ps = s.petSystem
        ps.eggs.removeAll { it.id == "egg-test" }
        ps.eggs.forEach { e ->
            if (e.stage < 1) e.stage = minOf(3, eggTarget(e))
            if (e.goal <= 0) e.goal = rarityOf(e.rarity).days
            if (SPECIES[e.species] == null) { /* especie retirada */ }
        }
        ps.pets.removeAll { SPECIES[it.species] == null }
        ps.pets.forEach { p -> if (p.stage < 4) p.stage = petTarget(p) }
        ps.activeEggIds.removeAll { id -> ps.eggs.none { it.id == id } }
        if (ps.activeEggIds.isEmpty() && ps.eggs.isNotEmpty()) ps.activeEggIds += ps.eggs[0].id
        if (ps.pets.none { it.id == ps.companionId }) ps.companionId = ps.pets.firstOrNull()?.id ?: ""
        if (ps.incubatorSlots < 1) ps.incubatorSlots = 1
        (ps.eggs.map { it.species } + ps.pets.map { it.species }).forEach { ps.collected[it] = true }
        grantCollectionRewards()
    }

    companion object {
        val DEFAULT_HABITS = listOf(
            Habit("water", "Beber un vaso de agua", "Salud", 10),
            Habit("stretch", "Estirar o moverse 10 minutos", "Movimiento", 20),
            Habit("read", "Leer 10 minutos", "Enfoque", 20),
            Habit("mind", "Tomarme 5 minutos para respirar", "Bienestar", 10),
        )

        /** Estado inicial: hábitos de ejemplo y un cofre de bienvenida con una mascota al azar. */
        fun fresh(today: String = dayKey()): GameState {
            val s = GameState(date = today)
            s.habits = DEFAULT_HABITS.map { it.copy(cycles = mutableMapOf()) }.toMutableList()
            s.petSystem.chests += Chest("chest-bienvenida", "bienvenida", "comun")
            s.petSystem.welcomeV = 1
            s.purchasedTitles += "Aspirante"
            s.equippedTitles += "Aspirante"
            return s
        }
    }
}
