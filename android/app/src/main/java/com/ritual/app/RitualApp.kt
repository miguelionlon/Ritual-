package com.ritual.app

import android.app.Application
import com.ritual.app.data.RitualStore
import com.ritual.app.notify.Reminders

class RitualApp : Application() {
    override fun onCreate() {
        super.onCreate()
        RitualStore.init(this)
        Reminders.createChannel(this)
        Reminders.schedule(this)
    }
}
