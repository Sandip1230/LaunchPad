package com.launchpad.app.data.repository

import com.launchpad.app.data.model.ActivityEntry
import com.launchpad.app.data.model.AnnouncementDraft
import com.launchpad.app.data.model.CourseCertificate
import com.launchpad.app.data.model.CourseDraft
import com.launchpad.app.data.model.CourseLesson
import com.launchpad.app.data.model.CourseProgress
import com.launchpad.app.data.model.EventDraft
import com.launchpad.app.data.model.HealthResponse
import com.launchpad.app.data.model.LeadSummary
import com.launchpad.app.data.model.LearningCourse
import com.launchpad.app.data.model.LessonCompleteResponse
import com.launchpad.app.data.model.MilestoneDraft
import com.launchpad.app.data.model.NamedRef
import com.launchpad.app.data.model.ProjectSummary
import com.launchpad.app.data.model.RosterMember
import com.launchpad.app.data.model.TaskAssignee
import com.launchpad.app.data.model.TaskDraft
import com.launchpad.app.data.model.TeamMember
import com.launchpad.app.data.model.TeamResponse
import com.launchpad.app.data.model.UserProfile
import com.launchpad.app.data.model.WorkspaceAnnouncement
import com.launchpad.app.data.model.WorkspaceEvent
import com.launchpad.app.data.model.WorkspaceMilestone
import com.launchpad.app.data.model.WorkspaceNotification
import com.launchpad.app.data.model.WorkspaceTask
import com.launchpad.app.domain.Designations
import java.time.Instant
import java.time.LocalDate
import java.time.ZoneId
import java.util.UUID

/**
 * Interactive offline preview workspace so reviewers & new teammates can explore every LaunchPad
 * feature (tasks, milestones, calendar, announcements, activity, notifications, LMS + certificates,
 * roster admin, multi-project switching) even without creating an account first.
 */
class DemoLaunchPadRepository : LaunchPadRepository {
    private val today = LocalDate.now()
    private val zone = ZoneId.systemDefault()

    private fun isoDate(daysFromToday: Long, hour: Int = 12, minute: Int = 0): String =
        today.plusDays(daysFromToday).atTime(hour, minute).atZone(zone).toInstant().toString()

    private val demoOwner = UserProfile(
        id = "demo-owner",
        name = "Sandip Maitra",
        email = "sandip@launchpad.demo",
        role = "admin",
        post = "Lead",
        currentProject = "LaunchPad Mobile Sprint",
    )

    private val projects = mutableListOf(
        ProjectSummary(
            id = "proj-1",
            name = "LaunchPad Mobile Sprint",
            description = "Hackathon workspace & native Android companion build.",
            lead = LeadSummary("demo-owner", "Sandip Maitra", "sandip@launchpad.demo"),
            memberCount = 5,
            primaryDesignation = "Lead",
            isLead = true,
            isOwner = true,
            canSendTeamMessages = true,
        ),
        ProjectSummary(
            id = "proj-2",
            name = "AI Pitch Deck Engine",
            description = "Rapid judging demo & live pitch telemetry pipeline.",
            lead = LeadSummary("mem-2", "Aarav Sen", "aarav@launchpad.demo"),
            memberCount = 3,
            primaryDesignation = "Lead",
            isLead = false,
            isOwner = true,
        ),
    )

    private val roster = mutableListOf(
        RosterMember(
            id = "mem-2",
            name = "Aarav Sen",
            email = "aarav@launchpad.demo",
            post = "Co-Lead",
            additionalDesignations = listOf("Systems Architect"),
            isProjectMember = true,
            isActive = true,
        ),
        RosterMember(
            id = "mem-3",
            name = "Meera Nair",
            email = "meera@launchpad.demo",
            post = "UI/UX Designer",
            additionalDesignations = listOf("Brand Designer"),
            isProjectMember = true,
            isActive = true,
        ),
        RosterMember(
            id = "mem-4",
            name = "Rohan Das",
            email = "rohan@launchpad.demo",
            post = "Senior Backend Developer",
            additionalDesignations = listOf("API Developer"),
            isProjectMember = true,
            isActive = true,
        ),
        RosterMember(
            id = "mem-5",
            name = "Ananya Roy",
            email = "ananya@launchpad.demo",
            post = "ML Expert",
            additionalDesignations = listOf("Pitch Lead"),
            isProjectMember = true,
            isActive = true,
        ),
    )

    private val tasks = mutableListOf(
        WorkspaceTask(
            id = "task-1",
            title = "Finalize Express JWT & Google OAuth verification",
            description = "Verify Google ID tokens from both web and Android Credential Manager clients.",
            project = "API & Auth",
            status = "done",
            dueDate = isoDate(-1),
            assignedTo = TaskAssignee("mem-4", "Rohan Das", "Senior Backend Developer"),
            createdBy = NamedRef("demo-owner", "Sandip Maitra"),
            createdAt = isoDate(-3),
        ),
        WorkspaceTask(
            id = "task-2",
            title = "Polish royal metallic cards & gold focus states",
            description = "Audit contrast across light and dark themes at 1.3x font scale.",
            project = "Design System",
            status = "in-progress",
            dueDate = isoDate(1),
            assignedTo = TaskAssignee("mem-3", "Meera Nair", "UI/UX Designer"),
            createdBy = NamedRef("demo-owner", "Sandip Maitra"),
            createdAt = isoDate(-2),
        ),
        WorkspaceTask(
            id = "task-3",
            title = "Wire offline-safe LMS certificate preview",
            description = "Generate verifiable completion record once all course lessons are ticked.",
            project = "Learning Center",
            status = "todo",
            dueDate = isoDate(2),
            assignedTo = TaskAssignee("mem-2", "Aarav Sen", "Co-Lead"),
            createdBy = NamedRef("demo-owner", "Sandip Maitra"),
            createdAt = isoDate(-1),
        ),
        WorkspaceTask(
            id = "task-4",
            title = "Rehearse 3-minute live demo script",
            description = "Walk judges through multi-project role isolation, tasks, and LMS.",
            project = "Demo Day",
            status = "todo",
            dueDate = isoDate(3),
            assignedTo = TaskAssignee("mem-5", "Ananya Roy", "ML Expert"),
            createdBy = NamedRef("demo-owner", "Sandip Maitra"),
            createdAt = isoDate(0),
        ),
    )

    private val milestones = mutableListOf(
        WorkspaceMilestone(
            id = "ms-1",
            title = "Backend API & Atlas Cluster Live",
            description = "Render blueprint healthy with JWT auth and project-scoped middleware.",
            project = "Core Infra",
            dueDate = isoDate(-2),
            status = "completed",
            createdBy = NamedRef("demo-owner", "Sandip Maitra"),
        ),
        WorkspaceMilestone(
            id = "ms-2",
            title = "Android Beta Feature Freeze",
            description = "All workspace workflows, team hierarchy, and LMS verified on emulator.",
            project = "Mobile App",
            dueDate = isoDate(2),
            status = "in-progress",
            createdBy = NamedRef("demo-owner", "Sandip Maitra"),
        ),
        WorkspaceMilestone(
            id = "ms-3",
            title = "Final Hackathon Submission & Pitch",
            description = "Record walkthrough, push tagged release, and submit judging packet.",
            project = "Submission",
            dueDate = isoDate(5),
            status = "planned",
            createdBy = NamedRef("demo-owner", "Sandip Maitra"),
        ),
    )

    private val events = mutableListOf(
        WorkspaceEvent(
            id = "ev-1",
            title = "Daily Standup & Blocker Check",
            description = "15-minute sync on task handoffs and API payloads.",
            startsAt = isoDate(0, 10, 0),
            endsAt = isoDate(0, 10, 30),
            allDay = false,
            type = "meeting",
            location = "Discord · War Room #1",
            createdBy = NamedRef("demo-owner", "Sandip Maitra"),
        ),
        WorkspaceEvent(
            id = "ev-2",
            title = "Hackathon Midpoint Mentor Review",
            description = "Live feedback session with technical judges.",
            startsAt = isoDate(1, 15),
            endsAt = isoDate(1, 16),
            allDay = false,
            type = "hackathon",
            location = "Main Hall · Booth B4",
            createdBy = NamedRef("demo-owner", "Sandip Maitra"),
        ),
        WorkspaceEvent(
            id = "ev-3",
            title = "Code Freeze & APK Upload Deadline",
            description = "No unreviewed merges after freeze window.",
            startsAt = isoDate(4, 18),
            endsAt = isoDate(4, 19),
            allDay = true,
            type = "deadline",
            location = "GitHub Releases",
            createdBy = NamedRef("demo-owner", "Sandip Maitra"),
        ),
    )

    private val announcements = mutableListOf(
        WorkspaceAnnouncement(
            id = "ann-1",
            title = "Live Render API & Android Companion Ready",
            message = "Production API is healthy on Render. Switch between dark and light themes or configure any server URL in Settings.",
            pinned = true,
            createdBy = NamedRef("demo-owner", "Sandip Maitra"),
            createdAt = isoDate(-1, 9),
        ),
        WorkspaceAnnouncement(
            id = "ann-2",
            title = "Complete the Sprint Onboarding Course before Friday",
            message = "Head to the Learn tab to finish the 3-lesson LaunchPad onboarding track and claim your team certificate.",
            pinned = false,
            createdBy = NamedRef("demo-owner", "Sandip Maitra"),
            createdAt = isoDate(0, 8),
        ),
    )

    private val activities = mutableListOf(
        ActivityEntry(
            id = "act-1",
            actor = NamedRef("mem-4", "Rohan Das", "member"),
            actorName = "Rohan Das",
            action = "moved a task to done",
            entityType = "task",
            details = "Finalize Express JWT & Google OAuth verification",
            createdAt = Instant.now().minusSeconds(1800).toString(),
        ),
        ActivityEntry(
            id = "act-2",
            actor = NamedRef("demo-owner", "Sandip Maitra", "admin"),
            actorName = "Sandip Maitra",
            action = "posted an announcement",
            entityType = "announcement",
            details = "Live Render API & Android Companion Ready",
            createdAt = Instant.now().minusSeconds(7200).toString(),
        ),
        ActivityEntry(
            id = "act-3",
            actor = NamedRef("demo-owner", "Sandip Maitra", "admin"),
            actorName = "Sandip Maitra",
            action = "scheduled a calendar event",
            entityType = "event",
            details = "Hackathon Midpoint Mentor Review",
            createdAt = Instant.now().minusSeconds(14400).toString(),
        ),
    )

    private val notifications = mutableListOf(
        WorkspaceNotification(
            id = "not-1",
            type = "announcement",
            title = "New team announcement",
            message = "Live Render API & Android Companion Ready",
            link = "/announcements",
            readAt = null,
            createdAt = Instant.now().minusSeconds(3600).toString(),
        ),
        WorkspaceNotification(
            id = "not-2",
            type = "milestone",
            title = "A team milestone was added",
            message = "Android Beta Feature Freeze",
            link = "/milestones",
            readAt = null,
            createdAt = Instant.now().minusSeconds(9600).toString(),
        ),
        WorkspaceNotification(
            id = "not-3",
            type = "task",
            title = "A task was assigned to you",
            message = "Polish royal metallic cards & gold focus states",
            link = "/tasks",
            readAt = Instant.now().minusSeconds(20000).toString(),
            createdAt = Instant.now().minusSeconds(25000).toString(),
        ),
    )

    private val courses = mutableListOf(
        LearningCourse(
            id = "course-1",
            title = "Hackathon Sprint Playbook",
            description = "How our team ships scoped milestones cleanly under a 48-hour clock.",
            lessons = listOf(
                CourseLesson(
                    id = "les-1",
                    title = "1. Role Clarity & Project Scoping",
                    content = "Every project in LaunchPad isolates tasks, milestones, announcements, and learning tracks via X-Project-Id. Confirm your primary designation on the Dashboard so handoffs stay unambiguous.",
                    order = 0,
                ),
                CourseLesson(
                    id = "les-2",
                    title = "2. Daily Checkpoints & Task Hygiene",
                    content = "Keep tasks small enough to move from To Do to Done within half a day. Update your own task status directly from the Tasks tab so the shared Activity feed stays accurate without extra meetings.",
                    order = 1,
                ),
                CourseLesson(
                    id = "les-3",
                    title = "3. Demo Rehearsal & Verification",
                    content = "Freeze features 4 hours before judging. Verify auth, role separation, profile photos, and live data against the deployed server before recording backup screenshots.",
                    order = 2,
                ),
            ),
            progress = CourseProgress(
                completedCount = 2,
                lessonCount = 3,
                completedAt = null,
                completedLessonIds = listOf("les-1", "les-2"),
            ),
            createdAt = isoDate(-4),
        ),
        LearningCourse(
            id = "course-2",
            title = "LaunchPad API & Security Primer",
            description = "JWT headers, project-scoped middleware, and GridFS profile photo limits.",
            lessons = listOf(
                CourseLesson(
                    id = "les-21",
                    title = "1. JWT Bearer & Project Headers",
                    content = "Protected endpoints expect Authorization: Bearer <token> alongside X-Project-Id for workspace-scoped resources.",
                    order = 0,
                ),
                CourseLesson(
                    id = "les-22",
                    title = "2. Safe Photo Uploads",
                    content = "Profile photos validate raw JPEG, PNG, or WebP magic bytes up to 2 MB and serve through immutable GridFS tokens.",
                    order = 1,
                ),
            ),
            progress = CourseProgress(
                completedCount = 2,
                lessonCount = 2,
                completedAt = isoDate(-1),
                completedLessonIds = listOf("les-21", "les-22"),
            ),
            createdAt = isoDate(-6),
        ),
    )

    private fun pushActivity(action: String, entityType: String, details: String) {
        activities.add(
            0,
            ActivityEntry(
                id = "act-${UUID.randomUUID()}",
                actor = NamedRef(demoOwner.id, demoOwner.name, demoOwner.role),
                actorName = demoOwner.name,
                action = action,
                entityType = entityType,
                details = details,
                createdAt = Instant.now().toString(),
            )
        )
    }

    override suspend fun checkHealth() = HealthResponse("ok", "LaunchPad Demo Mode", "in-memory")

    override suspend fun login(email: String, password: String, asAdmin: Boolean) =
        AuthResult("demo-token", demoOwner)

    override suspend fun register(name: String, email: String, password: String) =
        AuthResult("demo-token", demoOwner.copy(name = name.ifBlank { demoOwner.name }, email = email.ifBlank { demoOwner.email }))

    override suspend fun loginWithGoogle(idToken: String) = AuthResult("demo-token", demoOwner)

    override suspend fun getMe(): UserProfile = demoOwner

    override suspend fun uploadProfilePhoto(bytes: ByteArray, mimeType: String): String = ""

    override suspend fun getProjects(): List<ProjectSummary> = projects.toList()

    override suspend fun createProject(name: String, description: String, leadEmail: String): ProjectSummary {
        val created = ProjectSummary(
            id = "proj-${UUID.randomUUID()}",
            name = name.trim(),
            description = description.trim(),
            lead = LeadSummary("lead-new", leadEmail.substringBefore("@"), leadEmail.trim()),
            memberCount = 1,
            primaryDesignation = "Lead",
            isLead = false,
            isOwner = true,
        )
        projects.add(created)
        return created
    }

    override suspend fun renameProject(projectId: String, name: String): ProjectSummary {
        val idx = projects.indexOfFirst { it.id == projectId }
        if (idx >= 0) {
            projects[idx] = projects[idx].copy(name = name.trim())
            return projects[idx]
        }
        return projects.first()
    }

    override suspend fun changeProjectLead(projectId: String, email: String): String {
        val idx = projects.indexOfFirst { it.id == projectId }
        if (idx >= 0) {
            projects[idx] = projects[idx].copy(
                lead = LeadSummary("lead-${UUID.randomUUID()}", email.substringBefore("@"), email.trim())
            )
        }
        return "Project lead updated."
    }

    override suspend fun addProjectMember(
        projectId: String,
        email: String,
        primaryDesignation: String,
        additionalDesignations: List<String>,
    ): String {
        roster.add(
            0,
            RosterMember(
                id = "mem-${UUID.randomUUID()}",
                name = email.substringBefore("@").replaceFirstChar { it.uppercase() },
                email = email.trim(),
                post = primaryDesignation,
                additionalDesignations = additionalDesignations,
                isProjectMember = true,
                isActive = true,
            )
        )
        return "Project membership saved."
    }

    override suspend fun getTeam(projectId: String): TeamResponse {
        val project = projects.firstOrNull { it.id == projectId } ?: projects.first()
        val team = mutableListOf(
            TeamMember(demoOwner.id, demoOwner.name, demoOwner.photo, "Lead", emptyList())
        )
        team.addAll(
            roster.filter { it.isActive && it.isProjectMember }.map {
                TeamMember(it.id, it.name, it.photo, it.post, it.additionalDesignations)
            }
        )
        return TeamResponse(success = true, project = project.name, members = team)
    }

    override suspend fun getRosterUsers(projectId: String, search: String, post: String): List<RosterMember> {
        val q = search.trim().lowercase()
        return roster.filter { member ->
            val matchQuery = q.isEmpty() || member.name.lowercase().contains(q) || member.email.lowercase().contains(q)
            val matchPost = post.isBlank() || member.post == post || member.additionalDesignations.contains(post)
            matchQuery && matchPost
        }
    }

    override suspend fun getAssignablePosts(projectId: String): List<String> = Designations.ALL_POSTS

    override suspend fun assignPrimaryPost(userId: String, post: String): String {
        val idx = roster.indexOfFirst { it.id == userId }
        if (idx >= 0) {
            roster[idx] = roster[idx].copy(
                post = post,
                additionalDesignations = roster[idx].additionalDesignations.filterNot { it == post },
                isProjectMember = true,
            )
        }
        return "Primary designation updated to $post."
    }

    override suspend fun assignAdditionalDesignations(userId: String, designations: List<String>): String {
        val idx = roster.indexOfFirst { it.id == userId }
        if (idx >= 0) {
            roster[idx] = roster[idx].copy(additionalDesignations = designations.distinct())
        }
        return "Additional designations updated."
    }

    override suspend fun setUserStatus(userId: String, isActive: Boolean): String {
        val idx = roster.indexOfFirst { it.id == userId }
        if (idx >= 0) {
            roster[idx] = roster[idx].copy(isActive = isActive)
        }
        return if (isActive) "Project membership activated." else "Project membership paused."
    }

    override suspend fun removeUserFromProject(userId: String): String {
        roster.removeAll { it.id == userId }
        return "Member removed from this project."
    }

    override suspend fun getTasks(projectId: String): List<WorkspaceTask> = tasks.toList()

    override suspend fun createTask(draft: TaskDraft): WorkspaceTask {
        val assignee = roster.firstOrNull { it.id == draft.assignedTo }
            ?.let { TaskAssignee(it.id, it.name, it.post) }
        val task = WorkspaceTask(
            id = "task-${UUID.randomUUID()}",
            title = draft.title.trim(),
            description = draft.description.trim(),
            project = draft.project.trim(),
            status = draft.status,
            dueDate = draft.dueDateIso,
            assignedTo = assignee,
            createdBy = NamedRef(demoOwner.id, demoOwner.name),
            createdAt = Instant.now().toString(),
        )
        tasks.add(0, task)
        pushActivity("created a task", "task", task.title)
        return task
    }

    override suspend fun updateTask(taskId: String, draft: TaskDraft): WorkspaceTask? {
        val idx = tasks.indexOfFirst { it.id == taskId }
        if (idx < 0) return null
        val assignee = roster.firstOrNull { it.id == draft.assignedTo }
            ?.let { TaskAssignee(it.id, it.name, it.post) }
        val updated = tasks[idx].copy(
            title = draft.title.trim(),
            description = draft.description.trim(),
            project = draft.project.trim(),
            status = draft.status,
            dueDate = draft.dueDateIso,
            assignedTo = assignee,
        )
        tasks[idx] = updated
        pushActivity("updated a task", "task", updated.title)
        return updated
    }

    override suspend fun updateTaskStatus(taskId: String, status: String): WorkspaceTask? {
        val idx = tasks.indexOfFirst { it.id == taskId }
        if (idx < 0) return null
        val updated = tasks[idx].copy(status = status)
        tasks[idx] = updated
        pushActivity("moved a task to $status", "task", updated.title)
        return updated
    }

    override suspend fun deleteTask(taskId: String) {
        val removed = tasks.firstOrNull { it.id == taskId }
        tasks.removeAll { it.id == taskId }
        if (removed != null) pushActivity("deleted a task", "task", removed.title)
    }

    override suspend fun getMilestones(projectId: String): List<WorkspaceMilestone> = milestones.toList()

    override suspend fun createMilestone(draft: MilestoneDraft): WorkspaceMilestone {
        val item = WorkspaceMilestone(
            id = "ms-${UUID.randomUUID()}",
            title = draft.title.trim(),
            description = draft.description.trim(),
            project = draft.project.trim(),
            dueDate = draft.dueDateIso,
            status = draft.status,
            createdBy = NamedRef(demoOwner.id, demoOwner.name),
        )
        milestones.add(0, item)
        pushActivity("added a milestone", "milestone", item.title)
        return item
    }

    override suspend fun updateMilestone(id: String, draft: MilestoneDraft): WorkspaceMilestone {
        val idx = milestones.indexOfFirst { it.id == id }
        val updated = milestones[idx].copy(
            title = draft.title.trim(),
            description = draft.description.trim(),
            project = draft.project.trim(),
            dueDate = draft.dueDateIso,
            status = draft.status,
        )
        milestones[idx] = updated
        pushActivity("updated a milestone", "milestone", updated.title)
        return updated
    }

    override suspend fun updateMilestoneStatus(id: String, status: String): WorkspaceMilestone {
        val idx = milestones.indexOfFirst { it.id == id }
        val updated = milestones[idx].copy(status = status)
        milestones[idx] = updated
        pushActivity("updated a milestone", "milestone", updated.title)
        return updated
    }

    override suspend fun deleteMilestone(id: String) {
        val removed = milestones.firstOrNull { it.id == id }
        milestones.removeAll { it.id == id }
        if (removed != null) pushActivity("removed a milestone", "milestone", removed.title)
    }

    override suspend fun getEvents(projectId: String): List<WorkspaceEvent> = events.toList()

    override suspend fun createEvent(draft: EventDraft): WorkspaceEvent {
        val item = WorkspaceEvent(
            id = "ev-${UUID.randomUUID()}",
            title = draft.title.trim(),
            description = draft.description.trim(),
            startsAt = draft.startsAtIso,
            endsAt = draft.endsAtIso,
            allDay = draft.allDay,
            type = draft.type,
            location = draft.location.trim(),
            createdBy = NamedRef(demoOwner.id, demoOwner.name),
        )
        events.add(0, item)
        pushActivity("scheduled a calendar event", "event", item.title)
        return item
    }

    override suspend fun updateEvent(id: String, draft: EventDraft): WorkspaceEvent {
        val idx = events.indexOfFirst { it.id == id }
        val updated = events[idx].copy(
            title = draft.title.trim(),
            description = draft.description.trim(),
            startsAt = draft.startsAtIso,
            endsAt = draft.endsAtIso,
            allDay = draft.allDay,
            type = draft.type,
            location = draft.location.trim(),
        )
        events[idx] = updated
        pushActivity("updated a calendar event", "event", updated.title)
        return updated
    }

    override suspend fun deleteEvent(id: String) {
        val removed = events.firstOrNull { it.id == id }
        events.removeAll { it.id == id }
        if (removed != null) pushActivity("cancelled a calendar event", "event", removed.title)
    }

    override suspend fun getAnnouncements(projectId: String): List<WorkspaceAnnouncement> =
        announcements.sortedByDescending { it.pinned }

    override suspend fun createAnnouncement(draft: AnnouncementDraft): WorkspaceAnnouncement {
        val item = WorkspaceAnnouncement(
            id = "ann-${UUID.randomUUID()}",
            title = draft.title.trim(),
            message = draft.message.trim(),
            pinned = draft.pinned,
            createdBy = NamedRef(demoOwner.id, demoOwner.name),
            createdAt = Instant.now().toString(),
        )
        announcements.add(0, item)
        pushActivity("posted an announcement", "announcement", item.title)
        return item
    }

    override suspend fun updateAnnouncement(id: String, draft: AnnouncementDraft): WorkspaceAnnouncement {
        val idx = announcements.indexOfFirst { it.id == id }
        val updated = announcements[idx].copy(
            title = draft.title.trim(),
            message = draft.message.trim(),
            pinned = draft.pinned,
        )
        announcements[idx] = updated
        pushActivity("updated an announcement", "announcement", updated.title)
        return updated
    }

    override suspend fun deleteAnnouncement(id: String) {
        val removed = announcements.firstOrNull { it.id == id }
        announcements.removeAll { it.id == id }
        if (removed != null) pushActivity("removed an announcement", "announcement", removed.title)
    }

    override suspend fun getActivity(projectId: String): List<ActivityEntry> = activities.toList()

    override suspend fun getNotifications(projectId: String): NotificationsBundle =
        NotificationsBundle(notifications.toList(), notifications.count { !it.isRead })

    override suspend fun markNotificationRead(id: String) {
        val idx = notifications.indexOfFirst { it.id == id }
        if (idx >= 0 && !notifications[idx].isRead) {
            notifications[idx] = notifications[idx].copy(readAt = Instant.now().toString())
        }
    }

    override suspend fun markAllNotificationsRead() {
        val now = Instant.now().toString()
        for (i in notifications.indices) {
            if (!notifications[i].isRead) {
                notifications[i] = notifications[i].copy(readAt = now)
            }
        }
    }

    override suspend fun sendTeamMessage(title: String, message: String): Int {
        notifications.add(
            0,
            WorkspaceNotification(
                id = "not-${UUID.randomUUID()}",
                type = "team_message",
                title = title.trim(),
                message = message.trim(),
                createdBy = NamedRef(demoOwner.id, demoOwner.name, demoOwner.role),
                readAt = null,
                createdAt = Instant.now().toString(),
            )
        )
        return roster.count { it.isActive && it.isProjectMember }
    }

    override suspend fun getCourses(projectId: String): List<LearningCourse> = courses.toList()

    override suspend fun createCourse(draft: CourseDraft) {
        val lessons = draft.lessons.mapIndexed { idx, l ->
            CourseLesson(id = "les-${UUID.randomUUID()}", title = l.title.trim(), content = l.content.trim(), order = idx)
        }
        courses.add(
            0,
            LearningCourse(
                id = "course-${UUID.randomUUID()}",
                title = draft.title.trim(),
                description = draft.description.trim(),
                lessons = lessons,
                progress = CourseProgress(0, lessons.size, null, emptyList()),
                createdAt = Instant.now().toString(),
            )
        )
    }

    override suspend fun completeLesson(courseId: String, lessonId: String): LessonCompleteResponse {
        val idx = courses.indexOfFirst { it.id == courseId }
        if (idx < 0) return LessonCompleteResponse(false)
        val course = courses[idx]
        val nextIds = (course.progress.completedLessonIds + lessonId).distinct()
        val allDone = course.lessons.all { nextIds.contains(it.id) }
        val completedAt = if (allDone) course.progress.completedAt ?: Instant.now().toString() else null
        courses[idx] = course.copy(
            progress = course.progress.copy(
                completedCount = nextIds.size,
                lessonCount = course.lessons.size,
                completedAt = completedAt,
                completedLessonIds = nextIds,
            )
        )
        return LessonCompleteResponse(true, nextIds, completedAt)
    }

    override suspend fun getCertificate(courseId: String): CourseCertificate {
        val course = courses.first { it.id == courseId }
        return CourseCertificate(
            id = "${course.id}-${demoOwner.id}",
            learner = demoOwner.name,
            course = course.title,
            project = projects.first().name,
            completedAt = course.progress.completedAt ?: Instant.now().toString(),
        )
    }
}
