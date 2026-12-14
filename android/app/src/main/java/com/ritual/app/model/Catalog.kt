package com.ritual.app.model

/** Catálogo del juego: mismas reglas, rangos, logros y especies que la versión web. */

const val XP_PER_LEVEL = 100
const val MAX_LEVEL = 200
const val EGG_SHOP_PRICE = 25
const val PET_MAX = 100

val GROWTH = listOf(0, 8, 20, 60, 100)
val CATEGORIES = listOf("Salud", "Movimiento", "Enfoque", "Bienestar", "Personal")
val CAT_ICONS = mapOf("Salud" to "💧", "Movimiento" to "🏃", "Enfoque" to "🎯", "Bienestar" to "🌿", "Personal" to "⭐")
val CAT_TITLES = mapOf(
    "Salud" to "Maestro de la Salud", "Movimiento" to "Maestro del Movimiento", "Enfoque" to "Maestro del Enfoque",
    "Bienestar" to "Maestro del Bienestar", "Personal" to "Maestro de lo Personal",
)
val WEEKDAYS = listOf("L", "M", "X", "J", "V", "S", "D")

data class CatTier(val n: Int, val name: String, val icon: String, val reward: String)

val CAT_TIERS = listOf(
    CatTier(10, "Bronce", "🥉", "3 monedas"),
    CatTier(50, "Plata", "🥈", "huevo Épico"),
    CatTier(150, "Oro", "🥇", "huevo Legendario y título"),
)

data class RankTitle(
    val rank: String, val name: String, val xp: Int, val level: Int, val price: Int,
    val description: String, val extra: String? = null,
)

val RANGE_TITLES = listOf(
    RankTitle("F", "Aspirante", 0, 1, 0, "Todo viaje comienza con un primer paso. Hoy eliges construir el tuyo."),
    RankTitle("E", "Iniciado", 500, 6, 20, "Has convertido la intención en acción y empiezas a forjar tu camino."),
    RankTitle("D", "Aventurero", 1400, 15, 25, "Cada jornada te lleva más lejos; ya eres protagonista de tu aventura."),
    RankTitle("C", "Guardián", 3100, 32, 35, "Proteges los hábitos que has construido y perseveras cuando se complica."),
    RankTitle("B", "Campeón", 5800, 59, 45, "Tu constancia transforma pequeños pasos en logros extraordinarios."),
    RankTitle("A", "Héroe", 9000, 91, 60, "Has demostrado que puedes sostener tu propósito a través del tiempo."),
    RankTitle("S", "Mítico", 12600, 127, 75, "Tu disciplina destaca: tu historia inspira a quienes siguen el camino."),
    RankTitle("SS", "Leyenda", 16200, 163, 90, "Pocos llegan tan lejos; tu compromiso ya forma parte de una leyenda."),
    RankTitle(
        "SSS", "Trascendente", 19900, 200, 120,
        "Has llevado tu aventura hasta la cima; una constancia fuera de lo común.",
        "También requiere 50 días de meta diaria, 20 misiones generales y 10 misiones semanales o mensuales.",
    ),
)

fun RankTitle.unlocked(s: GameState): Boolean =
    s.totalXp >= xp && levelOf(s.totalXp) >= level &&
        (rank != "SSS" || (s.daysAtGoal >= 50 && s.completedMissions >= 20 && s.periodicCompleted >= 10))

data class SpecialTitle(val name: String, val price: Int, val req: String, val check: (GameState) -> Boolean)

val SPECIAL_TITLES = listOf(
    SpecialTitle("Leyenda del Compromiso", 100, "Completar 15 misiones generales") { it.completedMissions >= 15 },
    SpecialTitle("Maestro del Camino", 115, "Alcanzar una racha de 30 días") { maxOf(it.bestStreak, it.streak) >= 30 },
    SpecialTitle("Eterno Aventurero", 130, "Completar 250 hábitos") { it.totalDone >= 250 },
)

data class Frame(val name: String, val rank: String, val price: Int, val req: String, val hint: String, val colors: Pair<Long, Long>, val check: (GameState) -> Boolean)

val AVATAR_FRAMES = listOf(
    Frame("Brote de Aventurero", "F", 12, "Cumplir la meta diaria 5 días", "Un poco de constancia diaria te acercará a este marco.", 0xFF7AD69AL to 0xFF2E6B45L) { it.daysAtGoal >= 5 },
    Frame("Rosa del Juramento", "E", 18, "Completar 3 misiones generales", "Tu diario de aventuras puede revelar la pista.", 0xFFFF8FB0L to 0xFF8A2A4AL) { it.completedMissions >= 3 },
    Frame("Laurel del Guardián", "D", 25, "Alcanzar una racha de 7 días", "La constancia en días consecutivos será la clave.", 0xFFB8E07AL to 0xFF4F7A22L) { maxOf(it.bestStreak, it.streak) >= 7 },
    Frame("Cobre Estelar", "C", 35, "Completar 10 misiones generales o desafíos", "Explora y completa distintas misiones para acercarte.", 0xFFE0955AL to 0xFF7A3D18L) { it.completedMissions >= 10 },
    Frame("Ónix Trascendente", "SS", 55, "Alcanzar racha de 30 días y cumplir la meta 30 días", "Solo una larga constancia revelará este marco.", 0xFFB9A7FFL to 0xFF1E1633L) { maxOf(it.bestStreak, it.streak) >= 30 && it.daysAtGoal >= 30 },
)

data class Achievement(val icon: String, val name: String, val req: String, val check: (GameState) -> Boolean)

val ACHIEVEMENTS = listOf(
    Achievement("🌅", "Primer paso", "Completa tu primer hábito") { it.totalDone >= 1 },
    Achievement("🔥", "En racha", "Racha de 3 días") { maxOf(it.bestStreak, it.streak) >= 3 },
    Achievement("💯", "Centenario", "Consigue 100 XP") { it.totalXp >= 100 },
    Achievement("✨", "Rutina maestra", "Completa todos tus hábitos diarios en un día") { it.perfectDays > 0 },
    Achievement("🗓️", "Semana firme", "Racha de 7 días") { maxOf(it.bestStreak, it.streak) >= 7 },
    Achievement("🗺️", "Explorador", "Completa 5 misiones generales") { it.completedMissions >= 5 },
    Achievement("🐣", "Primera eclosión", "Haz eclosionar tu primera mascota") { it.petSystem.pets.isNotEmpty() },
    Achievement("👑", "Mil XP", "Consigue 1000 XP") { it.totalXp >= 1000 },
)

data class Rarity(val id: String, val name: String, val days: Int, val color: Long)

val RARITIES = listOf(
    Rarity("comun", "Común", 20, 0xFFA7D98A),
    Rarity("raro", "Raro", 30, 0xFF6FB8FF),
    Rarity("epico", "Épico", 40, 0xFFC98BFF),
    Rarity("legendario", "Legendario", 60, 0xFFFFCF5A),
    Rarity("mitico", "Mítico", 90, 0xFFFF8AE2),
)
val RARITY_ORDER = RARITIES.map { it.id }
fun rarityOf(id: String?): Rarity = RARITIES.firstOrNull { it.id == id } ?: RARITIES[0]

val CHEST_ODDS = listOf("comun" to 60.0, "raro" to 30.0, "epico" to 9.0, "legendario" to 1.0)
val WELCOME_ODDS = listOf("comun" to 70.0, "raro" to 20.0, "epico" to 7.0, "legendario" to 2.5, "mitico" to 0.5)

data class Power(val cats: List<String> = emptyList(), val pct: Int = 0, val all: Boolean = false, val coin: Int = 0, val shield: Boolean = false)

data class Species(
    val id: String, val name: String, val rarity: String, val icon: String, val aura: Long,
    val power: Power, val powerText: String, val sheet: String = id, val exclusive: Boolean = false,
)

private fun sp(id: String, name: String, rarity: String, icon: String, r: Int, g: Int, b: Int, cat: String, pct: Int, text: String) =
    Species(id, name, rarity, icon, 0xFF000000L or (r.toLong() shl 16) or (g.toLong() shl 8) or b.toLong(), Power(cats = listOf(cat), pct = pct), text)

val SPECIES: Map<String, Species> = listOf(
    sp("brotin", "Brotín", "comun", "🌱", 130, 230, 120, "Bienestar", 10, "+10% XP en hábitos de Bienestar"),
    sp("gotin", "Gotín", "comun", "💧", 110, 190, 255, "Salud", 10, "+10% XP en hábitos de Salud"),
    sp("piedron", "Piedrón", "comun", "🪨", 170, 200, 140, "Personal", 10, "+10% XP en hábitos Personales"),
    sp("pollito", "Pollito", "comun", "🐤", 255, 220, 110, "Movimiento", 10, "+10% XP en hábitos de Movimiento"),
    sp("hongui", "Hongui", "comun", "🍄", 240, 120, 100, "Bienestar", 10, "+10% XP en hábitos de Bienestar"),
    sp("ratoncito", "Ratoncito", "comun", "🐭", 200, 200, 220, "Enfoque", 10, "+10% XP en hábitos de Enfoque"),
    sp("caracolin", "Caracolín", "comun", "🐌", 210, 170, 120, "Bienestar", 10, "+10% XP en hábitos de Bienestar"),
    sp("pancito", "Pancito", "comun", "🐰", 240, 200, 150, "Personal", 10, "+10% XP en hábitos Personales"),
    sp("erizo", "Erizo", "comun", "🦔", 200, 150, 110, "Salud", 10, "+10% XP en hábitos de Salud"),
    sp("ranita", "Ranita", "comun", "🐸", 130, 220, 120, "Movimiento", 10, "+10% XP en hábitos de Movimiento"),
    sp("abejita", "Abejita", "comun", "🐝", 255, 200, 80, "Enfoque", 10, "+10% XP en hábitos de Enfoque"),
    sp("patito", "Patito", "comun", "🦆", 255, 230, 120, "Personal", 10, "+10% XP en hábitos Personales"),
    sp("buho", "Búho arcano", "raro", "🦉", 110, 170, 255, "Enfoque", 15, "+15% XP en hábitos de Enfoque"),
    sp("zorro_otono", "Zorro de Otoño", "raro", "🍂", 255, 150, 70, "Personal", 15, "+15% XP en hábitos Personales"),
    sp("pinguino_aurora", "Pingüino Aurora", "raro", "🐧", 140, 240, 210, "Salud", 15, "+15% XP en hábitos de Salud"),
    sp("ciervo_cristal", "Ciervo de Cristal", "raro", "🦌", 150, 240, 220, "Bienestar", 15, "+15% XP en hábitos de Bienestar"),
    sp("gato_tormenta", "Gato Tormenta", "raro", "🐈‍⬛", 250, 230, 110, "Movimiento", 15, "+15% XP en hábitos de Movimiento"),
    sp("tortuga_runica", "Tortuga Musgo Rúnico", "raro", "🐢", 120, 230, 150, "Salud", 15, "+15% XP en hábitos de Salud"),
    sp("lobo_lunar", "Lobo Lunar", "raro", "🐺", 170, 200, 255, "Movimiento", 15, "+15% XP en hábitos de Movimiento"),
    sp("mapache_relojero", "Mapache Relojero", "raro", "🦝", 255, 200, 90, "Enfoque", 15, "+15% XP en hábitos de Enfoque"),
    sp("ranita_lunar", "Ranita Lunar", "raro", "🌙", 120, 140, 255, "Bienestar", 15, "+15% XP en hábitos de Bienestar"),
    Species("grifo", "Grifo", "epico", "🦅", 0xFFC896FF, Power(cats = listOf("Movimiento", "Salud"), pct = 10), "+10% XP en Movimiento y Salud"),
    Species("fenix", "Fénix", "legendario", "🔥", 0xFFFFA046, Power(shield = true), "Protege tu racha 1 vez al mes"),
    Species("kitsune", "Kitsune", "mitico", "🦊", 0xFFA0D7FF, Power(all = true, pct = 10, coin = 1), "+10% XP en todo y +1 moneda por meta cumplida"),
    Species("kitsune_celestial", "Kitsune Celestial", "mitico", "✨", 0xFFFFD26E, Power(all = true, pct = 15, coin = 2), "+15% XP en todo y +2 monedas por meta cumplida", sheet = "kitsune", exclusive = true),
).associateBy { it.id }

val SPECIES_BY_RARITY = mapOf("comun" to "brotin", "raro" to "buho", "epico" to "grifo", "legendario" to "fenix", "mitico" to "kitsune")
val STAGE_NAMES = listOf("Huevo", "Grietas", "A punto de nacer", "Eclosión", "Bebé", "Joven", "Despertar", "Forma final")

fun speciesIn(rarity: String): List<Species> = SPECIES.values.filter { it.rarity == rarity && !it.exclusive }

fun levelOf(xp: Int): Int = minOf(MAX_LEVEL, xp / XP_PER_LEVEL + 1)

fun activeRank(s: GameState): RankTitle =
    RANGE_TITLES.lastOrNull { it.unlocked(s) } ?: RANGE_TITLES[0]

data class Reward(val title: String, val chest: String?)

/** Álbum: mascotas planeadas por rareza y premio al completar cada una. */
val ALBUM_TOTALS = mapOf("comun" to 12, "raro" to 9, "epico" to 7, "legendario" to 5, "mitico" to 4)
val ALBUM_REWARDS = mapOf(
    "comun" to Reward("Cuidador de Mascotas", "raro"),
    "raro" to Reward("Domador de Bestias", "epico"),
    "epico" to Reward("Señor de lo Épico", "legendario"),
    "legendario" to Reward("Leyenda Viviente", "mitico"),
    "mitico" to Reward("Guardián Mítico", null),
)
