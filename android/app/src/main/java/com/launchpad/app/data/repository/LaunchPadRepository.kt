package com.launchpad.app.data.repository

import com.launchpad.app.data.model.ActivityEntry
import com.launchpad.app.data.model.AnnouncementDraft
import com.launchpad.app.data.model.CertificationAccessInfo
import com.launchpad.app.data.model.CertificationDraft
import com.launchpad.app.data.model.CertificationMemberPermission
import com.launchpad.app.data.model.EventDraft
import com.launchpad.app.data.model.HealthResponse
import com.launchpad.app.data.model.MilestoneDraft
import com.launchpad.app.data.model.ProjectCertification
import com.launchpad.app.data.model.ProjectLeadOption
import com.launchpad.app.data.model.ProjectSummary
import com.launchpad.app.data.model.RosterMember
import com.launchpad.app.data.model.TaskDraft
import com.launchpad.app.data.model.TeamResponse
import com.launchpad.app.data.model.UserProfile
import com.launchpad.app.data.model.WorkspaceAnnouncement
import com.launchpad.app.data.model.WorkspaceEvent
import com.launchpad.app.data.model.WorkspaceMilestone
import com.launchpad.app.data.model.WorkspaceNotification
import com.launchpad.app.data.model.WorkspaceTask

data class AuthResult(
    val token: String,
    val user: UserProfile,
)

data class NotificationsBundle(
    val notifications: List<WorkspaceNotification>,
    val unreadCount: Int,
)

data class CertificationsBundle(
    val certifications: List<ProjectCertification>,
    val access: CertificationAccessInfo,
    val memberPermissions: List<CertificationMemberPermission>,
)

interface LaunchPadRepository {
    suspend fun checkHealth(): HealthResponse
    suspend fun login(email: String, password: String, asAdmin: Boolean): AuthResult
    suspend fun register(name: String, email: String, password: String): AuthResult
    suspend fun loginWithGoogle(idToken: String): AuthResult
    suspend fun getMe(): UserProfile
    suspend fun uploadProfilePhoto(bytes: ByteArray, mimeType: String): String

    suspend fun getProjects(): List<ProjectSummary>
    suspend fun createProject(name: String, description: String, leadEmail: String): ProjectSummary
    suspend fun renameProject(projectId: String, name: String): ProjectSummary
    suspend fun changeProjectLead(projectId: String, email: String): String
    suspend fun addProjectMember(
        projectId: String,
        email: String,
        primaryDesignation: String,
        additionalDesignations: List<String>,
    ): String

    suspend fun getTeam(projectId: String): TeamResponse
    suspend fun getRosterUsers(projectId: String, search: String = "", post: String = ""): List<RosterMember>
    suspend fun getAssignablePosts(projectId: String): List<String>
    suspend fun assignPrimaryPost(userId: String, post: String): String
    suspend fun assignAdditionalDesignations(userId: String, designations: List<String>): String
    suspend fun setUserStatus(userId: String, isActive: Boolean): String
    suspend fun removeUserFromProject(userId: String): String

    suspend fun getTasks(projectId: String): List<WorkspaceTask>
    suspend fun createTask(draft: TaskDraft): WorkspaceTask?
    suspend fun updateTask(taskId: String, draft: TaskDraft): WorkspaceTask?
    suspend fun updateTaskStatus(taskId: String, status: String): WorkspaceTask?
    suspend fun deleteTask(taskId: String)

    suspend fun getMilestones(projectId: String): List<WorkspaceMilestone>
    suspend fun createMilestone(draft: MilestoneDraft): WorkspaceMilestone
    suspend fun updateMilestone(id: String, draft: MilestoneDraft): WorkspaceMilestone
    suspend fun updateMilestoneStatus(id: String, status: String): WorkspaceMilestone
    suspend fun deleteMilestone(id: String)

    suspend fun getEvents(projectId: String): List<WorkspaceEvent>
    suspend fun createEvent(draft: EventDraft): WorkspaceEvent
    suspend fun updateEvent(id: String, draft: EventDraft): WorkspaceEvent
    suspend fun deleteEvent(id: String)

    suspend fun getAnnouncements(projectId: String): List<WorkspaceAnnouncement>
    suspend fun createAnnouncement(draft: AnnouncementDraft): WorkspaceAnnouncement
    suspend fun updateAnnouncement(id: String, draft: AnnouncementDraft): WorkspaceAnnouncement
    suspend fun deleteAnnouncement(id: String)

    suspend fun getActivity(projectId: String): List<ActivityEntry>
    suspend fun getNotifications(projectId: String): NotificationsBundle
    suspend fun markNotificationRead(id: String)
    suspend fun markAllNotificationsRead()
    suspend fun sendTeamMessage(title: String, message: String): Int
    suspend fun getProjectLeads(projectId: String): List<ProjectLeadOption>
    suspend fun sendLeadMessage(
        title: String,
        message: String,
        sendToAll: Boolean,
        recipientIds: List<String>,
    ): Int

    suspend fun getCertifications(projectId: String): CertificationsBundle
    suspend fun createCertification(draft: CertificationDraft): ProjectCertification
    suspend fun updateCertification(id: String, draft: CertificationDraft): ProjectCertification
    suspend fun deleteCertification(id: String)
    suspend fun addCertificationComment(id: String, text: String): ProjectCertification
    suspend fun deleteCertificationComment(id: String, commentId: String): ProjectCertification
    suspend fun updateCertificationDefaultAccess(defaultAccess: String): CertificationsBundle
    suspend fun updateCertificationMemberAccess(userId: String, access: String): CertificationsBundle
}
