package com.launchpad.app.data.remote

import com.launchpad.app.data.model.ActivityResponse
import com.launchpad.app.data.model.AnnouncementDraft
import com.launchpad.app.data.model.AnnouncementResponse
import com.launchpad.app.data.model.AnnouncementsResponse
import com.launchpad.app.data.model.ApiErrorResponse
import com.launchpad.app.data.model.AuthResponse
import com.launchpad.app.data.model.CertificationAccessResponse
import com.launchpad.app.data.model.CertificationDraft
import com.launchpad.app.data.model.CertificationResponse
import com.launchpad.app.data.model.CertificationsResponse
import com.launchpad.app.data.model.EventDraft
import com.launchpad.app.data.model.EventResponse
import com.launchpad.app.data.model.EventsResponse
import com.launchpad.app.data.model.HealthResponse
import com.launchpad.app.data.model.LeadMessageResponse
import com.launchpad.app.data.model.MeResponse
import com.launchpad.app.data.model.MessageResponse
import com.launchpad.app.data.model.MilestoneDraft
import com.launchpad.app.data.model.MilestoneResponse
import com.launchpad.app.data.model.MilestonesResponse
import com.launchpad.app.data.model.NotificationResponse
import com.launchpad.app.data.model.NotificationsResponse
import com.launchpad.app.data.model.PhotoUploadResponse
import com.launchpad.app.data.model.PostsResponse
import com.launchpad.app.data.model.ProjectCreateResponse
import com.launchpad.app.data.model.ProjectLeadsResponse
import com.launchpad.app.data.model.ProjectsResponse
import com.launchpad.app.data.model.TaskDraft
import com.launchpad.app.data.model.TasksResponse
import com.launchpad.app.data.model.TeamMessageResponse
import com.launchpad.app.data.model.TeamResponse
import com.launchpad.app.data.model.UsersResponse
import com.launchpad.app.data.model.WorkspaceTask
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonElement
import kotlinx.serialization.json.JsonNull
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.buildJsonArray
import kotlinx.serialization.json.buildJsonObject
import kotlinx.serialization.json.decodeFromJsonElement
import kotlinx.serialization.json.put
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.RequestBody
import okhttp3.RequestBody.Companion.toRequestBody
import java.io.IOException
import java.util.concurrent.TimeUnit

class ApiException(
    val statusCode: Int,
    override val message: String,
    val isUnauthorized: Boolean = statusCode == 401,
) : IOException(message)

/**
 * Native OkHttp + kotlinx.serialization API client matching every LaunchPad Express endpoint.
 * Supports dynamic base URLs (Render production, local emulator, self-hosted) and raw photo uploads.
 */
class LaunchPadApiClient(
    private val baseUrlProvider: () -> String,
    private val tokenProvider: () -> String,
    private val projectIdProvider: () -> String,
    private val onUnauthorized: () -> Unit = {},
) {
    val json = Json {
        ignoreUnknownKeys = true
        isLenient = true
        coerceInputValues = true
        explicitNulls = true
    }

    private val client = OkHttpClient.Builder()
        .connectTimeout(25, TimeUnit.SECONDS)
        .readTimeout(45, TimeUnit.SECONDS)
        .writeTimeout(45, TimeUnit.SECONDS)
        .build()

    private val jsonMediaType = "application/json; charset=utf-8".toMediaType()

    private fun buildUrl(path: String, query: Map<String, String> = emptyMap()): String {
        val base = baseUrlProvider().trimEnd('/')
        val cleanPath = if (path.startsWith("/")) path else "/$path"
        val raw = "$base$cleanPath"
        if (query.isEmpty()) return raw
        val builder = raw.toHttpUrlOrNull()?.newBuilder()
            ?: throw ApiException(0, "Invalid server URL: $base")
        query.forEach { (k, v) -> if (v.isNotBlank()) builder.addQueryParameter(k, v) }
        return builder.build().toString()
    }

    private suspend fun executeRaw(
        method: String,
        path: String,
        body: RequestBody? = null,
        query: Map<String, String> = emptyMap(),
        includeAuth: Boolean = true,
        projectIdOverride: String? = null,
    ): String = withContext(Dispatchers.IO) {
        val url = buildUrl(path, query)
        val builder = Request.Builder().url(url)

        if (includeAuth) {
            val token = tokenProvider()
            if (token.isNotBlank()) {
                builder.header("Authorization", "Bearer $token")
            }
            val projectId = projectIdOverride ?: projectIdProvider()
            if (projectId.isNotBlank()) {
                builder.header("X-Project-Id", projectId)
            }
        }

        when (method) {
            "GET" -> builder.get()
            "POST" -> builder.post(body ?: "{}".toRequestBody(jsonMediaType))
            "PATCH" -> builder.patch(body ?: "{}".toRequestBody(jsonMediaType))
            "DELETE" -> if (body != null) builder.delete(body) else builder.delete()
            else -> builder.method(method, body)
        }

        val response = try {
            client.newCall(builder.build()).execute()
        } catch (ioe: IOException) {
            throw ApiException(
                statusCode = 0,
                message = "Could not reach LaunchPad server. Check your connection or Server URL (${ioe.localizedMessage ?: "network error"}).",
            )
        }

        response.use { res ->
            val responseText = res.body?.string().orEmpty()
            if (!res.isSuccessful) {
                val parsedMessage = runCatching {
                    json.decodeFromString<ApiErrorResponse>(responseText).message
                }.getOrNull()?.takeIf { it.isNotBlank() }
                    ?: "Server returned HTTP ${res.code}"
                if (res.code == 401 && !path.contains("/auth/")) {
                    onUnauthorized()
                }
                throw ApiException(statusCode = res.code, message = parsedMessage)
            }
            responseText
        }
    }

    private suspend inline fun <reified T> requestJson(
        method: String,
        path: String,
        payload: JsonObject? = null,
        query: Map<String, String> = emptyMap(),
        includeAuth: Boolean = true,
        projectIdOverride: String? = null,
    ): T {
        val body = payload?.toString()?.toRequestBody(jsonMediaType)
        val raw = executeRaw(method, path, body, query, includeAuth, projectIdOverride)
        return runCatching { json.decodeFromString<T>(raw) }.getOrElse { err ->
            throw ApiException(0, "Unexpected response from server: ${err.localizedMessage}")
        }
    }

    // ---------- Health ----------
    suspend fun checkHealth(): HealthResponse =
        requestJson("GET", "/health", includeAuth = false)

    // ---------- Auth ----------
    suspend fun login(email: String, password: String, asAdmin: Boolean): AuthResponse {
        val path = if (asAdmin) "/auth/admin/login" else "/auth/login"
        val payload = buildJsonObject {
            put("email", email.trim())
            put("password", password)
        }
        return requestJson("POST", path, payload = payload, includeAuth = false)
    }

    suspend fun register(name: String, email: String, password: String): AuthResponse {
        val payload = buildJsonObject {
            put("name", name.trim())
            put("email", email.trim())
            put("password", password)
        }
        return requestJson("POST", "/auth/register", payload = payload, includeAuth = false)
    }

    suspend fun loginWithGoogle(idToken: String): AuthResponse {
        val payload = buildJsonObject {
            put("credential", idToken)
        }
        return requestJson("POST", "/auth/google", payload = payload, includeAuth = false)
    }

    suspend fun getMe(): MeResponse = requestJson("GET", "/auth/me")

    // ---------- Profile photo ----------
    suspend fun uploadProfilePhoto(bytes: ByteArray, mimeType: String): PhotoUploadResponse {
        val body = bytes.toRequestBody(mimeType.toMediaType())
        val raw = executeRaw("POST", "/profile/photo", body = body)
        return json.decodeFromString(raw)
    }

    // ---------- Projects ----------
    suspend fun getProjects(): ProjectsResponse = requestJson("GET", "/projects")

    suspend fun createProject(name: String, description: String, leadEmail: String): ProjectCreateResponse {
        val payload = buildJsonObject {
            put("name", name.trim())
            put("description", description.trim())
            put("leadEmail", leadEmail.trim())
        }
        return requestJson("POST", "/projects", payload = payload)
    }

    suspend fun renameProject(projectId: String, name: String): ProjectCreateResponse {
        val payload = buildJsonObject { put("name", name.trim()) }
        return requestJson("PATCH", "/projects/$projectId", payload = payload)
    }

    suspend fun changeProjectLead(projectId: String, email: String): MessageResponse {
        val payload = buildJsonObject { put("email", email.trim()) }
        return requestJson("PATCH", "/projects/$projectId/lead", payload = payload)
    }

    suspend fun addProjectMember(
        projectId: String,
        email: String,
        primaryDesignation: String,
        additionalDesignations: List<String>,
    ): MessageResponse {
        val payload = buildJsonObject {
            put("email", email.trim())
            put("primaryDesignation", primaryDesignation)
            put("additionalDesignations", buildJsonArray { additionalDesignations.forEach { add(JsonPrimitive(it)) } })
        }
        return requestJson("POST", "/projects/$projectId/members", payload = payload)
    }

    // ---------- Team & Roster ----------
    suspend fun getProjectTeam(projectId: String? = null): TeamResponse =
        requestJson("GET", "/workspace/team", projectIdOverride = projectId)

    suspend fun getUsers(search: String = "", post: String = "", projectId: String? = null): UsersResponse {
        val query = buildMap {
            if (search.isNotBlank()) put("search", search.trim())
            if (post.isNotBlank()) put("post", post)
        }
        return requestJson("GET", "/users", query = query, projectIdOverride = projectId)
    }

    suspend fun getPosts(projectId: String? = null): PostsResponse =
        requestJson("GET", "/users/posts", projectIdOverride = projectId)

    suspend fun assignPrimaryPost(userId: String, post: String): MessageResponse {
        val payload = buildJsonObject { put("post", post) }
        return requestJson("PATCH", "/users/$userId/post", payload = payload)
    }

    suspend fun assignAdditionalDesignations(userId: String, designations: List<String>): MessageResponse {
        val payload = buildJsonObject {
            put("additionalDesignations", buildJsonArray { designations.forEach { add(JsonPrimitive(it)) } })
        }
        return requestJson("PATCH", "/users/$userId/designations", payload = payload)
    }

    suspend fun setUserStatus(userId: String, isActive: Boolean): MessageResponse {
        val payload = buildJsonObject { put("isActive", isActive) }
        return requestJson("PATCH", "/users/$userId/status", payload = payload)
    }

    suspend fun removeUserFromProject(userId: String): MessageResponse =
        requestJson("DELETE", "/users/$userId")

    // ---------- Tasks ----------
    suspend fun getTasks(projectId: String? = null): TasksResponse =
        requestJson("GET", "/workspace/tasks", projectIdOverride = projectId)

    private fun parseFlexibleTask(raw: String): WorkspaceTask? {
        val root = runCatching { json.parseToJsonElement(raw) }.getOrNull() as? JsonObject ?: return null
        val taskElement: JsonElement = root["task"] ?: return null
        return when (taskElement) {
            is JsonObject -> runCatching { json.decodeFromJsonElement<WorkspaceTask>(taskElement) }.getOrNull()
            is JsonArray -> taskElement.firstOrNull()?.let { first ->
                runCatching { json.decodeFromJsonElement<WorkspaceTask>(first) }.getOrNull()
            }
            else -> null
        }
    }

    suspend fun createTask(draft: TaskDraft): WorkspaceTask? {
        val payload = buildJsonObject {
            put("title", draft.title.trim())
            put("description", draft.description.trim())
            put("project", draft.project.trim())
            put("status", draft.status)
            if (draft.assignedTo.isNullOrBlank()) put("assignedTo", JsonNull) else put("assignedTo", draft.assignedTo)
            if (draft.dueDateIso.isNullOrBlank()) put("dueDate", JsonNull) else put("dueDate", draft.dueDateIso)
        }
        val raw = executeRaw("POST", "/workspace/tasks", payload.toString().toRequestBody(jsonMediaType))
        return parseFlexibleTask(raw)
    }

    suspend fun updateTask(taskId: String, draft: TaskDraft): WorkspaceTask? {
        val payload = buildJsonObject {
            put("title", draft.title.trim())
            put("description", draft.description.trim())
            put("project", draft.project.trim())
            put("status", draft.status)
            if (draft.assignedTo.isNullOrBlank()) put("assignedTo", JsonNull) else put("assignedTo", draft.assignedTo)
            if (draft.dueDateIso.isNullOrBlank()) put("dueDate", JsonNull) else put("dueDate", draft.dueDateIso)
        }
        val raw = executeRaw("PATCH", "/workspace/tasks/$taskId", payload.toString().toRequestBody(jsonMediaType))
        return parseFlexibleTask(raw)
    }

    suspend fun updateTaskStatus(taskId: String, status: String): WorkspaceTask? {
        val payload = buildJsonObject { put("status", status) }
        val raw = executeRaw("PATCH", "/workspace/tasks/$taskId", payload.toString().toRequestBody(jsonMediaType))
        return parseFlexibleTask(raw)
    }

    suspend fun deleteTask(taskId: String): MessageResponse =
        requestJson("DELETE", "/workspace/tasks/$taskId")

    // ---------- Milestones ----------
    suspend fun getMilestones(projectId: String? = null): MilestonesResponse =
        requestJson("GET", "/workspace/milestones", projectIdOverride = projectId)

    suspend fun createMilestone(draft: MilestoneDraft): MilestoneResponse {
        val payload = buildJsonObject {
            put("title", draft.title.trim())
            put("description", draft.description.trim())
            put("project", draft.project.trim())
            put("dueDate", draft.dueDateIso)
            put("status", draft.status)
        }
        return requestJson("POST", "/workspace/milestones", payload = payload)
    }

    suspend fun updateMilestone(id: String, draft: MilestoneDraft): MilestoneResponse {
        val payload = buildJsonObject {
            put("title", draft.title.trim())
            put("description", draft.description.trim())
            put("project", draft.project.trim())
            put("dueDate", draft.dueDateIso)
            put("status", draft.status)
        }
        return requestJson("PATCH", "/workspace/milestones/$id", payload = payload)
    }

    suspend fun updateMilestoneStatus(id: String, status: String): MilestoneResponse {
        val payload = buildJsonObject { put("status", status) }
        return requestJson("PATCH", "/workspace/milestones/$id", payload = payload)
    }

    suspend fun deleteMilestone(id: String): MessageResponse =
        requestJson("DELETE", "/workspace/milestones/$id")

    // ---------- Calendar Events ----------
    suspend fun getEvents(fromIso: String? = null, toIso: String? = null, projectId: String? = null): EventsResponse {
        val query = buildMap {
            if (!fromIso.isNullOrBlank()) put("from", fromIso)
            if (!toIso.isNullOrBlank()) put("to", toIso)
        }
        return requestJson("GET", "/workspace/events", query = query, projectIdOverride = projectId)
    }

    suspend fun createEvent(draft: EventDraft): EventResponse {
        val payload = buildJsonObject {
            put("title", draft.title.trim())
            put("description", draft.description.trim())
            put("startsAt", draft.startsAtIso)
            put("endsAt", draft.endsAtIso)
            put("allDay", draft.allDay)
            put("type", draft.type)
            put("location", draft.location.trim())
        }
        return requestJson("POST", "/workspace/events", payload = payload)
    }

    suspend fun updateEvent(id: String, draft: EventDraft): EventResponse {
        val payload = buildJsonObject {
            put("title", draft.title.trim())
            put("description", draft.description.trim())
            put("startsAt", draft.startsAtIso)
            put("endsAt", draft.endsAtIso)
            put("allDay", draft.allDay)
            put("type", draft.type)
            put("location", draft.location.trim())
        }
        return requestJson("PATCH", "/workspace/events/$id", payload = payload)
    }

    suspend fun deleteEvent(id: String): MessageResponse =
        requestJson("DELETE", "/workspace/events/$id")

    // ---------- Communication (Announcements, Activity, Notifications) ----------
    suspend fun getAnnouncements(projectId: String? = null): AnnouncementsResponse =
        requestJson("GET", "/workspace/announcements", projectIdOverride = projectId)

    suspend fun createAnnouncement(draft: AnnouncementDraft): AnnouncementResponse {
        val payload = buildJsonObject {
            put("title", draft.title.trim())
            put("message", draft.message.trim())
            put("pinned", draft.pinned)
        }
        return requestJson("POST", "/workspace/announcements", payload = payload)
    }

    suspend fun updateAnnouncement(id: String, draft: AnnouncementDraft): AnnouncementResponse {
        val payload = buildJsonObject {
            put("title", draft.title.trim())
            put("message", draft.message.trim())
            put("pinned", draft.pinned)
        }
        return requestJson("PATCH", "/workspace/announcements/$id", payload = payload)
    }

    suspend fun deleteAnnouncement(id: String): MessageResponse =
        requestJson("DELETE", "/workspace/announcements/$id")

    suspend fun getActivity(projectId: String? = null): ActivityResponse =
        requestJson("GET", "/workspace/activity", projectIdOverride = projectId)

    suspend fun getNotifications(projectId: String? = null): NotificationsResponse =
        requestJson("GET", "/workspace/notifications", projectIdOverride = projectId)

    suspend fun markNotificationRead(id: String): NotificationResponse =
        requestJson("PATCH", "/workspace/notifications/$id/read")

    suspend fun markAllNotificationsRead(): MessageResponse =
        requestJson("PATCH", "/workspace/notifications/read-all")

    suspend fun sendTeamMessage(title: String, message: String): TeamMessageResponse {
        val payload = buildJsonObject {
            put("title", title.trim())
            put("message", message.trim())
        }
        return requestJson("POST", "/workspace/messages", payload = payload)
    }

    suspend fun getProjectLeads(projectId: String? = null): ProjectLeadsResponse =
        requestJson("GET", "/workspace/leads", projectIdOverride = projectId)

    suspend fun sendLeadMessage(
        title: String,
        message: String,
        sendToAll: Boolean,
        recipientIds: List<String>,
    ): LeadMessageResponse {
        val payload = buildJsonObject {
            put("title", title.trim())
            put("message", message.trim())
            put("sendToAll", sendToAll)
            if (!sendToAll) {
                put("recipientIds", buildJsonArray { recipientIds.forEach { add(JsonPrimitive(it)) } })
            }
        }
        return requestJson("POST", "/workspace/lead-messages", payload = payload)
    }

    // ---------- Certifications Vault ----------
    suspend fun getCertifications(projectId: String? = null): CertificationsResponse =
        requestJson("GET", "/certifications", projectIdOverride = projectId)

    suspend fun createCertification(draft: CertificationDraft): CertificationResponse {
        val payload = buildJsonObject {
            put("title", draft.title.trim())
            put("eventName", draft.eventName.trim())
            put("driveUrl", draft.driveUrl.trim())
            if (!draft.issuedAtIso.isNullOrBlank()) put("issuedAt", draft.issuedAtIso)
            put("notes", draft.notes.trim())
        }
        return requestJson("POST", "/certifications", payload = payload)
    }

    suspend fun updateCertification(id: String, draft: CertificationDraft): CertificationResponse {
        val payload = buildJsonObject {
            put("title", draft.title.trim())
            put("eventName", draft.eventName.trim())
            put("driveUrl", draft.driveUrl.trim())
            if (draft.issuedAtIso.isNullOrBlank()) put("issuedAt", JsonNull) else put("issuedAt", draft.issuedAtIso)
            put("notes", draft.notes.trim())
        }
        return requestJson("PATCH", "/certifications/$id", payload = payload)
    }

    suspend fun deleteCertification(id: String): MessageResponse =
        requestJson("DELETE", "/certifications/$id")

    suspend fun addCertificationComment(id: String, text: String): CertificationResponse {
        val payload = buildJsonObject { put("text", text.trim()) }
        return requestJson("POST", "/certifications/$id/comments", payload = payload)
    }

    suspend fun deleteCertificationComment(id: String, commentId: String): CertificationResponse =
        requestJson("DELETE", "/certifications/$id/comments/$commentId")

    suspend fun updateCertificationDefaultAccess(defaultAccess: String): CertificationAccessResponse {
        val payload = buildJsonObject { put("defaultAccess", defaultAccess) }
        return requestJson("PATCH", "/certifications/access", payload = payload)
    }

    suspend fun updateCertificationMemberAccess(userId: String, access: String): CertificationAccessResponse {
        val payload = buildJsonObject {
            put(
                "memberAccess",
                buildJsonObject {
                    put("userId", userId)
                    put("access", access)
                }
            )
        }
        return requestJson("PATCH", "/certifications/access", payload = payload)
    }
}
