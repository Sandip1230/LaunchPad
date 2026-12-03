package com.launchpad.app

import com.launchpad.app.data.model.UserProfile
import com.launchpad.app.domain.DailyQuoteEngine
import com.launchpad.app.domain.Designations
import org.junit.Assert.assertEquals
import org.junit.Assert.assertNotEquals
import org.junit.Assert.assertTrue
import org.junit.Test
import java.time.LocalDate

class DailyQuoteEngineTest {

    @Test
    fun classifiesRolesMatchingWebFrontendRules() {
        assertEquals("lead", DailyQuoteEngine.classifyRole("admin", "Unassigned"))
        assertEquals("lead", DailyQuoteEngine.classifyRole("member", "Technical Lead"))
        assertEquals("design", DailyQuoteEngine.classifyRole("member", "UI/UX Designer"))
        assertEquals("engineering", DailyQuoteEngine.classifyRole("member", "Senior Backend Developer"))
        assertEquals("research", DailyQuoteEngine.classifyRole("member", "ML Expert"))
        assertEquals("quality", DailyQuoteEngine.classifyRole("member", "QA Engineer"))
        assertEquals("coordination", DailyQuoteEngine.classifyRole("member", "Scrum Master"))
        assertEquals("lead", DailyQuoteEngine.classifyRole("member", "Pitch Lead"))
        assertEquals("lead", DailyQuoteEngine.classifyRole("member", "Community Manager"))
        assertEquals("communication", DailyQuoteEngine.classifyRole("member", "Presenter"))
        assertEquals("teammate", DailyQuoteEngine.classifyRole("member", "Unassigned"))
    }

    @Test
    fun rotatesQuoteDeterministicallyByCalendarDay() {
        val user = UserProfile(id = "u-1", name = "Meera Nair", email = "meera@test.com", role = "member", post = "UI/UX Designer")
        val day1 = DailyQuoteEngine.getDailyQuote(user, date = LocalDate.of(2026, 12, 3))
        val day1Again = DailyQuoteEngine.getDailyQuote(user, date = LocalDate.of(2026, 12, 3))
        val day2 = DailyQuoteEngine.getDailyQuote(user, date = LocalDate.of(2026, 12, 4))

        assertEquals(day1, day1Again)
        assertEquals("UI/UX Designer", day1.roleLabel)
        assertNotEquals(day1.text, day2.text)
    }

    @Test
    fun ranksProjectHierarchyCorrectly() {
        assertEquals(0, Designations.hierarchyRank("Lead"))
        assertEquals(1, Designations.hierarchyRank("Co-Lead"))
        assertEquals(2, Designations.hierarchyRank("Engineering Manager"))
        assertEquals(3, Designations.hierarchyRank("Senior Backend Developer"))
        assertEquals(4, Designations.hierarchyRank("Unassigned"))
        assertTrue(Designations.ALL_POSTS.size >= 85)
    }
}
