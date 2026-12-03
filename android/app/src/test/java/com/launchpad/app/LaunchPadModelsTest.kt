package com.launchpad.app

import com.launchpad.app.data.local.SessionPreferences
import com.launchpad.app.data.model.CoursesResponse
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

        val coursesJson = """
            {
              "success": true,
              "courses": [
                {
                  "_id": "c1",
                  "title": "Sprint Guide",
                  "lessons": [{ "_id": "l1", "title": "Intro", "content": "Hello", "order": 0 }],
                  "progress": { "completedCount": 1, "lessonCount": 1, "completedLessonIds": ["l1"], "completedAt": "2026-12-03T10:00:00Z" }
                }
              ]
            }
        """.trimIndent()
        val coursesRes = json.decodeFromString<CoursesResponse>(coursesJson)
        assertTrue(coursesRes.courses[0].isCompleted)
    }
}
