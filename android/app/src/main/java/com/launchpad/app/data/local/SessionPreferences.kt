package com.launchpad.app.data.local

import android.content.Context
import androidx.datastore.core.DataStore
import androidx.datastore.preferences.core.Preferences
import androidx.datastore.preferences.core.booleanPreferencesKey
import androidx.datastore.preferences.core.edit
import androidx.datastore.preferences.core.stringPreferencesKey
import androidx.datastore.preferences.preferencesDataStore
import com.launchpad.app.BuildConfig
import com.launchpad.app.data.model.AppThemeMode
import com.launchpad.app.domain.ConsentRecord
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.flow.map

private val Context.dataStore: DataStore<Preferences> by preferencesDataStore(name = "launchpad_prefs")

data class StoredSession(
    val token: String = "",
    val activeProjectId: String = "",
    val apiBaseUrl: String = BuildConfig.DEFAULT_API_URL,
    val themeMode: AppThemeMode = AppThemeMode.DARK,
    val demoMode: Boolean = false,
    val consentRecord: ConsentRecord = ConsentRecord(),
)

class SessionPreferences(private val context: Context) {
    private object Keys {
        val TOKEN = stringPreferencesKey("auth_token")
        val ACTIVE_PROJECT_ID = stringPreferencesKey("active_project_id")
        val API_BASE_URL = stringPreferencesKey("api_base_url")
        val THEME_MODE = stringPreferencesKey("theme_mode")
        val DEMO_MODE = booleanPreferencesKey("demo_mode")

        // DPDP Act consent & parental verification audit keys
        val CONSENT_NOTICE_ACK = booleanPreferencesKey("dpdp_notice_ack")
        val CONSENT_GIVEN = booleanPreferencesKey("dpdp_consent_given")
        val CONSENT_TIMESTAMP = stringPreferencesKey("dpdp_consent_timestamp")
        val ATTRIBUTION_ALLOWED = booleanPreferencesKey("dpdp_attribution_allowed")
        val DOB_ISO = stringPreferencesKey("dpdp_dob_iso")
        val PARENTAL_VERIFIED = booleanPreferencesKey("dpdp_parental_verified")
        val GUARDIAN_NAME = stringPreferencesKey("dpdp_guardian_name")
        val GUARDIAN_CONTACT_MASKED = stringPreferencesKey("dpdp_guardian_contact_masked")
        val PARENTAL_VERIFIED_AT = stringPreferencesKey("dpdp_parental_verified_at")
    }

    val sessionFlow: Flow<StoredSession> = context.dataStore.data.map { prefs ->
        StoredSession(
            token = prefs[Keys.TOKEN].orEmpty(),
            activeProjectId = prefs[Keys.ACTIVE_PROJECT_ID].orEmpty(),
            apiBaseUrl = normalizeApiUrl(prefs[Keys.API_BASE_URL].orEmpty()),
            themeMode = AppThemeMode.fromValue(prefs[Keys.THEME_MODE]),
            demoMode = prefs[Keys.DEMO_MODE] ?: false,
            consentRecord = ConsentRecord(
                noticeAcknowledged = prefs[Keys.CONSENT_NOTICE_ACK] ?: false,
                consentGiven = prefs[Keys.CONSENT_GIVEN] ?: false,
                consentTimestampIso = prefs[Keys.CONSENT_TIMESTAMP].orEmpty(),
                attributionAllowed = prefs[Keys.ATTRIBUTION_ALLOWED] ?: false,
                dateOfBirthIso = prefs[Keys.DOB_ISO].orEmpty(),
                parentalConsentVerified = prefs[Keys.PARENTAL_VERIFIED] ?: false,
                guardianName = prefs[Keys.GUARDIAN_NAME].orEmpty(),
                guardianContactMasked = prefs[Keys.GUARDIAN_CONTACT_MASKED].orEmpty(),
                parentalVerifiedAtIso = prefs[Keys.PARENTAL_VERIFIED_AT].orEmpty(),
            ),
        )
    }

    suspend fun current(): StoredSession = sessionFlow.first()

    suspend fun saveToken(token: String) {
        context.dataStore.edit { prefs ->
            prefs[Keys.TOKEN] = token
            prefs[Keys.DEMO_MODE] = false
        }
    }

    suspend fun saveActiveProjectId(projectId: String) {
        context.dataStore.edit { prefs ->
            if (projectId.isBlank()) {
                prefs.remove(Keys.ACTIVE_PROJECT_ID)
            } else {
                prefs[Keys.ACTIVE_PROJECT_ID] = projectId
            }
        }
    }

    suspend fun saveApiBaseUrl(url: String) {
        val normalized = normalizeApiUrl(url)
        context.dataStore.edit { prefs ->
            prefs[Keys.API_BASE_URL] = normalized
        }
    }

    suspend fun saveThemeMode(mode: AppThemeMode) {
        context.dataStore.edit { prefs ->
            prefs[Keys.THEME_MODE] = mode.value
        }
    }

    suspend fun setDemoMode(enabled: Boolean) {
        context.dataStore.edit { prefs ->
            prefs[Keys.DEMO_MODE] = enabled
            if (enabled) {
                prefs.remove(Keys.TOKEN)
            }
        }
    }

    suspend fun saveConsentRecord(record: ConsentRecord) {
        context.dataStore.edit { prefs ->
            prefs[Keys.CONSENT_NOTICE_ACK] = record.noticeAcknowledged
            prefs[Keys.CONSENT_GIVEN] = record.consentGiven
            prefs[Keys.CONSENT_TIMESTAMP] = record.consentTimestampIso
            prefs[Keys.ATTRIBUTION_ALLOWED] = record.attributionAllowed
            prefs[Keys.DOB_ISO] = record.dateOfBirthIso
            prefs[Keys.PARENTAL_VERIFIED] = record.parentalConsentVerified
            prefs[Keys.GUARDIAN_NAME] = record.guardianName
            prefs[Keys.GUARDIAN_CONTACT_MASKED] = record.guardianContactMasked
            prefs[Keys.PARENTAL_VERIFIED_AT] = record.parentalVerifiedAtIso
        }
    }

    suspend fun setAttributionAllowed(allowed: Boolean) {
        context.dataStore.edit { prefs ->
            prefs[Keys.ATTRIBUTION_ALLOWED] = allowed
        }
    }

    suspend fun withdrawConsent() {
        context.dataStore.edit { prefs ->
            prefs[Keys.CONSENT_GIVEN] = false
            prefs[Keys.ATTRIBUTION_ALLOWED] = false
            prefs.remove(Keys.CONSENT_TIMESTAMP)
            prefs[Keys.PARENTAL_VERIFIED] = false
            prefs.remove(Keys.PARENTAL_VERIFIED_AT)
        }
    }

    suspend fun clearSession() {
        context.dataStore.edit { prefs ->
            prefs.remove(Keys.TOKEN)
            prefs.remove(Keys.ACTIVE_PROJECT_ID)
            prefs[Keys.DEMO_MODE] = false
        }
    }

    companion object {
        fun normalizeApiUrl(raw: String): String {
            val trimmed = raw.trim().trimEnd('/')
            if (trimmed.isEmpty()) return BuildConfig.DEFAULT_API_URL
            return if (trimmed.endsWith("/api")) trimmed else "$trimmed/api"
        }

        fun resolvePhotoUrl(apiBaseUrl: String, photoPath: String?): String? {
            if (photoPath.isNullOrBlank()) return null
            if (photoPath.startsWith("http://") || photoPath.startsWith("https://")) return photoPath
            if (!photoPath.startsWith("/")) return photoPath
            val origin = normalizeApiUrl(apiBaseUrl).removeSuffix("/api")
            return "$origin$photoPath"
        }
    }
}
