package com.launchpad.app

import com.launchpad.app.data.model.AnnouncementDraft
import com.launchpad.app.data.model.CertificationDraft
import com.launchpad.app.data.model.TaskDraft
import com.launchpad.app.data.repository.DemoLaunchPadRepository
import kotlinx.coroutines.test.runTest
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Test

class DemoRepositoryTest {

    @Test
    fun supportsWorkspaceCrudCertificationsAndLeadMessaging() = runTest {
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

        val cert = repo.createCertification(
            CertificationDraft(
                title = "Hackathon 2026 Winner",
                eventName = "Smart India Hackathon",
                driveUrl = "https://drive.google.com/file/d/test123/view",
            )
        )
        assertEquals("Hackathon 2026 Winner", cert.title)
        val commented = repo.addCertificationComment(cert.id, "Great achievement!")
        assertEquals(1, commented.comments.size)

        val updatedAccess = repo.updateCertificationDefaultAccess("comment")
        assertEquals("comment", updatedAccess.access.defaultAccess)

        val leads = repo.getProjectLeads(pid)
        assertTrue(leads.isNotEmpty())
        val sentCount = repo.sendLeadMessage(
            title = "Need review",
            message = "Please review our pitch deck.",
            sendToAll = false,
            recipientIds = listOf(leads.first().id),
        )
        assertEquals(1, sentCount)
    }
}
