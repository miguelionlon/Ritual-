package com.ritual.app.widget

import android.content.Context
import androidx.glance.appwidget.updateAll

object RitualWidgets {
    suspend fun updateAll(context: Context) {
        TodayWidget().updateAll(context)
        PetWidget().updateAll(context)
    }
}
