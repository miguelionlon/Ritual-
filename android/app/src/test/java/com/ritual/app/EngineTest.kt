package com.ritual.app

import com.ritual.app.engine.Engine
import com.ritual.app.engine.addDays
import com.ritual.app.model.*
import kotlin.random.Random
import kotlin.test.Test
import kotlin.test.assertEquals
import kotlin.test.assertNotNull
import kotlin.test.assertNull
import kotlin.test.assertTrue

class EngineTest {
    private var today = "2026-03-02" // lunes
    private fun engine(s: GameState) = Engine(s, { today }, Random(1))
    private fun newGame() = Engine.fresh(today).also { engine(it).migrate() }

    @Test fun completarHabitoDaXpYContaEnCategoria() {
        val s = newGame(); val e = engine(s)
        e.bump("water")
        assertEquals(10, s.totalXp); assertEquals(1, s.totalDone); assertEquals(1, s.catCount["Salud"])
        assertTrue(s.habits.first { it.id == "water" }.done)
    }

    @Test fun desmarcarDevuelveXp() {
        val s = newGame(); val e = engine(s)
        e.bump("water"); e.minus("water")
        assertEquals(0, s.totalXp); assertEquals(0, s.totalDone)
    }

    @Test fun metaDiariaSon60PorCientoYDaRacha() {
        val s = newGame(); val e = engine(s)
        assertEquals(3, e.dailyGoalCount()) // 4 hábitos → ceil(2.4)
        e.bump("water"); e.bump("stretch")
        assertEquals(0, s.streak)
        e.bump("read")
        assertEquals(1, s.streak); assertEquals(1, s.daysAtGoal)
        assertTrue(s.coinClaims["daily:$today"] == true)
    }

    @Test fun rachaSigueDeUnDiaAOtroYSeRompeSiSeFalla() {
        val s = newGame()
        fun cumplir() { val e = engine(s); e.rollover(); listOf("water", "stretch", "read").forEach { e.bump(it) } }
        cumplir(); today = addDays(today, 1); cumplir()
        assertEquals(2, s.streak)
        today = addDays(today, 3)   // se saltan dos días sin cumplir
        engine(s).rollover()
        assertEquals(0, s.streak)
        assertEquals(2, s.streakRun)
    }

    @Test fun diaCerradoSinMetaSeMarcaFallido() {
        val s = newGame(); engine(s).bump("water")
        today = addDays(today, 1); engine(s).rollover()
        assertEquals(DayMark.MISS, engine(s).dayMark("2026-03-02"))
        assertTrue(s.habits.none { it.done })
    }

    @Test fun recuperacionDeRachaProtegeElDia() {
        val s = newGame()
        val e = engine(s); listOf("water", "stretch", "read").forEach { e.bump(it) }
        s.coins = 20; assertNull(engine(s).buyRecovery())
        today = addDays(today, 1); engine(s).rollover()          // hoy: no cumple
        today = addDays(today, 1); engine(s).rollover()          // cierra el día fallido → protegido
        assertEquals(DayMark.PROTECTED, engine(s).dayMark(addDays(today, -1)))
        assertEquals(1, s.streak)
    }

    @Test fun cincoDiasConMetaDanCofreSemanal() {
        val s = newGame(); val before = s.petSystem.chests.size
        repeat(5) { i ->
            if (i > 0) today = addDays(today, 1)
            val e = engine(s); e.rollover(); listOf("water", "stretch", "read").forEach { e.bump(it) }
        }
        assertEquals(before + 1, s.petSystem.chests.size)
        assertEquals(5, s.streak)
    }

    @Test fun cofreDeBienvenidaDaUnHuevoYElHuevoEclosiona() {
        val s = newGame(); val e = engine(s)
        val egg = assertNotNull(e.openChest())
        assertTrue(s.petSystem.chests.isEmpty()); assertEquals(1, s.petSystem.eggs.size)
        assertTrue(egg.id in s.petSystem.activeEggIds)
        e.progressActiveEggs(egg.goal)
        assertTrue(e.eggReady(egg))
        repeat(3) { assertNotNull(e.evolveEgg(egg.id)) }
        assertEquals(1, s.petSystem.pets.size); assertEquals(egg.species, s.petSystem.pets[0].species)
        assertEquals(s.petSystem.pets[0].id, s.petSystem.companionId)
    }

    @Test fun poderDeLaCompaneraSubeElXp() {
        val s = newGame(); val e = engine(s)
        s.petSystem.pets += Pet("p1", "buho", "raro", 1, today, 0, 4); s.petSystem.companionId = "p1"
        s.habits.first { it.id == "read" }.let { assertEquals(23, e.withPetBonus(20, it.category)) } // +15% Enfoque
        assertEquals(20, e.withPetBonus(20, "Salud"))
    }

    @Test fun misionConPactoDevuelveApuestaMasBono() {
        val s = newGame(); s.coins = 10; val e = engine(s)
        assertNull(e.addMission("Ordenar", 50, "mission", today, addDays(today, 3), 5))
        assertEquals(5, s.coins)
        e.completeMission(s.missions[0].id)
        assertEquals(11, s.coins) // 5 + 5 devueltas + 1 de bono (20% de 5)
        assertEquals(1, s.completedMissions)
    }

    @Test fun compraDeTituloExigeRequisitosYMonedas() {
        val s = newGame(); val e = engine(s)
        assertTrue(e.buyTitle("Iniciado")!!.contains("500 XP"))
        s.totalXp = 500; s.coins = 5
        assertTrue(e.buyTitle("Iniciado")!!.contains("monedas"))
        s.coins = 20
        assertNull(e.buyTitle("Iniciado")); assertEquals(0, s.coins); assertTrue("Iniciado" in s.purchasedTitles)
    }

    @Test fun importaUnaCopiaDeLaWebYConservaElProgreso() {
        val web = """{"app":"ritual","version":2,"state":{"date":"2026-03-02","totalXp":1234,"coins":7,"streak":4,
          "habits":[{"id":"a","name":"Leer","category":"Enfoque","xp":20,"period":"daily","done":false,"repeatsToday":0,"targetRepeats":1}],
          "history":{"2026-03-01":true,"2026-02-28":"rest","2026-02-27":false},
          "petSystem":{"eggs":[],"pets":[{"id":"x","species":"fenix","rarity":"legendario","growth":30,"stage":6}],"companionId":"x","campoDesconocido":1},
          "campoDeLaWeb":{"a":1}}}"""
        val root = RitualJson.parseToJsonElement(web) as kotlinx.serialization.json.JsonObject
        val s = RitualJson.decodeFromJsonElement(GameState.serializer(), root["state"] as kotlinx.serialization.json.JsonObject)
        assertEquals(1234, s.totalXp); assertEquals(30, s.petSystem.pets[0].growth)
        val e = engine(s)
        assertEquals(DayMark.HIT, e.dayMark("2026-03-01")); assertEquals(DayMark.REST, e.dayMark("2026-02-28")); assertEquals(DayMark.MISS, e.dayMark("2026-02-27"))
        assertEquals(13, levelOf(s.totalXp))
    }
}
