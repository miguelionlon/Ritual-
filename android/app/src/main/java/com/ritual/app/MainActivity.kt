package com.ritual.app

import android.Manifest
import android.os.Build
import android.os.Bundle
import android.widget.Toast
import androidx.activity.ComponentActivity
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.sp
import androidx.compose.ui.platform.LocalContext
import androidx.lifecycle.Lifecycle
import androidx.lifecycle.compose.LocalLifecycleOwner
import androidx.lifecycle.repeatOnLifecycle
import com.ritual.app.data.RitualStore
import com.ritual.app.engine.Evolution
import com.ritual.app.model.Notice
import com.ritual.app.ui.*

class MainActivity : ComponentActivity() {
    private var askNotif: () -> Unit = {}

    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        RitualStore.init(this)
        enableEdgeToEdge()
        setContent { RitualTheme { Root() } }
    }

    override fun onResume() {
        super.onResume()
        RitualStore.refresh()
    }

    @Composable
    private fun Root() {
        val snap by RitualStore.snap.collectAsState()
        val ctx = LocalContext.current
        var tab by rememberSaveable { mutableIntStateOf(0) }
        var page by remember { mutableStateOf<Page?>(null) }
        var chestOpen by remember { mutableStateOf(false) }
        var evolution by remember { mutableStateOf<Evolution?>(null) }
        val queue = remember { mutableStateListOf<Notice>() }

        val perm = rememberLauncherForActivityResult(ActivityResultContracts.RequestPermission()) {}
        askNotif = { if (Build.VERSION.SDK_INT >= 33) perm.launch(Manifest.permission.POST_NOTIFICATIONS) }

        val owner = LocalLifecycleOwner.current
        LaunchedEffect(Unit) {
            owner.lifecycle.repeatOnLifecycle(Lifecycle.State.STARTED) {
                RitualStore.notices.collect { n ->
                    if (n is Notice.Toast) Toast.makeText(ctx, "${n.icon} ${n.text}", Toast.LENGTH_SHORT).show() else queue.add(n)
                }
            }
        }

        Box(Modifier.fillMaxSize().background(RColors.Bg)) {
            Scaffold(
                containerColor = Color.Transparent,
                bottomBar = {
                    if (page == null) NavigationBar(containerColor = RColors.GlassStrong) {
                        listOf("Hoy" to "🏠", "Misiones" to "🎯", "Aventurero" to "🧙", "Diario" to "📖").forEachIndexed { i, (label, icon) ->
                            NavigationBarItem(
                                selected = tab == i, onClick = { tab = i },
                                icon = { Text(icon, fontSize = 20.sp) }, label = { Text(label) },
                                colors = NavigationBarItemDefaults.colors(selectedTextColor = RColors.Accent, unselectedTextColor = RColors.Muted, indicatorColor = RColors.Accent.copy(alpha = 0.18f)),
                            )
                        }
                    }
                },
            ) { pad ->
                Box(Modifier.padding(bottom = pad.calculateBottomPadding())) {
                    when (tab) {
                        0 -> TodayScreen(snap) { chestOpen = true }
                        1 -> MissionsScreen(snap)
                        2 -> HeroScreen(snap, { page = it }, { chestOpen = true }, { evolution = it })
                        else -> DiaryScreen(snap)
                    }
                }
            }
            if (page != null) Box(Modifier.fillMaxSize().background(RColors.Bg)) { when (page) {
                Page.Pets -> PetsPage(snap, { page = null }, { chestOpen = true }, { evolution = it })
                Page.Shop -> ShopPage(snap) { page = null }
                Page.Collection -> CollectionPage(snap) { page = null }
                Page.Inventory -> InventoryPage(snap) { page = null }
                Page.Settings -> SettingsPage(snap, { page = null }, askNotif)
                Page.Profile -> ProfilePage(snap) { page = null }
                null -> {}
            } }
        }

        evolution?.let { EvolveDialog(it) { evolution = null } }
        if (chestOpen) {
            val c = snap.s.petSystem.chests.firstOrNull()
            if (c == null) chestOpen = false else ChestDialog(c.look, c.kind == "bienvenida") { chestOpen = false }
        }
        val n = queue.firstOrNull()
        if (n != null && evolution == null && !chestOpen) {
            val close = { queue.removeAt(0); Unit }
            when (n) {
                is Notice.LevelUp -> LevelUpDialog(n.level, n.rank, close)
                is Notice.Reveal -> RevealDialog(n, close)
                Notice.StreakEgg -> StreakEggDialog(snap, close)
                is Notice.Toast -> close()
            }
        }
    }
}
