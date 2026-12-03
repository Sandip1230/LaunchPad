package com.launchpad.app.domain

import java.time.LocalDate
import java.time.Period
import kotlin.random.Random

data class ConsentRecord(
    val noticeAcknowledged: Boolean = false,
    val consentGiven: Boolean = false,
    val consentTimestampIso: String = "",
    val attributionAllowed: Boolean = false,
    val dateOfBirthIso: String = "",
    val parentalConsentVerified: Boolean = false,
    val guardianName: String = "",
    val guardianContactMasked: String = "",
    val parentalVerifiedAtIso: String = "",
) {
    val parsedDob: LocalDate?
        get() = DpdpCompliance.parseDateOfBirth(dateOfBirthIso)

    val calculatedAge: Int?
        get() = parsedDob?.let { DpdpCompliance.calculateAge(it) }

    val isMinor: Boolean
        get() = calculatedAge != null && calculatedAge!! < DpdpCompliance.ADULT_AGE_YEARS
}

/**
 * India Digital Personal Data Protection (DPDP) Act compliance helpers:
 * - Dynamic DOB age calculation (never trusting a bare "I am 18+" checkbox)
 * - Under-18 detection and verifiable parental consent state
 * - Contact masking for safe display in consent audit records
 */
object DpdpCompliance {
    const val ADULT_AGE_YEARS = 18
    const val POLICY_LAST_UPDATED = "December 2026"
    const val GRIEVANCE_OFFICER_NAME = "Sandip Maitra (LaunchPad Grievance Desk)"
    const val GRIEVANCE_OFFICER_EMAIL = "maitrasandip99@gmail.com"
    const val GRIEVANCE_SLA = "Response within 7 working days"

    fun parseDateOfBirth(raw: String?, today: LocalDate = LocalDate.now()): LocalDate? {
        val trimmed = raw?.trim().orEmpty()
        if (trimmed.isEmpty()) return null
        val parsed = runCatching { LocalDate.parse(trimmed) }.getOrNull() ?: return null
        if (parsed.isAfter(today)) return null
        val age = Period.between(parsed, today).years
        if (age < 0 || age > 120) return null
        return parsed
    }

    fun calculateAge(dob: LocalDate, today: LocalDate = LocalDate.now()): Int {
        if (dob.isAfter(today)) return -1
        return Period.between(dob, today).years
    }

    fun isMinor(dob: LocalDate, today: LocalDate = LocalDate.now()): Boolean =
        calculateAge(dob, today) in 0 until ADULT_AGE_YEARS

    fun maskGuardianContact(raw: String): String {
        val trimmed = raw.trim()
        if (trimmed.isEmpty()) return ""
        return if (trimmed.contains("@")) {
            val parts = trimmed.split("@", limit = 2)
            val local = parts[0]
            val domain = parts.getOrElse(1) { "" }
            val prefix = local.take(2)
            "$prefix•••@$domain"
        } else {
            val digits = trimmed.filter { it.isDigit() || it == '+' }
            if (digits.length <= 5) return "••••${digits.takeLast(2)}"
            "${digits.take(4)} •••• ${digits.takeLast(3)}"
        }
    }

    fun isValidGuardianContact(raw: String): Boolean {
        val trimmed = raw.trim()
        if (trimmed.contains("@")) {
            return trimmed.indexOf('@') > 0 && trimmed.substringAfter('@').contains('.')
        }
        val digitCount = trimmed.count { it.isDigit() }
        return digitCount in 10..15
    }

    fun generateOtpCode(): String = Random.nextInt(1000, 10000).toString()

    /**
     * Validates whether registration can proceed under DPDP Act rules.
     * Returns null when valid, or an actionable error message explaining what is missing.
     */
    fun validateRegistrationCompliance(
        dob: LocalDate?,
        noticeAcknowledged: Boolean,
        consentChecked: Boolean,
        parentalConsentVerified: Boolean,
        today: LocalDate = LocalDate.now(),
    ): String? {
        if (dob == null) {
            return "Enter a valid date of birth (YYYY-MM-DD) to continue."
        }
        if (!noticeAcknowledged) {
            return "Step 1 required: review the Data Notice before granting consent."
        }
        if (!consentChecked) {
            return "No consent recorded — personal data was not sent or stored. Check the consent box to proceed."
        }
        if (isMinor(dob, today) && !parentalConsentVerified) {
            return "Under-18 account detected. Verifiable parental consent is required before storing data."
        }
        return null
    }
}
