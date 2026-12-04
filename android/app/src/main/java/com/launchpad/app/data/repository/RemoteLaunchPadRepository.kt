package com.launchpad.app.data.repository

import com.launchpad.app.data.model.ActivityEntry
import com.launchpad.app.data.model.AnnouncementDraft
import com.launchpad.app.data.model.CertificationDraft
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
import com.launchpad.app.data.model.WorkspaceTask
import com.launchpad.app.data.remote.ApiException
import com.launchpad.app.data.remote.LaunchPadApiClient

class RemoteLaunchPadRepository(
    private val api: LaunchPadApiClient,
) : LaunchPadRepository {
    override suspend fun checkHealth(): HealthResponse = api.checkHealth()

    override suspend fun login(email: String, password: String, asAdmin: Boolean): AuthResult {
        val res = api.login(email, password, asAdmin)
        return AuthResult(res.token, res.user)
    }

    override suspend fun register(name: String, email: String, password: String): AuthResult {
        val res = api.register(name, email, password)
        return AuthResult(res.token, res.user)
    }

    override suspend fun loginWithGoogle(idToken: String): AuthResult {
        val res = api.loginWithGoogle(idToken)
        return AuthResult(res.token, res.user)
    }

    override suspend fun getMe(): UserProfile = api.getMe().user

    override suspend fun uploadProfilePhoto(bytes: ByteArray, mimeType: String): String =
        api.uploadProfilePhoto(bytes, mimeType).photo

    override suspend fun getProjects(): List<ProjectSummary> = api.getProjects().projects

    override suspend fun createProject(name: String, description: String, leadEmail: String): ProjectSummary =
        api.createProject(name, description, leadEmail).project
            ?: throw ApiException(0, "The server did not return the created project.")

    override suspend fun renameProject(projectId: String, name: String): ProjectSummary =
        api.renameProject(projectId, name).project
            ?: throw ApiException(0, "The server did not return the updated project.")

    override suspend fun changeProjectLead(projectId: String, email: String): String =
        api.changeProjectLead(projectId, email).message.ifBlank { "Project lead updated." }

    override suspend fun addProjectMember(
        projectId: String,
        email: String,
        primaryDesignation: String,
        additionalDesignations: List<String>,
    ): String = api.addProjectMember(projectId, email, primaryDesignation, additionalDesignations)
        .message.ifBlank { "Project membership saved." }

    override suspend fun getTeam(projectId: String): TeamResponse = api.getProjectTeam(projectId)

    override suspend fun getRosterUsers(projectId: String, search: String, post: String): List<RosterMember> =
        api.getUsers(search = search, post = post, projectId = projectId).users

    override suspend fun getAssignablePosts(projectId: String): List<String> =
        api.getPosts(projectId).posts

    override suspend fun assignPrimaryPost(userId: String, post: String): String =
        api.assignPrimaryPost(userId, post).message.ifBlank { "Designation updated." }

    override suspend fun assignAdditionalDesignations(userId: String, designations: List<String>): String =
        api.assignAdditionalDesignations(userId, designations).message.ifBlank { "Additional designations updated." }

    override suspend fun setUserStatus(userId: String, isActive: Boolean): String =
        api.setUserStatus(userId, isActive).message.ifBlank { "Access updated." }

    override suspend fun removeUserFromProject(userId: String): String =
        api.removeUserFromProject(userId).message.ifBlank { "Member removed from project." }

    override suspend fun getTasks(projectId: String): List<WorkspaceTask> =
        api.getTasks(projectId).tasks

    override suspend fun createTask(draft: TaskDraft): WorkspaceTask? = api.createTask(draft)

    override suspend fun updateTask(taskId: String, draft: TaskDraft): WorkspaceTask? =
        api.updateTask(taskId, draft)

    override suspend fun updateTaskStatus(taskId: String, status: String): WorkspaceTask? =
        api.updateTaskStatus(taskId, status)

    override suspend fun deleteTask(taskId: String) {
        api.deleteTask(taskId)
    }

    override suspend fun getMilestones(projectId: String): List<WorkspaceMilestone> =
        api.getMilestones(projectId).milestones

    override suspend fun createMilestone(draft: MilestoneDraft): WorkspaceMilestone =
        api.createMilestone(draft).milestone
            ?: throw ApiException(0, "The server did not return the saved milestone.")

    override suspend fun updateMilestone(id: String, draft: MilestoneDraft): WorkspaceMilestone =
        api.updateMilestone(id, draft).milestone
            ?: throw ApiException(0, "The server did not return the updated milestone.")

    override suspend fun updateMilestoneStatus(id: String, status: String): WorkspaceMilestone =
        api.updateMilestoneStatus(id, status).milestone
            ?: throw ApiException(0, "The server did not return the updated milestone.")

    override suspend fun deleteMilestone(id: String) {
        api.deleteMilestone(id)
    }

    override suspend fun getEvents(projectId: String): List<WorkspaceEvent> =
        api.getEvents(projectId = projectId).events

    override suspend fun createEvent(draft: EventDraft): WorkspaceEvent =
        api.createEvent(draft).event
            ?: throw ApiException(0, "The server did not return the scheduled event.")

    override suspend fun updateEvent(id: String, draft: EventDraft): WorkspaceEvent =
        api.updateEvent(id, draft).event
            ?: throw ApiException(0, "The server did not return the updated event.")

    override suspend fun deleteEvent(id: String) {
        api.deleteEvent(id)
    }

    override suspend fun getAnnouncements(projectId: String): List<WorkspaceAnnouncement> =
        api.getAnnouncements(projectId).announcements

    override suspend fun createAnnouncement(draft: AnnouncementDraft): WorkspaceAnnouncement =
        api.createAnnouncement(draft).announcement
            ?: throw ApiException(0, "The server did not return the published announcement.")

    override suspend fun updateAnnouncement(id: String, draft: AnnouncementDraft): WorkspaceAnnouncement =
        api.updateAnnouncement(id, draft).announcement
            ?: throw ApiException(0, "The server did not return the updated announcement.")

    override suspend fun deleteAnnouncement(id: String) {
        api.deleteAnnouncement(id)
    }

    override suspend fun getActivity(projectId: String): List<ActivityEntry> =
        api.getActivity(projectId).activity

    override suspend fun getNotifications(projectId: String): NotificationsBundle {
        val res = api.getNotifications(projectId)
        return NotificationsBundle(res.notifications, res.unreadCount)
    }

    override suspend fun markNotificationRead(id: String) {
        api.markNotificationRead(id)
    }

    override suspend fun markAllNotificationsRead() {
        api.markAllNotificationsRead()
    }

    override suspend fun sendTeamMessage(title: String, message: String): Int =
        api.sendTeamMessage(title, message).recipientCount

    override suspend fun getProjectLeads(projectId: String): List<ProjectLeadOption> =
        api.getProjectLeads(projectId).leads

    override suspend fun sendLeadMessage(
        title: String,
        message: String,
        sendToAll: Boolean,
        recipientIds: List<String>,
    ): Int = api.sendLeadMessage(title, message, sendToAll, recipientIds).recipientCount

    override suspend fun getCertifications(projectId: String): CertificationsBundle {
        val res = api.getCertifications(projectId)
        return CertificationsBundle(res.certifications, res.access, res.memberPermissions)
    }

    override suspend fun createCertification(draft: CertificationDraft): ProjectCertification =
        api.createCertification(draft).certification
            ?: throw ApiException(0, "The server did not return the saved certificate.")

    override suspend fun updateCertification(id: String, draft: CertificationDraft): ProjectCertification =
        api.updateCertification(id, draft).certification
            ?: throw ApiException(0, "The server did not return the updated certificate.")

    override suspend fun deleteCertification(id: String) {
        api.deleteCertification(id)
    }

    override suspend fun addCertificationComment(id: String, text: String): ProjectCertification =
        api.addCertificationComment(id, text).certification
            ?: throw ApiException(0, "The server did not return the updated certificate.")

    override suspend fun deleteCertificationComment(id: String, commentId: String): ProjectCertification =
        api.deleteCertificationComment(id, commentId).certification
            ?: throw ApiException(0, "The server did not return the updated certificate.")

    override suspend fun updateCertificationDefaultAccess(defaultAccess: String): CertificationsBundle {
        val res = api.updateCertificationDefaultAccess(defaultAccess)
        val latest = api.getCertifications()
        return CertificationsBundle(latest.certifications, res.access, res.memberPermissions)
    }

    override suspend fun updateCertificationMemberAccess(userId: String, access: String): CertificationsBundle {
        val res = api.updateCertificationMemberAccess(userId, access)
        val latest = api.getCertifications()
        return CertificationsBundle(latest.certifications, res.access, res.memberPermissions)
    }
}
