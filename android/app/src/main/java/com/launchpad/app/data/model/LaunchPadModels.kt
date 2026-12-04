package com.launchpad.app.data.model

import kotlinx.serialization.SerialName
import kotlinx.serialization.Serializable

@Serializable
data class ApiErrorResponse(
    val success: Boolean = false,
    val message: String = "Request failed",
)

@Serializable
data class HealthResponse(
    val status: String = "",
    val app: String = "",
    val database: String = "",
)

@Serializable
data class AuthResponse(
    val success: Boolean = false,
    val token: String = "",
    val user: UserProfile = UserProfile(),
)

@Serializable
data class MeResponse(
    val success: Boolean = false,
    val user: UserProfile = UserProfile(),
)

@Serializable
data class UserProfile(
    @SerialName("_id") val id: String = "",
    val name: String = "",
    val email: String = "",
    val role: String = "member",
    val post: String = "Unassigned",
    val photo: String? = null,
    val currentProject: String? = null,
) {
    val isAdmin: Boolean get() = role == "admin"
    val firstName: String get() = name.trim().split(Regex("\\s+")).firstOrNull().orEmpty().ifEmpty { "Member" }
}

@Serializable
data class LeadSummary(
    @SerialName("_id") val id: String = "",
    val name: String = "",
    val email: String = "",
    val photo: String? = null,
)

@Serializable
data class ProjectSummary(
    @SerialName("_id") val id: String = "",
    val name: String = "",
    val description: String = "",
    val lead: LeadSummary? = null,
    val memberCount: Int = 0,
    val primaryDesignation: String = "",
    val additionalDesignations: List<String> = emptyList(),
    val isLead: Boolean = false,
    val isOwner: Boolean = false,
    val canSendTeamMessages: Boolean = false,
)

@Serializable
data class ProjectsResponse(
    val success: Boolean = false,
    val projects: List<ProjectSummary> = emptyList(),
)

@Serializable
data class ProjectCreateResponse(
    val success: Boolean = false,
    val project: ProjectSummary? = null,
)

@Serializable
data class TeamMember(
    @SerialName("_id") val id: String = "",
    val name: String = "",
    val photo: String? = null,
    val post: String = "Unassigned",
    val additionalDesignations: List<String> = emptyList(),
)

@Serializable
data class TeamResponse(
    val success: Boolean = false,
    val project: String = "",
    val members: List<TeamMember> = emptyList(),
)

@Serializable
data class RosterMember(
    @SerialName("_id") val id: String = "",
    val name: String = "",
    val email: String = "",
    val role: String = "member",
    val post: String = "Unassigned",
    val additionalDesignations: List<String> = emptyList(),
    val photo: String? = null,
    val isProjectMember: Boolean = false,
    val isActive: Boolean = true,
)

@Serializable
data class UsersResponse(
    val success: Boolean = false,
    val count: Int = 0,
    val users: List<RosterMember> = emptyList(),
)

@Serializable
data class PostsResponse(
    val success: Boolean = false,
    val posts: List<String> = emptyList(),
)

@Serializable
data class PhotoUploadResponse(
    val success: Boolean = false,
    val photo: String = "",
)

@Serializable
data class TaskAssignee(
    @SerialName("_id") val id: String = "",
    val name: String = "",
    val post: String = "Unassigned",
)

@Serializable
data class NamedRef(
    @SerialName("_id") val id: String = "",
    val name: String = "",
    val role: String? = null,
)

@Serializable
data class WorkspaceTask(
    @SerialName("_id") val id: String = "",
    val title: String = "",
    val description: String = "",
    val project: String = "",
    val status: String = "todo", // todo, in-progress, done
    val dueDate: String? = null,
    val assignedTo: TaskAssignee? = null,
    val createdBy: NamedRef? = null,
    val createdAt: String? = null,
)

@Serializable
data class TasksResponse(
    val success: Boolean = false,
    val tasks: List<WorkspaceTask> = emptyList(),
)

@Serializable
data class WorkspaceMilestone(
    @SerialName("_id") val id: String = "",
    val title: String = "",
    val description: String = "",
    val project: String = "",
    val dueDate: String = "",
    val status: String = "planned", // planned, in-progress, completed
    val createdBy: NamedRef? = null,
)

@Serializable
data class MilestonesResponse(
    val success: Boolean = false,
    val milestones: List<WorkspaceMilestone> = emptyList(),
)

@Serializable
data class MilestoneResponse(
    val success: Boolean = false,
    val milestone: WorkspaceMilestone? = null,
)

@Serializable
data class WorkspaceEvent(
    @SerialName("_id") val id: String = "",
    val title: String = "",
    val description: String = "",
    val startsAt: String = "",
    val endsAt: String = "",
    val allDay: Boolean = false,
    val type: String = "team", // hackathon, meeting, deadline, team
    val location: String = "",
    val createdBy: NamedRef? = null,
)

@Serializable
data class EventsResponse(
    val success: Boolean = false,
    val events: List<WorkspaceEvent> = emptyList(),
)

@Serializable
data class EventResponse(
    val success: Boolean = false,
    val event: WorkspaceEvent? = null,
)

@Serializable
data class WorkspaceAnnouncement(
    @SerialName("_id") val id: String = "",
    val title: String = "",
    val message: String = "",
    val pinned: Boolean = false,
    val createdBy: NamedRef? = null,
    val createdAt: String? = null,
)

@Serializable
data class AnnouncementsResponse(
    val success: Boolean = false,
    val announcements: List<WorkspaceAnnouncement> = emptyList(),
)

@Serializable
data class AnnouncementResponse(
    val success: Boolean = false,
    val announcement: WorkspaceAnnouncement? = null,
)

@Serializable
data class ActivityEntry(
    @SerialName("_id") val id: String = "",
    val actor: NamedRef? = null,
    val actorName: String = "",
    val action: String = "",
    val entityType: String = "task", // task, milestone, event, announcement
    val details: String = "",
    val createdAt: String? = null,
)

@Serializable
data class ActivityResponse(
    val success: Boolean = false,
    val activity: List<ActivityEntry> = emptyList(),
)

@Serializable
data class WorkspaceNotification(
    @SerialName("_id") val id: String = "",
    val type: String = "task", // task, milestone, event, announcement, team_message, member_joined, member_left
    val title: String = "",
    val message: String = "",
    val link: String = "",
    val createdBy: NamedRef? = null,
    val readAt: String? = null,
    val createdAt: String? = null,
) {
    val isRead: Boolean get() = !readAt.isNullOrBlank()
}

@Serializable
data class TeamMessageResponse(
    val success: Boolean = false,
    val recipientCount: Int = 0,
)

@Serializable
data class NotificationsResponse(
    val success: Boolean = false,
    val notifications: List<WorkspaceNotification> = emptyList(),
    val unreadCount: Int = 0,
)

@Serializable
data class NotificationResponse(
    val success: Boolean = false,
    val notification: WorkspaceNotification? = null,
)

@Serializable
data class ProjectLeadOption(
    @SerialName("_id") val id: String = "",
    val name: String = "",
    val photo: String? = null,
    val post: String = "Lead",
    val additionalDesignations: List<String> = emptyList(),
    val isPrimaryLead: Boolean = false,
)

@Serializable
data class ProjectLeadsResponse(
    val success: Boolean = false,
    val project: String = "",
    val leads: List<ProjectLeadOption> = emptyList(),
    val totalLeadsCount: Int = 0,
)

@Serializable
data class LeadMessageResponse(
    val success: Boolean = false,
    val recipientCount: Int = 0,
)

@Serializable
data class CertificationUploader(
    @SerialName("_id") val id: String = "",
    val name: String = "",
    val email: String = "",
    val photo: String? = null,
)

@Serializable
data class CertificationComment(
    @SerialName("_id") val id: String = "",
    val author: NamedRef? = null,
    val authorName: String = "",
    val text: String = "",
    val createdAt: String? = null,
)

@Serializable
data class ProjectCertification(
    @SerialName("_id") val id: String = "",
    val title: String = "",
    val eventName: String = "",
    val driveUrl: String = "",
    val issuedAt: String? = null,
    val notes: String = "",
    val uploadedBy: CertificationUploader? = null,
    val comments: List<CertificationComment> = emptyList(),
    val createdAt: String? = null,
)

@Serializable
data class CertificationAccessInfo(
    val level: String = "view",
    val defaultAccess: String = "view",
    val isLead: Boolean = false,
    val canUpload: Boolean = true,
    val canComment: Boolean = false,
    val canEdit: Boolean = false,
    val canRemoveAny: Boolean = false,
    val canManageAccess: Boolean = false,
)

@Serializable
data class CertificationMemberPermission(
    @SerialName("_id") val id: String = "",
    val name: String = "",
    val email: String = "",
    val photo: String? = null,
    val post: String = "Unassigned",
    val access: String = "",
    val effectiveAccess: String = "view",
)

@Serializable
data class CertificationsResponse(
    val success: Boolean = false,
    val certifications: List<ProjectCertification> = emptyList(),
    val access: CertificationAccessInfo = CertificationAccessInfo(),
    val memberPermissions: List<CertificationMemberPermission> = emptyList(),
)

@Serializable
data class CertificationResponse(
    val success: Boolean = false,
    val certification: ProjectCertification? = null,
)

@Serializable
data class CertificationAccessResponse(
    val success: Boolean = false,
    val defaultAccess: String = "view",
    val access: CertificationAccessInfo = CertificationAccessInfo(),
    val memberPermissions: List<CertificationMemberPermission> = emptyList(),
)

@Serializable
data class MessageResponse(
    val success: Boolean = false,
    val message: String = "",
)

// Request DTOs
data class TaskDraft(
    val title: String,
    val description: String = "",
    val project: String = "",
    val status: String = "todo",
    val assignedTo: String? = null,
    val dueDateIso: String? = null,
)

data class MilestoneDraft(
    val title: String,
    val description: String = "",
    val project: String = "",
    val dueDateIso: String,
    val status: String = "planned",
)

data class EventDraft(
    val title: String,
    val description: String = "",
    val startsAtIso: String,
    val endsAtIso: String,
    val allDay: Boolean = false,
    val type: String = "team",
    val location: String = "",
)

data class AnnouncementDraft(
    val title: String,
    val message: String,
    val pinned: Boolean = false,
)

data class CertificationDraft(
    val title: String,
    val eventName: String = "",
    val driveUrl: String,
    val issuedAtIso: String? = null,
    val notes: String = "",
)

enum class AppThemeMode(val value: String, val label: String) {
    DARK("dark", "Dark"),
    LIGHT("light", "Light"),
    SYSTEM("system", "System");

    companion object {
        fun fromValue(value: String?): AppThemeMode =
            entries.firstOrNull { it.value == value } ?: DARK
    }
}
