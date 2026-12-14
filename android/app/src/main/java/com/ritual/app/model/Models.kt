package com.ritual.app.model

import kotlinx.serialization.Serializable
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonObject

/**
 * Estado del juego. Usa los mismos nombres que la versión web (localStorage "ritual-routine-v1"),
 * de modo que una copia de seguridad de la web se puede importar tal cual.
 */
@Serializable
data class Habit(
    val id: String,
    var name: String,
    var category: String = "Personal",
    var xp: Int = 10,
    var period: String = "daily",            // daily | weekly | monthly
    var done: Boolean = false,
    var repeatsToday: Int = 0,
    var targetRepeats: Int = 1,
    var days: List<Int>? = null,             // 0 = lunes … 6 = domingo; null = todos los días
    var coins: Int = 0,                      // solo semanales y mensuales
    var xpAwarded: Int? = null,
    var currentPeriod: String? = null,
    var cycles: MutableMap<String, Cycle> = mutableMapOf(),
)

@Serializable
data class Cycle(
    var progress: Int = 0,
    var done: Boolean = false,
    var rewardPaid: Boolean = false,
    var reversed: Boolean = false,
    var closed: Boolean = false,
    var xp: Int = 0,
    var coins: Int = 0,
    var completedAt: String? = null,
)

@Serializable
data class Mission(
    val id: String,
    var name: String,
    var type: String = "mission",            // mission | challenge
    var xp: Int = 30,
    var start: String? = null,
    var due: String = "",
    var pact: Pact? = null,
)

@Serializable
data class Pact(
    val amount: Int = 0,
    val start: String = "",
    var resolved: Boolean = false,
    var result: String? = null,
    var status: String = "active",
    val createdAt: String = "",
    var resolvedAt: String? = null,
)

@Serializable
data class ArchiveEntry(
    val mission: Mission,
    val completedAt: String = "",
    val day: String = "",
    val xp: Int = 0,
    val coinsGained: Int = 0,
    val challengeCoins: Int = 0,
)

@Serializable
data class DiaryEvent(
    val at: String = "",
    val text: String = "",
    val kind: String = "event",
    val xp: Int = 0,
    val coins: Int = 0,
    val hid: String? = null,
)

@Serializable
data class Incomplete(val type: String = "", val name: String = "")

@Serializable
data class DiaryDay(
    var events: MutableList<DiaryEvent> = mutableListOf(),
    var note: String = "",
    var closed: Boolean = false,
    var incomplete: List<Incomplete> = emptyList(),
)

@Serializable
data class Egg(
    val id: String,
    val species: String = "brotin",
    val rarity: String = "comun",
    var goal: Int = 20,
    var progress: Int = 0,
    var stage: Int = 1,
    val createdAt: String = "",
    val source: String = "",
)

@Serializable
data class Pet(
    val id: String,
    val species: String = "brotin",
    val rarity: String = "comun",
    var number: Int = 1,
    val bornAt: String = "",
    var growth: Int = 0,
    var stage: Int = 4,
)

@Serializable
data class Chest(val id: String, val kind: String = "premio", val look: String = "comun")

@Serializable
data class StreakReward(val key: String = "", val streak: Int = 0, val rarity: String = "raro")

@Serializable
data class PetSystem(
    var eggs: MutableList<Egg> = mutableListOf(),
    var pets: MutableList<Pet> = mutableListOf(),
    var activeEggIds: MutableList<String> = mutableListOf(),
    var companionId: String = "",
    var incubatorSlots: Int = 1,
    var chests: MutableList<Chest> = mutableListOf(),
    var lastDailyProgress: MutableMap<String, Boolean> = mutableMapOf(),
    var claimedStreakMilestones: MutableMap<String, Boolean> = mutableMapOf(),
    var selectedReward: StreakReward? = null,
    var collected: MutableMap<String, Boolean> = mutableMapOf(),
    var collectionRewards: MutableMap<String, Boolean> = mutableMapOf(),
    var welcomeV: Int = 0,
    var initialized: Boolean = true,
)

@Serializable
data class Profile(
    var name: String = "Aventurero",
    var avatar: String = "🌱",
    var description: String = "",
    var birthday: String = "",
    var background: String = "",
    var banner: String = "",
    var cosmeticsOwned: MutableList<String> = mutableListOf(),
)

@Serializable
data class Reminders(
    var enabled: Boolean = false,
    var morning: String = "09:00",
    var night: String = "21:00",
    var morningOn: Boolean = true,
    var nightOn: Boolean = true,
)

@Serializable
data class InvItem(
    val id: String,
    val itemId: String = "",
    val name: String = "",
    val price: Int = 0,
    val purchasedAt: String = "",
    var redeemedAt: String? = null,
)

@Serializable
data class ShopItem(
    val id: String,
    var name: String,
    var price: Int = 10,
    var description: String = "",
    var limit: Int? = null,
    var purchasedCount: Int = 0,
    var deleted: Boolean = false,
)

@Serializable
data class RecoveryPurchase(val week: String = "", val at: String = "")

@Serializable
data class GameState(
    var date: String = "",
    var habits: MutableList<Habit> = mutableListOf(),
    var missions: MutableList<Mission> = mutableListOf(),
    var missionArchive: MutableList<ArchiveEntry> = mutableListOf(),
    var habitTab: String = "daily",
    var totalXp: Int = 0,
    var totalDone: Int = 0,
    var streak: Int = 0,
    var bestStreak: Int = 0,
    var streakRun: Int = 1,
    var lastDone: String = "",
    var lastValidDay: String = "",
    var history: MutableMap<String, JsonElement> = mutableMapOf(),   // true | false | "rest" | "protected"
    var coins: Int = 0,
    var coinClaims: MutableMap<String, Boolean> = mutableMapOf(),
    var weekClaims: MutableMap<String, Boolean> = mutableMapOf(),
    var monthMarks: MutableMap<String, Boolean> = mutableMapOf(),
    var streakClaims: MutableMap<String, Boolean> = mutableMapOf(),
    var currentWeekDays: MutableMap<String, Boolean> = mutableMapOf(),
    var maxCombo: Int = 0,
    var periodicCompleted: Int = 0,
    var completedMissions: Int = 0,
    var daysAtGoal: Int = 0,
    var perfectDays: Int = 0,
    var lastPerfectDay: String = "",
    var questClaimed: Boolean = false,
    var catCount: MutableMap<String, Int> = mutableMapOf(),
    var catTiers: MutableMap<String, Int> = mutableMapOf(),
    var mythicAllClaimed: Boolean = false,
    var purchasedTitles: MutableList<String> = mutableListOf(),
    var equippedTitles: MutableList<String> = mutableListOf(),
    var qualifiedTitles: MutableMap<String, Boolean> = mutableMapOf(),
    var purchasedFrames: MutableList<String> = mutableListOf(),
    var equippedFrame: String = "",
    var extraTitleSlot: Boolean = false,
    var inventory: MutableList<InvItem> = mutableListOf(),
    var recoveryPurchases: MutableList<RecoveryPurchase> = mutableListOf(),
    var eggPurchases: MutableMap<String, Boolean> = mutableMapOf(),
    var shopItems: MutableList<ShopItem> = mutableListOf(),
    var phoenixMonth: String = "",
    var diary: MutableMap<String, DiaryDay> = mutableMapOf(),
    var petSystem: PetSystem = PetSystem(),
    var profile: Profile = Profile(),
    var reminders: Reminders = Reminders(),
    var tourDone: Boolean = false,
    var lastBackup: String = "",
)

val RitualJson = Json {
    ignoreUnknownKeys = true
    coerceInputValues = true
    encodeDefaults = true
    isLenient = true
}

/** Marca de un día del historial. */
enum class DayMark { NONE, HIT, MISS, REST, PROTECTED }

/** Resultado visible de una acción: avisos y diálogos pendientes. */
sealed interface Notice {
    data class Toast(val text: String, val icon: String = "✨") : Notice
    data class LevelUp(val level: Int, val rank: String) : Notice
    data class Reveal(val title: String, val text: String, val species: String?, val rarity: String) : Notice
    data object StreakEgg : Notice
}

typealias Raw = JsonObject
