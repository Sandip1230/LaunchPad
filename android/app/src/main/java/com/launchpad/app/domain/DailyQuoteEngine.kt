package com.launchpad.app.domain

import com.launchpad.app.data.model.UserProfile
import java.time.LocalDate
import java.time.ZoneOffset

data class DailyQuote(
    val text: String,
    val roleLabel: String,
)

/**
 * Exact Kotlin port of LaunchPad's daily role-based quote engine (frontend/src/utils/dailyQuote.js).
 * Produces the identical deterministic quote per user & local calendar day, rotating at midnight.
 */
object DailyQuoteEngine {
    private val quotesByRole: Map<String, List<String>> = mapOf(
        "lead" to listOf(
            "A clear priority is a team’s best shortcut.",
            "Unblock one teammate and the whole team moves.",
            "Good leadership makes the next decision easier for everyone.",
            "Set the direction, then make room for the team to improve it.",
            "A focused sprint starts with work everyone can explain.",
            "The strongest lead turns uncertainty into the next small step.",
            "Protect the team’s focus as carefully as the deadline.",
        ),
        "design" to listOf(
            "A useful interface makes the right action feel obvious.",
            "Every pixel should help someone understand, decide, or act.",
            "Clarity is a feature users notice by not having to ask.",
            "Design for the moment a teammate is in a hurry.",
            "The best visual detail is one that makes the work easier.",
            "Make the important thing easier to see than everything else.",
            "A good flow respects both the user’s time and attention.",
        ),
        "engineering" to listOf(
            "Reliable software is built by making failure understandable.",
            "A small, tested change beats a clever change nobody can trust.",
            "Good interfaces between systems make good teamwork possible.",
            "Build the simple path first, then make its edges dependable.",
            "A clear error is the beginning of a useful recovery.",
            "The best abstraction removes a real source of confusion.",
            "Ship work that your teammate can safely build on tomorrow.",
        ),
        "quality" to listOf(
            "The edge case you find today saves a teammate tomorrow.",
            "A test is a promise that yesterday’s fix still works.",
            "Trust grows when the product behaves well under pressure.",
            "Quality is a habit of checking what users will actually do.",
            "Make the failure visible before it reaches the team.",
            "A careful review turns “probably fine” into confidence.",
            "The fastest fix is the bug caught before the demo.",
        ),
        "research" to listOf(
            "A good hypothesis gets stronger when the evidence disagrees.",
            "Measure the result that changes the team’s next decision.",
            "Useful models earn trust through clear limits and careful tests.",
            "Follow the signal, not the most impressive chart.",
            "A thoughtful experiment makes uncertainty smaller.",
            "Good data work turns a question into a decision.",
            "Curiosity is productive when it leads to a testable next step.",
        ),
        "coordination" to listOf(
            "A shared plan is useful when everyone knows their next move.",
            "A timely update can save an entire round of rework.",
            "Make ownership clear and collaboration gets lighter.",
            "A good handoff carries context, not just a task title.",
            "The right reminder arrives before it becomes a blocker.",
            "Keep the plan visible and the team can adapt together.",
            "Small, reliable check-ins keep big goals within reach.",
        ),
        "communication" to listOf(
            "The best update answers what changed and what happens next.",
            "A clear story helps good work find its audience.",
            "Say the useful thing simply, then give people room to act.",
            "Good communication turns separate effort into shared momentum.",
            "A strong demo makes the team’s decisions easy to understand.",
            "Every message should make the next step clearer.",
            "Tell the truth about progress; trust is part of the product.",
        ),
        "teammate" to listOf(
            "Progress becomes momentum when the team can see it.",
            "One finished step is better than a perfect plan left untouched.",
            "Share what you learn; the whole team gets faster.",
            "Ask early, build openly, and finish together.",
            "A dependable teammate makes difficult work feel possible.",
            "Your next small contribution can unblock someone else.",
            "Build something useful, then make it better together.",
        ),
    )

    private val leadRegex = Regex("\\b(lead|founder|owner|manager)\\b")
    private val qualityRegex = Regex("\\b(qa|test|quality|security|accessibility)\\b")
    private val researchRegex = Regex("\\b(ml|ai|data|research|prompt|vision|nlp)\\b")
    private val designRegex = Regex("\\b(design|ui|ux|visual|graphic|motion)\\b")
    private val communicationRegex =
        Regex("\\b(marketing|social|community|content|communications|pitch|partnership|presenter)\\b")
    private val coordinationRegex =
        Regex("\\b(project|program|operations|coordinator|scrum|event|workshop)\\b")
    private val engineeringRegex =
        Regex("\\b(developer|engineer|architect|api|database|devops|cloud|platform|software|mobile|web)\\b")

    fun classifyRole(role: String?, post: String?): String {
        if (role == "admin") return "lead"
        val normalized = post?.trim()?.lowercase().orEmpty()
        if (normalized.isEmpty() || normalized == "unassigned") return "teammate"
        return when {
            leadRegex.containsMatchIn(normalized) -> "lead"
            qualityRegex.containsMatchIn(normalized) -> "quality"
            researchRegex.containsMatchIn(normalized) -> "research"
            designRegex.containsMatchIn(normalized) -> "design"
            communicationRegex.containsMatchIn(normalized) -> "communication"
            coordinationRegex.containsMatchIn(normalized) -> "coordination"
            engineeringRegex.containsMatchIn(normalized) -> "engineering"
            else -> "teammate"
        }
    }

    private fun unsignedHash(value: String): Long {
        var result = 0L
        for (ch in value) {
            result = ((result * 31L) + ch.code.toLong()) and 0xFFFF_FFFFL
        }
        return result
    }

    fun getDailyQuote(
        user: UserProfile?,
        activeDesignation: String? = null,
        date: LocalDate = LocalDate.now(),
    ): DailyQuote {
        val effectivePost = activeDesignation?.takeIf { it.isNotBlank() } ?: user?.post
        val category = classifyRole(user?.role, effectivePost)
        val identity = user?.id?.takeIf { it.isNotBlank() }
            ?: user?.email?.takeIf { it.isNotBlank() }
            ?: user?.name?.takeIf { it.isNotBlank() }
            ?: "launchpad-user"
        val dayNumber = date.atStartOfDay(ZoneOffset.UTC).toEpochSecond() / 86_400L
        val quotes = quotesByRole[category] ?: quotesByRole.getValue("teammate")
        val index = ((dayNumber + unsignedHash("$identity:$category")) % quotes.size.toLong()).toInt()
        val roleLabel = when {
            user?.role == "admin" -> "team lead"
            !effectivePost.isNullOrBlank() && effectivePost != "Unassigned" -> effectivePost
            else -> "teammate"
        }
        return DailyQuote(text = quotes[index], roleLabel = roleLabel)
    }
}
