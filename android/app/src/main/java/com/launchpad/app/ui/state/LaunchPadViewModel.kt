package com.launchpad.app.ui.state

import androidx.lifecycle.ViewModel
import androidx.lifecycle.ViewModelProvider
import androidx.lifecycle.viewModelScope
import com.launchpad.app.BuildConfig
import com.launchpad.app.data.local.SessionPreferences
import com.launchpad.app.data.model.ActivityEntry
import com.launchpad.app.data.model.AnnouncementDraft
import com.launchpad.app.data.model.AppThemeMode
import com.launchpad.app.data.model.CertificationAccessInfo
import com.launchpad.app.data.model.CertificationDraft
import com.launchpad.app.data.model.CertificationMemberPermission
import com.launchpad.app.data.model.EventDraft
import com.launchpad.app.data.model.MilestoneDraft
import com.launchpad.app.data.model.ProjectCertification
import com.launchpad.app.data.model.ProjectLeadOption
import com.launchpad.app.data.model.ProjectSummary
import com.launchpad.app.data.model.RosterMember
import com.launchpad.app.data.model.TaskDraft
import com.launchpad.app.data.model.TeamMember
import com.launchpad.app.data.model.UserProfile
import com.launchpad.app.data.model.WorkspaceAnnouncement
import com.launchpad.app.data.model.WorkspaceEvent
import com.launchpad.app.data.model.WorkspaceMilestone
import com.launchpad.app.data.model.WorkspaceNotification
import com.launchpad.app.data.model.WorkspaceTask
import com.launchpad.app.data.remote.LaunchPadApiClient
import com.launchpad.app.data.repository.DemoLaunchPadRepository
import com.launchpad.app.data.repository.LaunchPadRepository
import com.launchpad.app.data.repository.RemoteLaunchPadRepository
import com.launchpad.app.domain.ConsentRecord
import com.launchpad.app.domain.Designations
import java.time.Instant
import kotlinx.coroutines.async
import kotlinx.coroutines.coroutineScope
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

data class LaunchPadUiState(
    val initialized: Boolean = false,
    val themeMode: AppThemeMode = AppThemeMode.DARK,
    val apiBaseUrl: String = BuildConfig.DEFAULT_API_URL,
    val demoMode: Boolean = false,
    val serverHealthLabel: String? = null,
    val serverHealthOk: Boolean? = null,
    val checkingHealth: Boolean = false,

    val user: UserProfile? = null,
    val authBusy: Boolean = false,
    val authError: String? = null,
    val photoUploading: Boolean = false,

    val projects: List<ProjectSummary> = emptyList(),
    val activeProjectId: String = "",
    val projectsLoading: Boolean = false,

    val workspaceLoading: Boolean = false,
    val workspaceError: String? = null,
    val isRefreshing: Boolean = false,
    val actionBusy: Boolean = false,
    val snackbarMessage: String? = null,

    val teamProjectName: String = "",
    val teamMembers: List<TeamMember> = emptyList(),
    val tasks: List<WorkspaceTask> = emptyList(),
    val milestones: List<WorkspaceMilestone> = emptyList(),
    val events: List<WorkspaceEvent> = emptyList(),
    val announcements: List<WorkspaceAnnouncement> = emptyList(),
    val activity: List<ActivityEntry> = emptyList(),
    val notifications: List<WorkspaceNotification> = emptyList(),
    val unreadNotificationsCount: Int = 0,
    val projectLeads: List<ProjectLeadOption> = emptyList(),
    val certifications: List<ProjectCertification> = emptyList(),
    val certificationAccess: CertificationAccessInfo = CertificationAccessInfo(),
    val certificationMemberPermissions: List<CertificationMemberPermission> = emptyList(),

    val rosterUsers: List<RosterMember> = emptyList(),
    val assignablePosts: List<String> = Designations.ALL_POSTS,
    val consentRecord: ConsentRecord = ConsentRecord(),
) {
    val activeProject: ProjectSummary?
        get() = projects.firstOrNull { it.id == activeProjectId } ?: projects.firstOrNull()

    val isWorkspaceOwner: Boolean
        get() = user?.isAdmin == true

    val canManageProject: Boolean
        get() = isWorkspaceOwner || activeProject?.isLead == true

    val canSendTeamMessages: Boolean
        get() = canManageProject || activeProject?.canSendTeamMessages == true

    fun resolvePhoto(photoPath: String?): String? =
        SessionPreferences.resolvePhotoUrl(apiBaseUrl, photoPath)
}

class LaunchPadViewModel(
    private val preferences: SessionPreferences,
) : ViewModel() {

    private val _uiState = MutableStateFlow(LaunchPadUiState())
    val uiState: StateFlow<LaunchPadUiState> = _uiState.asStateFlow()

    @Volatile
    private var currentToken: String = ""

    @Volatile
    private var currentApiUrl: String = BuildConfig.DEFAULT_API_URL

    @Volatile
    private var currentProjectId: String = ""

    private val apiClient = LaunchPadApiClient(
        baseUrlProvider = { currentApiUrl },
        tokenProvider = { currentToken },
        projectIdProvider = { currentProjectId },
        onUnauthorized = {
            viewModelScope.launch {
                logout("Your session expired. Sign in again to continue.")
            }
        },
    )

    private val remoteRepository = RemoteLaunchPadRepository(apiClient)
    private var demoRepository = DemoLaunchPadRepository()

    private val repo: LaunchPadRepository
        get() = if (_uiState.value.demoMode) demoRepository else remoteRepository

    init {
        restoreSession()
    }

    private fun restoreSession() {
        viewModelScope.launch {
            val stored = preferences.current()
            currentToken = stored.token
            currentApiUrl = stored.apiBaseUrl
            currentProjectId = stored.activeProjectId

            _uiState.update {
                it.copy(
                    themeMode = stored.themeMode,
                    apiBaseUrl = stored.apiBaseUrl,
                    demoMode = stored.demoMode,
                    consentRecord = stored.consentRecord,
                )
            }

            when {
                stored.demoMode -> {
                    enterDemoWorkspace(silent = true)
                    _uiState.update { it.copy(initialized = true) }
                }

                stored.token.isNotBlank() -> {
                    runCatching { remoteRepository.getMe() }
                        .onSuccess { profile ->
                            _uiState.update { it.copy(user = profile, initialized = true) }
                            refreshProjectsAndWorkspace(stored.activeProjectId)
                        }
                        .onFailure {
                            currentToken = ""
                            preferences.clearSession()
                            _uiState.update { it.copy(user = null, initialized = true) }
                        }
                }

                else -> {
                    _uiState.update { it.copy(initialized = true) }
                    checkServerHealth()
                }
            }
        }
    }

    fun consumeSnackbar() {
        _uiState.update { it.copy(snackbarMessage = null) }
    }

    fun clearAuthError() {
        _uiState.update { it.copy(authError = null) }
    }

    fun setThemeMode(mode: AppThemeMode) {
        viewModelScope.launch {
            preferences.saveThemeMode(mode)
            _uiState.update { it.copy(themeMode = mode) }
        }
    }

    fun updateServerUrl(rawUrl: String) {
        viewModelScope.launch {
            val normalized = SessionPreferences.normalizeApiUrl(rawUrl)
            currentApiUrl = normalized
            preferences.saveApiBaseUrl(normalized)
            _uiState.update {
                it.copy(
                    apiBaseUrl = normalized,
                    serverHealthLabel = null,
                    serverHealthOk = null,
                    snackbarMessage = "Server URL updated to $normalized",
                )
            }
            checkServerHealth()
        }
    }

    fun checkServerHealth() {
        viewModelScope.launch {
            _uiState.update { it.copy(checkingHealth = true) }
            runCatching { remoteRepository.checkHealth() }
                .onSuccess { health ->
                    val ok = health.status.equals("ok", ignoreCase = true)
                    val dbText = health.database.ifBlank { "connected" }
                    _uiState.update {
                        it.copy(
                            checkingHealth = false,
                            serverHealthOk = ok,
                            serverHealthLabel = if (ok) "API online · DB $dbText" else "API unavailable",
                        )
                    }
                }
                .onFailure { err ->
                    _uiState.update {
                        it.copy(
                            checkingHealth = false,
                            serverHealthOk = false,
                            serverHealthLabel = err.message ?: "Server unreachable",
                        )
                    }
                }
        }
    }

    // ---------- Auth ----------
    fun login(email: String, password: String, asAdmin: Boolean) {
        if (email.isBlank() || password.isBlank()) {
            _uiState.update { it.copy(authError = "Enter both email and password.") }
            return
        }
        viewModelScope.launch {
            _uiState.update { it.copy(authBusy = true, authError = null, demoMode = false) }
            runCatching { remoteRepository.login(email, password, asAdmin) }
                .onSuccess { result ->
                    currentToken = result.token
                    preferences.saveToken(result.token)
                    _uiState.update { it.copy(user = result.user, authBusy = false, demoMode = false) }
                    refreshProjectsAndWorkspace()
                }
                .onFailure { err ->
                    _uiState.update {
                        it.copy(
                            authBusy = false,
                            authError = err.message ?: "Sign-in failed.",
                        )
                    }
                }
        }
    }

    fun register(
        name: String,
        email: String,
        password: String,
        consentRecord: ConsentRecord = ConsentRecord(),
    ) {
        if (name.isBlank() || email.isBlank() || password.length < 6) {
            _uiState.update {
                it.copy(authError = "Enter your name, email, and a password of at least 6 characters.")
            }
            return
        }
        viewModelScope.launch {
            _uiState.update { it.copy(authBusy = true, authError = null, demoMode = false) }
            runCatching { remoteRepository.register(name, email, password) }
                .onSuccess { result ->
                    currentToken = result.token
                    preferences.saveToken(result.token)
                    val stampedConsent = consentRecord.copy(
                        consentTimestampIso = consentRecord.consentTimestampIso.ifBlank { Instant.now().toString() },
                    )
                    preferences.saveConsentRecord(stampedConsent)
                    _uiState.update {
                        it.copy(
                            user = result.user,
                            authBusy = false,
                            demoMode = false,
                            consentRecord = stampedConsent,
                            snackbarMessage = "Account created · DPDP consent recorded.",
                        )
                    }
                    refreshProjectsAndWorkspace()
                }
                .onFailure { err ->
                    _uiState.update {
                        it.copy(
                            authBusy = false,
                            authError = err.message ?: "Registration failed.",
                        )
                    }
                }
        }
    }

    fun setAttributionAllowed(allowed: Boolean) {
        viewModelScope.launch {
            preferences.setAttributionAllowed(allowed)
            _uiState.update {
                it.copy(
                    consentRecord = it.consentRecord.copy(attributionAllowed = allowed),
                    snackbarMessage = if (allowed) "Invite attribution enabled." else "Essential storage only.",
                )
            }
        }
    }

    fun withdrawConsent() {
        viewModelScope.launch {
            preferences.withdrawConsent()
            _uiState.update {
                it.copy(
                    consentRecord = it.consentRecord.copy(
                        consentGiven = false,
                        attributionAllowed = false,
                        consentTimestampIso = "",
                        parentalConsentVerified = false,
                        parentalVerifiedAtIso = "",
                    ),
                    snackbarMessage = "Consent withdrawn and optional attribution cleared.",
                )
            }
        }
    }

    fun loginWithGoogleIdToken(idToken: String) {
        viewModelScope.launch {
            _uiState.update { it.copy(authBusy = true, authError = null, demoMode = false) }
            runCatching { remoteRepository.loginWithGoogle(idToken) }
                .onSuccess { result ->
                    currentToken = result.token
                    preferences.saveToken(result.token)
                    _uiState.update { it.copy(user = result.user, authBusy = false, demoMode = false) }
                    refreshProjectsAndWorkspace()
                }
                .onFailure { err ->
                    _uiState.update {
                        it.copy(
                            authBusy = false,
                            authError = err.message ?: "Google sign-in failed.",
                        )
                    }
                }
        }
    }

    fun reportAuthError(message: String) {
        _uiState.update { it.copy(authError = message, authBusy = false) }
    }

    fun enterDemoWorkspace(silent: Boolean = false) {
        viewModelScope.launch {
            demoRepository = DemoLaunchPadRepository()
            currentToken = ""
            preferences.setDemoMode(true)
            val profile = demoRepository.getMe()
            _uiState.update {
                it.copy(
                    demoMode = true,
                    user = profile,
                    authError = null,
                    authBusy = false,
                    snackbarMessage = if (silent) null else "Opened Demo Workspace (offline preview)",
                )
            }
            refreshProjectsAndWorkspace()
        }
    }

    fun logout(message: String? = null) {
        viewModelScope.launch {
            currentToken = ""
            currentProjectId = ""
            preferences.clearSession()
            _uiState.update { state ->
                LaunchPadUiState(
                    initialized = true,
                    themeMode = state.themeMode,
                    apiBaseUrl = state.apiBaseUrl,
                    demoMode = false,
                    serverHealthLabel = state.serverHealthLabel,
                    serverHealthOk = state.serverHealthOk,
                    consentRecord = state.consentRecord,
                    snackbarMessage = message,
                )
            }
        }
    }

    // ---------- Projects & Workspace Loading ----------
    fun refreshProjectsAndWorkspace(preferredProjectId: String = "") {
        viewModelScope.launch {
            _uiState.update { it.copy(projectsLoading = true, workspaceError = null) }
            runCatching { repo.getProjects() }
                .onSuccess { projects ->
                    val chosen = projects.firstOrNull { it.id == preferredProjectId }
                        ?: projects.firstOrNull { it.id == currentProjectId }
                        ?: projects.firstOrNull()
                    val nextId = chosen?.id.orEmpty()
                    currentProjectId = nextId
                    preferences.saveActiveProjectId(nextId)
                    _uiState.update {
                        it.copy(
                            projects = projects,
                            activeProjectId = nextId,
                            projectsLoading = false,
                        )
                    }
                    if (nextId.isNotBlank()) {
                        loadWorkspaceData(nextId)
                    } else {
                        _uiState.update {
                            it.copy(
                                teamMembers = emptyList(),
                                tasks = emptyList(),
                                milestones = emptyList(),
                                events = emptyList(),
                                announcements = emptyList(),
                                activity = emptyList(),
                                notifications = emptyList(),
                                unreadNotificationsCount = 0,
                                projectLeads = emptyList(),
                                certifications = emptyList(),
                                certificationAccess = CertificationAccessInfo(),
                                certificationMemberPermissions = emptyList(),
                                rosterUsers = emptyList(),
                                workspaceLoading = false,
                                isRefreshing = false,
                            )
                        }
                    }
                }
                .onFailure { err ->
                    _uiState.update {
                        it.copy(
                            projectsLoading = false,
                            isRefreshing = false,
                            workspaceError = err.message ?: "Could not load projects.",
                        )
                    }
                }
        }
    }

    fun selectProject(projectId: String) {
        if (projectId == currentProjectId) return
        viewModelScope.launch {
            currentProjectId = projectId
            preferences.saveActiveProjectId(projectId)
            _uiState.update { it.copy(activeProjectId = projectId) }
            loadWorkspaceData(projectId)
        }
    }

    fun refreshWorkspace() {
        val projectId = _uiState.value.activeProjectId
        _uiState.update { it.copy(isRefreshing = true) }
        if (projectId.isBlank()) {
            refreshProjectsAndWorkspace()
        } else {
            viewModelScope.launch {
                loadWorkspaceData(projectId)
            }
        }
    }

    private suspend fun loadWorkspaceData(projectId: String) {
        val stateBefore = _uiState.value
        val canManage = stateBefore.isWorkspaceOwner ||
            stateBefore.projects.firstOrNull { it.id == projectId }?.isLead == true

        _uiState.update {
            it.copy(
                workspaceLoading = !it.isRefreshing && it.teamMembers.isEmpty(),
                workspaceError = null,
            )
        }

        try {
            coroutineScope {
                val teamDeferred = async { runCatching { repo.getTeam(projectId) } }
                val tasksDeferred = async { runCatching { repo.getTasks(projectId) } }
                val milestonesDeferred = async { runCatching { repo.getMilestones(projectId) } }
                val eventsDeferred = async { runCatching { repo.getEvents(projectId) } }
                val announcementsDeferred = async { runCatching { repo.getAnnouncements(projectId) } }
                val activityDeferred = async { runCatching { repo.getActivity(projectId) } }
                val notificationsDeferred = async { runCatching { repo.getNotifications(projectId) } }
                val leadsDeferred = async { runCatching { repo.getProjectLeads(projectId) } }
                val certificationsDeferred = async { runCatching { repo.getCertifications(projectId) } }
                val rosterDeferred = async {
                    if (canManage) runCatching { repo.getRosterUsers(projectId) } else Result.success(emptyList())
                }
                val postsDeferred = async {
                    if (canManage) runCatching { repo.getAssignablePosts(projectId) } else Result.success(Designations.ALL_POSTS)
                }

                val teamRes = teamDeferred.await()
                val tasksRes = tasksDeferred.await()
                val milestonesRes = milestonesDeferred.await()
                val eventsRes = eventsDeferred.await()
                val announcementsRes = announcementsDeferred.await()
                val activityRes = activityDeferred.await()
                val notificationsRes = notificationsDeferred.await()
                val leadsRes = leadsDeferred.await()
                val certificationsRes = certificationsDeferred.await()
                val rosterRes = rosterDeferred.await()
                val postsRes = postsDeferred.await()

                val firstError = listOf(
                    teamRes, tasksRes, milestonesRes, eventsRes, announcementsRes,
                    activityRes, notificationsRes, certificationsRes
                ).firstOrNull { it.isFailure }?.exceptionOrNull()?.message

                _uiState.update { cur ->
                    val certBundle = certificationsRes.getOrNull()
                    cur.copy(
                        workspaceLoading = false,
                        isRefreshing = false,
                        workspaceError = if (teamRes.isFailure && tasksRes.isFailure) firstError else null,
                        teamProjectName = teamRes.getOrNull()?.project ?: cur.activeProject?.name.orEmpty(),
                        teamMembers = teamRes.getOrNull()?.members ?: cur.teamMembers,
                        tasks = tasksRes.getOrNull() ?: cur.tasks,
                        milestones = milestonesRes.getOrNull() ?: cur.milestones,
                        events = eventsRes.getOrNull() ?: cur.events,
                        announcements = announcementsRes.getOrNull() ?: cur.announcements,
                        activity = activityRes.getOrNull() ?: cur.activity,
                        notifications = notificationsRes.getOrNull()?.notifications ?: cur.notifications,
                        unreadNotificationsCount = notificationsRes.getOrNull()?.unreadCount ?: cur.unreadNotificationsCount,
                        projectLeads = leadsRes.getOrNull() ?: cur.projectLeads,
                        certifications = certBundle?.certifications ?: cur.certifications,
                        certificationAccess = certBundle?.access ?: cur.certificationAccess,
                        certificationMemberPermissions = certBundle?.memberPermissions ?: cur.certificationMemberPermissions,
                        rosterUsers = rosterRes.getOrNull() ?: cur.rosterUsers,
                        assignablePosts = postsRes.getOrNull()?.takeIf { it.isNotEmpty() } ?: Designations.ALL_POSTS,
                    )
                }
            }
        } catch (err: Exception) {
            _uiState.update {
                it.copy(
                    workspaceLoading = false,
                    isRefreshing = false,
                    workspaceError = err.message ?: "Failed to sync workspace.",
                )
            }
        }
    }

    private fun runMutation(
        successMessage: String,
        reloadAfter: Boolean = true,
        block: suspend () -> Unit,
    ) {
        viewModelScope.launch {
            _uiState.update { it.copy(actionBusy = true) }
            runCatching { block() }
                .onSuccess {
                    _uiState.update { it.copy(actionBusy = false, snackbarMessage = successMessage) }
                    if (reloadAfter && currentProjectId.isNotBlank()) {
                        loadWorkspaceData(currentProjectId)
                    }
                }
                .onFailure { err ->
                    _uiState.update {
                        it.copy(
                            actionBusy = false,
                            snackbarMessage = err.message ?: "Action could not be completed.",
                        )
                    }
                }
        }
    }

    // ---------- Profile Photo ----------
    fun uploadProfilePhoto(bytes: ByteArray, mimeType: String) {
        if (bytes.size > 2 * 1024 * 1024) {
            _uiState.update { it.copy(snackbarMessage = "Choose a JPEG, PNG, or WebP image under 2 MB.") }
            return
        }
        viewModelScope.launch {
            _uiState.update { it.copy(photoUploading = true) }
            runCatching { repo.uploadProfilePhoto(bytes, mimeType) }
                .onSuccess { newPhoto ->
                    _uiState.update { state ->
                        state.copy(
                            photoUploading = false,
                            user = state.user?.copy(photo = newPhoto.ifBlank { state.user.photo }),
                            snackbarMessage = "Profile photo updated.",
                        )
                    }
                    if (currentProjectId.isNotBlank()) loadWorkspaceData(currentProjectId)
                }
                .onFailure { err ->
                    _uiState.update {
                        it.copy(
                            photoUploading = false,
                            snackbarMessage = err.message ?: "Could not upload photo.",
                        )
                    }
                }
        }
    }

    // ---------- Tasks ----------
    fun createTask(draft: TaskDraft) = runMutation("Task created and assigned.") {
        repo.createTask(draft)
    }

    fun updateTask(taskId: String, draft: TaskDraft) = runMutation("Task updated.") {
        repo.updateTask(taskId, draft)
    }

    fun updateTaskStatus(taskId: String, status: String) = runMutation("Task moved to $status.") {
        repo.updateTaskStatus(taskId, status)
    }

    fun deleteTask(taskId: String) = runMutation("Task deleted.") {
        repo.deleteTask(taskId)
    }

    // ---------- Milestones ----------
    fun createMilestone(draft: MilestoneDraft) = runMutation("Milestone added.") {
        repo.createMilestone(draft)
    }

    fun updateMilestone(id: String, draft: MilestoneDraft) = runMutation("Milestone updated.") {
        repo.updateMilestone(id, draft)
    }

    fun updateMilestoneStatus(id: String, status: String) = runMutation("Milestone marked $status.") {
        repo.updateMilestoneStatus(id, status)
    }

    fun deleteMilestone(id: String) = runMutation("Milestone deleted.") {
        repo.deleteMilestone(id)
    }

    // ---------- Events ----------
    fun createEvent(draft: EventDraft) = runMutation("Event scheduled.") {
        repo.createEvent(draft)
    }

    fun updateEvent(id: String, draft: EventDraft) = runMutation("Event updated.") {
        repo.updateEvent(id, draft)
    }

    fun deleteEvent(id: String) = runMutation("Event deleted.") {
        repo.deleteEvent(id)
    }

    // ---------- Announcements & Notifications ----------
    fun createAnnouncement(draft: AnnouncementDraft) = runMutation("Announcement published.") {
        repo.createAnnouncement(draft)
    }

    fun updateAnnouncement(id: String, draft: AnnouncementDraft) = runMutation("Announcement updated.") {
        repo.updateAnnouncement(id, draft)
    }

    fun deleteAnnouncement(id: String) = runMutation("Announcement deleted.") {
        repo.deleteAnnouncement(id)
    }

    fun markNotificationRead(id: String) = runMutation("Marked as read.") {
        repo.markNotificationRead(id)
    }

    fun markAllNotificationsRead() = runMutation("All notifications marked as read.") {
        repo.markAllNotificationsRead()
    }

    fun sendTeamMessage(title: String, message: String) {
        viewModelScope.launch {
            _uiState.update { it.copy(actionBusy = true) }
            runCatching { repo.sendTeamMessage(title, message) }
                .onSuccess { count ->
                    _uiState.update {
                        it.copy(
                            actionBusy = false,
                            snackbarMessage = "Team message sent to $count member${if (count == 1) "" else "s"}.",
                        )
                    }
                    if (currentProjectId.isNotBlank()) loadWorkspaceData(currentProjectId)
                }
                .onFailure { err ->
                    _uiState.update {
                        it.copy(
                            actionBusy = false,
                            snackbarMessage = err.message ?: "Could not send team message.",
                        )
                    }
                }
        }
    }

    fun sendLeadMessage(
        title: String,
        message: String,
        sendToAll: Boolean,
        recipientIds: List<String>,
    ) {
        viewModelScope.launch {
            _uiState.update { it.copy(actionBusy = true) }
            runCatching { repo.sendLeadMessage(title, message, sendToAll, recipientIds) }
                .onSuccess { count ->
                    _uiState.update {
                        it.copy(
                            actionBusy = false,
                            snackbarMessage = "Message sent to $count project lead${if (count == 1) "" else "s"}.",
                        )
                    }
                    if (currentProjectId.isNotBlank()) loadWorkspaceData(currentProjectId)
                }
                .onFailure { err ->
                    _uiState.update {
                        it.copy(
                            actionBusy = false,
                            snackbarMessage = err.message ?: "Could not send message to project lead.",
                        )
                    }
                }
        }
    }

    // ---------- Certifications Vault ----------
    fun createCertification(draft: CertificationDraft) = runMutation("Certificate Drive link saved.") {
        repo.createCertification(draft)
    }

    fun updateCertification(id: String, draft: CertificationDraft) = runMutation("Certificate updated.") {
        repo.updateCertification(id, draft)
    }

    fun deleteCertification(id: String) = runMutation("Certificate removed.") {
        repo.deleteCertification(id)
    }

    fun addCertificationComment(id: String, text: String) = runMutation("Comment added.") {
        repo.addCertificationComment(id, text)
    }

    fun deleteCertificationComment(id: String, commentId: String) = runMutation("Comment removed.") {
        repo.deleteCertificationComment(id, commentId)
    }

    fun updateCertificationDefaultAccess(defaultAccess: String) =
        runMutation("Default certificate access set to $defaultAccess.") {
            repo.updateCertificationDefaultAccess(defaultAccess)
        }

    fun updateCertificationMemberAccess(userId: String, access: String) =
        runMutation("Member certificate access updated.") {
            repo.updateCertificationMemberAccess(userId, access)
        }

    // ---------- Roster & Admin ----------
    fun assignPrimaryPost(userId: String, post: String) = runMutation("Designation updated to $post.") {
        repo.assignPrimaryPost(userId, post)
    }

    fun assignAdditionalDesignations(userId: String, designations: List<String>) =
        runMutation("Additional designations updated.") {
            repo.assignAdditionalDesignations(userId, designations)
        }

    fun toggleMemberActive(userId: String, isActive: Boolean) =
        runMutation(if (isActive) "Project access activated." else "Project access paused.") {
            repo.setUserStatus(userId, isActive)
        }

    fun removeMemberFromProject(userId: String) = runMutation("Member removed from project.") {
        repo.removeUserFromProject(userId)
    }

    fun addProjectMemberByEmail(email: String, primaryPost: String, additional: List<String>) {
        val projectId = currentProjectId
        if (projectId.isBlank()) return
        runMutation("Member added to project.") {
            repo.addProjectMember(projectId, email, primaryPost, additional)
        }
    }

    // ---------- Workspace Owner Projects ----------
    fun createProject(name: String, description: String, leadEmail: String) {
        viewModelScope.launch {
            _uiState.update { it.copy(actionBusy = true) }
            runCatching { repo.createProject(name, description, leadEmail) }
                .onSuccess { created ->
                    _uiState.update {
                        it.copy(
                            actionBusy = false,
                            snackbarMessage = "${created.name} is ready.",
                        )
                    }
                    refreshProjectsAndWorkspace(created.id)
                }
                .onFailure { err ->
                    _uiState.update {
                        it.copy(
                            actionBusy = false,
                            snackbarMessage = err.message ?: "Could not create project.",
                        )
                    }
                }
        }
    }

    fun transferProjectLead(projectId: String, email: String) {
        viewModelScope.launch {
            _uiState.update { it.copy(actionBusy = true) }
            runCatching { repo.changeProjectLead(projectId, email) }
                .onSuccess { msg ->
                    _uiState.update { it.copy(actionBusy = false, snackbarMessage = msg) }
                    refreshProjectsAndWorkspace(projectId)
                }
                .onFailure { err ->
                    _uiState.update {
                        it.copy(
                            actionBusy = false,
                            snackbarMessage = err.message ?: "Could not transfer project lead.",
                        )
                    }
                }
        }
    }

    fun renameProject(projectId: String, name: String) {
        viewModelScope.launch {
            _uiState.update { it.copy(actionBusy = true) }
            runCatching { repo.renameProject(projectId, name) }
                .onSuccess { updated ->
                    _uiState.update {
                        it.copy(
                            actionBusy = false,
                            snackbarMessage = "Project renamed to ${updated.name}.",
                        )
                    }
                    refreshProjectsAndWorkspace(projectId)
                }
                .onFailure { err ->
                    _uiState.update {
                        it.copy(
                            actionBusy = false,
                            snackbarMessage = err.message ?: "Could not rename project.",
                        )
                    }
                }
        }
    }
}

class LaunchPadViewModelFactory(
    private val preferences: SessionPreferences,
) : ViewModelProvider.Factory {
    @Suppress("UNCHECKED_CAST")
    override fun <T : ViewModel> create(modelClass: Class<T>): T =
        LaunchPadViewModel(preferences) as T
}
