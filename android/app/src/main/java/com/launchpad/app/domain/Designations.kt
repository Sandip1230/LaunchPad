package com.launchpad.app.domain

/**
 * Matches backend/utils/posts.js and frontend/src/components/ProjectTeam.jsx hierarchy rules.
 */
object Designations {
    val ALL_POSTS: List<String> = listOf(
        "Unassigned",
        "Lead",
        "Co-Lead",
        "Senior UI Developer",
        "Junior UI Developer",
        "Senior Backend Developer",
        "Junior Backend Developer",
        "ML Expert",
        "Junior ML Expert",
        "UI/UX Designer",
        "Mentor",
        "Founder",
        "Co-Founder",
        "Project Manager",
        "Program Manager",
        "Team Coordinator",
        "Product Manager",
        "Product Owner",
        "Product Analyst",
        "Business Analyst",
        "Operations Lead",
        "Operations Coordinator",
        "Technical Lead",
        "Engineering Manager",
        "Full-Stack Developer",
        "Frontend Developer",
        "Backend Developer",
        "Mobile App Developer",
        "Web Developer",
        "Software Engineer",
        "Senior Software Engineer",
        "Junior Software Engineer",
        "API Developer",
        "Database Engineer",
        "DevOps Engineer",
        "Cloud Engineer",
        "Platform Engineer",
        "Site Reliability Engineer",
        "QA Engineer",
        "Test Automation Engineer",
        "Security Engineer",
        "Embedded Systems Developer",
        "Game Developer",
        "Blockchain Developer",
        "AI/ML Engineer",
        "Data Scientist",
        "Data Engineer",
        "Data Analyst",
        "Research Lead",
        "Researcher",
        "Prompt Engineer",
        "Computer Vision Engineer",
        "NLP Engineer",
        "Product Designer",
        "Visual Designer",
        "Graphic Designer",
        "UX Researcher",
        "Interaction Designer",
        "Motion Designer",
        "Content Designer",
        "Technical Writer",
        "Documentation Lead",
        "Scrum Master",
        "Quality Lead",
        "Marketing Lead",
        "Digital Marketer",
        "Social Media Manager",
        "Community Manager",
        "Content Creator",
        "Communications Lead",
        "Partnerships Lead",
        "Pitch Lead",
        "Pitch Designer",
        "Finance Lead",
        "Sponsorship Lead",
        "Event Coordinator",
        "Accessibility Advocate",
        "Presenter",
        "Systems Architect",
        "Database Administrator",
        "API Integration Specialist",
        "Release Manager",
        "Security Analyst",
        "Data Visualization Specialist",
        "Technical Product Manager",
        "Brand Designer",
        "Video Producer",
        "Community Moderator",
        "Workshop Facilitator",
        "Partnerships Coordinator",
    )

    private val leadershipRegex = Regex("(lead|manager|founder|owner|mentor|coordinator)")

    fun hierarchyRank(post: String?): Int {
        val normalized = post?.trim()?.lowercase().orEmpty()
        return when {
            normalized == "lead" -> 0
            normalized == "co-lead" -> 1
            normalized == "unassigned" || normalized.isEmpty() -> 4
            leadershipRegex.containsMatchIn(normalized) -> 2
            else -> 3
        }
    }

    data class TierSpec(val rank: Int, val label: String)

    val TIERS = listOf(
        TierSpec(0, "Project lead"),
        TierSpec(1, "Co-leads"),
        TierSpec(2, "Team leadership"),
        TierSpec(3, "Project team"),
    )

    fun initials(name: String?): String =
        name.orEmpty()
            .trim()
            .split(Regex("\\s+"))
            .filter { it.isNotEmpty() }
            .take(2)
            .mapNotNull { it.firstOrNull()?.uppercaseChar() }
            .joinToString("")
            .ifEmpty { "M" }
}
