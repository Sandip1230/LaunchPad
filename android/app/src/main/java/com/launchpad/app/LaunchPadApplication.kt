package com.launchpad.app

import android.app.Application
import com.launchpad.app.data.local.SessionPreferences

class LaunchPadApplication : Application() {
    lateinit var sessionPreferences: SessionPreferences
        private set

    override fun onCreate() {
        super.onCreate()
        sessionPreferences = SessionPreferences(applicationContext)
    }
}
