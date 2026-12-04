package com.launchpad.app

import com.launchpad.app.data.local.SessionPreferences
import com.launchpad.app.data.model.CertificationsResponse
import com.launchpad.app.data.model.ProjectLeadsResponse
import com.launchpad.app.data.model.ProjectsResponse
import com.launchpad.app.data.model.TasksResponse
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class LaunchPadModelsTest {
    private val json = Json {
        ignoreUnknownKeys = true
        coerceInputValues = true
    }

    @Test
    fun normalizesServerUrlsAndResolvesRelativePhotos() {
        assertEquals(
            "https://launchpad-o5qi.onrender.com/api",
            SessionPreferences.normalizeApiUrl("https://launchpad-o5qi.onrender.com/"),
        )
        assertEquals(
            "https://launchpad-o5qi.onrender.com/api",
            SessionPreferences.normalizeApiUrl("https://launchpad-o5qi.onrender.com/api/"),
        )
        assertEquals(
            "https://launchpad-o5qi.onrender.com/api/profile/photos/abc123",
            SessionPreferences.resolvePhotoUrl(
                "https://launchpad-o5qi.onrender.com/api",
                "/api/profile/photos/abc123",
            ),
        )
    }

    @Test
    fun deserializesBackendPayloadsCleanly() {
        val tasksJson = """
            {
              "success": true,
              "tasks": [
                {
                  "_id": "t1",
                  "title": "Build Android app",
                  "status": "in-progress",
                  "assignedTo": { "_id": "u1", "name": "Rohan Das", "post": "Senior Backend Developer" },
                  "dueDate": "2026-12-10T12:00:00.000Z"
                }
              ]
            }
        """.trimIndent()
        val tasksRes = json.decodeFromString<TasksResponse>(tasksJson)
        assertEquals(1, tasksRes.tasks.size)
        assertEquals("Build Android app", tasksRes.tasks[0].title)
        assertEquals("Senior Backend Developer", tasksRes.tasks[0].assignedTo?.post)

        val projectsJson = """
            {
              "success": true,
              "projects": [
                {
                  "_id": "p1",
                  "name": "LaunchPad",
                  "description": "Hub",
                  "lead": { "_id": "u0", "name": "Sandip", "email": "lead@test.com" },
                  "memberCount": 4,
                  "primaryDesignation": "Lead",
                  "additionalDesignations": ["Pitch Lead"],
                  "isLead": true,
                  "isOwner": true
                }
              ]
            }
        """.trimIndent()
        val projectsRes = json.decodeFromString<ProjectsResponse>(projectsJson)
        assertEquals("LaunchPad", projectsRes.projects[0].name)
        assertTrue(projectsRes.projects[0].isOwner)

        val certsJson = """
            {
              "success": true,
              "certifications": [
                {
                  "_id": "cert1",
                  "title": "SIH Winner",
                  "eventName": "Smart India Hackathon",
                  "driveUrl": "https://drive.google.com/file/d/abc/view",
                  "uploadedBy": { "_id": "u1", "name": "Sandip", "email": "s@test.com" },
                  "comments": [{ "_id": "cm1", "authorName": "Aarav", "text": "Verified" }]
                }
              ],
              "access": { "level": "comment", "defaultAccess": "view", "canComment": true, "canEdit": false }
            }
        """.trimIndent()
        val certsRes = json.decodeFromString<CertificationsResponse>(certsJson)
        assertEquals("SIH Winner", certsRes.certifications[0].title)
        assertTrue(certsRes.access.canComment)

        val leadsJson = """
            {
              "success": true,
              "project": "LaunchPad",
              "leads": [
                { "_id": "l1", "name": "Sandip", "post": "Lead", "isPrimaryLead": true }
              ],
              "totalLeadsCount": 1
            }
        """.trimIndent()
        val leadsRes = json.decodeFromString<ProjectLeadsResponse>(leadsJson)
        assertEquals(1, leadsRes.leads.size)
        assertTrue(leadsRes.leads[0].isPrimaryLead)
    }
}
