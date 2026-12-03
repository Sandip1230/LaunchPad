package com.launchpad.app

import com.launchpad.app.domain.DpdpCompliance
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNotNull
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate

class DpdpComplianceTest {
    private val refDate = LocalDate.of(2026, 12, 3)

    @Test
    fun calculatesAgeAndMinorStatusAccurately() {
        val adultDob = LocalDate.of(2001, 5, 12)
        assertEquals(25, DpdpCompliance.calculateAge(adultDob, refDate))
        assertFalse(DpdpCompliance.isMinor(adultDob, refDate))

        val minorDob = LocalDate.of(2009, 5, 12)
        assertEquals(17, DpdpCompliance.calculateAge(minorDob, refDate))
        assertTrue(DpdpCompliance.isMinor(minorDob, refDate))

        // Day before 18th birthday is still a minor
        val dayBefore18 = LocalDate.of(2008, 12, 4)
        assertEquals(17, DpdpCompliance.calculateAge(dayBefore18, refDate))
        assertTrue(DpdpCompliance.isMinor(dayBefore18, refDate))

        // Exact 18th birthday is an adult
        val exact18 = LocalDate.of(2008, 12, 3)
        assertEquals(18, DpdpCompliance.calculateAge(exact18, refDate))
        assertFalse(DpdpCompliance.isMinor(exact18, refDate))
    }

    @Test
    fun enforcesTwoStepConsentAndParentalVerificationGate() {
        val adultDob = LocalDate.of(2001, 5, 12)
        val minorDob = LocalDate.of(2009, 5, 12)

        // Missing DOB
        assertNotNull(
            DpdpCompliance.validateRegistrationCompliance(
                dob = null,
                noticeAcknowledged = true,
                consentChecked = true,
                parentalConsentVerified = false,
                today = refDate,
            )
        )

        // Missing Step 1 Notice
        assertNotNull(
            DpdpCompliance.validateRegistrationCompliance(
                dob = adultDob,
                noticeAcknowledged = false,
                consentChecked = true,
                parentalConsentVerified = false,
                today = refDate,
            )
        )

        // Missing Step 2 Permission
        assertNotNull(
            DpdpCompliance.validateRegistrationCompliance(
                dob = adultDob,
                noticeAcknowledged = true,
                consentChecked = false,
                parentalConsentVerified = false,
                today = refDate,
            )
        )

        // Adult with both steps succeeds
        assertNull(
            DpdpCompliance.validateRegistrationCompliance(
                dob = adultDob,
                noticeAcknowledged = true,
                consentChecked = true,
                parentalConsentVerified = false,
                today = refDate,
            )
        )

        // Minor blocked without parental consent
        assertNotNull(
            DpdpCompliance.validateRegistrationCompliance(
                dob = minorDob,
                noticeAcknowledged = true,
                consentChecked = true,
                parentalConsentVerified = false,
                today = refDate,
            )
        )

        // Minor succeeds once parental OTP verification is completed
        assertNull(
            DpdpCompliance.validateRegistrationCompliance(
                dob = minorDob,
                noticeAcknowledged = true,
                consentChecked = true,
                parentalConsentVerified = true,
                today = refDate,
            )
        )
    }

    @Test
    fun validatesAndMasksGuardianContact() {
        assertTrue(DpdpCompliance.isValidGuardianContact("+91 9876543210"))
        assertTrue(DpdpCompliance.isValidGuardianContact("parent@example.com"))
        assertFalse(DpdpCompliance.isValidGuardianContact("12345"))

        val maskedPhone = DpdpCompliance.maskGuardianContact("+91 9876543210")
        assertTrue(maskedPhone.endsWith("210"))
        assertTrue(maskedPhone.contains("••••"))

        val maskedEmail = DpdpCompliance.maskGuardianContact("parent@example.com")
        assertEquals("pa•••@example.com", maskedEmail)
    }
}
