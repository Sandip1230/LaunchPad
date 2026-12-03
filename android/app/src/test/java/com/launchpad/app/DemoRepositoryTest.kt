package com.launchpad.app

import com.launchpad.app.data.model.AnnouncementDraft
import com.launchpad.app.data.model.TaskDraft
import com.launchpad.app.data.repository.DemoLaunchPadRepository
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class DemoRepositoryTest {

    @Test
    fun supportsFullWorkspaceCrudAndCourseCertificateUnlock() = runTest {
        val repo = DemoLaunchPadRepository()
        val projects = repo.getProjects()
        assertTrue(projects.isNotEmpty())
        val pid = projects.first().id

        val created = repo.createTask(TaskDraft(title = "Ship Android APK", status = "todo"))
        assertEquals("Ship Android APK", created.title)
        repo.updateTaskStatus(created.id, "done")
        assertEquals("done", repo.getTasks(pid).first { it.id == created.id }.status)

        repo.createAnnouncement(AnnouncementDraft(title = "Demo Live", message = "APK tested", pinned = true))
        assertTrue(repo.getAnnouncements(pid).first().pinned)

        val courses = repo.getCourses(pid)
        val incomplete = courses.first { !it.isCompleted }
        val remainingLesson = incomplete.lessons.first { !incomplete.progress.completedLessonIds.contains(it.id) }
        val result = repo.completeLesson(incomplete.id, remainingLesson.id)
        assertTrue(result.completedAt != null)

        val cert = repo.getCertificate(incomplete.id)
        assertEquals(incomplete.title, cert.course)
    }
}
