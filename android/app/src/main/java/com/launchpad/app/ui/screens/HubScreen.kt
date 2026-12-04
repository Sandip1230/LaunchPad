package com.launchpad.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Assignment
import androidx.compose.material.icons.automirrored.rounded.Send
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.Campaign
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.DoneAll
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.Flag
import androidx.compose.material.icons.rounded.Forum
import androidx.compose.material.icons.rounded.GroupAdd
import androidx.compose.material.icons.rounded.History
import androidx.compose.material.icons.rounded.Mail
import androidx.compose.material.icons.rounded.NotificationsNone
import androidx.compose.material.icons.rounded.PersonRemove
import androidx.compose.material.icons.rounded.PushPin
import androidx.compose.material.icons.rounded.WorkspacePremium
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import com.launchpad.app.data.model.ActivityEntry
import com.launchpad.app.data.model.AnnouncementDraft
import com.launchpad.app.data.model.ProjectLeadOption
import com.launchpad.app.data.model.WorkspaceAnnouncement
import com.launchpad.app.data.model.WorkspaceNotification
import com.launchpad.app.domain.DateFormatter
import com.launchpad.app.ui.components.ConfirmDestructiveDialog
import com.launchpad.app.ui.components.EmptyWorkspaceState
import com.launchpad.app.ui.components.MetallicCard
import com.launchpad.app.ui.components.StatusPill
import com.launchpad.app.ui.state.LaunchPadUiState
import com.launchpad.app.ui.theme.LocalLaunchPadColors

private enum class HubTab(val label: String) {
    ANNOUNCEMENTS("Updates"),
    NOTIFICATIONS("Inbox"),
    ACTIVITY("Activity"),
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun HubScreen(
    uiState: LaunchPadUiState,
    onRefresh: () -> Unit,
    onCreateAnnouncement: (AnnouncementDraft) -> Unit,
    onUpdateAnnouncement: (String, AnnouncementDraft) -> Unit,
    onDeleteAnnouncement: (String) -> Unit,
    onMarkNotificationRead: (String) -> Unit,
    onMarkAllNotificationsRead: () -> Unit,
    onSendTeamMessage: (title: String, message: String) -> Unit,
    onSendLeadMessage: (title: String, message: String, sendToAll: Boolean, recipientIds: List<String>) -> Unit,
    onNavigateFromNotification: (String) -> Unit,
) {
    var activeTab by rememberSaveable { mutableStateOf(HubTab.ANNOUNCEMENTS) }
    var editingAnnouncement by remember { mutableStateOf<WorkspaceAnnouncement?>(null) }
    var showCreateAnnouncement by remember { mutableStateOf(false) }
    var showTeamMessageSheet by remember { mutableStateOf(false) }
    var showLeadMessageSheet by remember { mutableStateOf(false) }
    var deleteCandidate by remember { mutableStateOf<WorkspaceAnnouncement?>(null) }

    Box(modifier = Modifier.fillMaxSize()) {
        PullToRefreshBox(
            isRefreshing = uiState.isRefreshing,
            onRefresh = onRefresh,
            modifier = Modifier.fillMaxSize(),
        ) {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(
                    start = 16.dp,
                    end = 16.dp,
                    top = 14.dp,
                    bottom = if (uiState.canManageProject && activeTab == HubTab.ANNOUNCEMENTS) 88.dp else 24.dp,
                ),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                item {
                    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text(
                                text = when (activeTab) {
                                    HubTab.ANNOUNCEMENTS -> "Announcements"
                                    HubTab.NOTIFICATIONS -> "Notifications"
                                    HubTab.ACTIVITY -> "Activity feed"
                                },
                                style = MaterialTheme.typography.headlineMedium,
                                color = MaterialTheme.colorScheme.onBackground,
                            )
                            if (activeTab == HubTab.NOTIFICATIONS) {
                                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                                    if (uiState.projectLeads.isNotEmpty()) {
                                        TextButton(onClick = { showLeadMessageSheet = true }) {
                                            Icon(Icons.Rounded.Mail, contentDescription = null, modifier = Modifier.size(16.dp))
                                            Spacer(Modifier.width(4.dp))
                                            Text("Message lead")
                                        }
                                    }
                                    if (uiState.unreadNotificationsCount > 0) {
                                        TextButton(onClick = onMarkAllNotificationsRead) {
                                            Icon(Icons.Rounded.DoneAll, contentDescription = null, modifier = Modifier.size(16.dp))
                                            Spacer(Modifier.width(4.dp))
                                            Text("Read all")
                                        }
                                    }
                                }
                            }
                        }

                        SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                            HubTab.entries.forEachIndexed { idx, tab ->
                                val label = if (tab == HubTab.NOTIFICATIONS && uiState.unreadNotificationsCount > 0) {
                                    "${tab.label} (${uiState.unreadNotificationsCount})"
                                } else tab.label
                                SegmentedButton(
                                    selected = activeTab == tab,
                                    onClick = { activeTab = tab },
                                    shape = SegmentedButtonDefaults.itemShape(idx, HubTab.entries.size),
                                ) {
                                    Text(label, maxLines = 1)
                                }
                            }
                        }
                    }
                }

                when (activeTab) {
                    HubTab.ANNOUNCEMENTS -> {
                        if (uiState.announcements.isEmpty()) {
                            item {
                                EmptyWorkspaceState(
                                    icon = Icons.Rounded.Campaign,
                                    title = "No announcements yet",
                                    subtitle = "Team broadcasts and pinned sprint notices published by leads appear here.",
                                    actionLabel = if (uiState.canManageProject) "Post announcement" else null,
                                    onAction = if (uiState.canManageProject) ({ showCreateAnnouncement = true }) else null,
                                )
                            }
                        } else {
                            items(uiState.announcements, key = { it.id }) { item ->
                                AnnouncementCard(
                                    announcement = item,
                                    canManage = uiState.canManageProject,
                                    onEdit = { editingAnnouncement = item },
                                    onDelete = { deleteCandidate = item },
                                )
                            }
                        }
                    }

                    HubTab.NOTIFICATIONS -> {
                        if (uiState.notifications.isEmpty()) {
                            item {
                                EmptyWorkspaceState(
                                    icon = Icons.Rounded.NotificationsNone,
                                    title = "Inbox clear",
                                    subtitle = "Assigned tasks, new milestones, scheduled events, and announcements will notify you here.",
                                )
                            }
                        } else {
                            items(uiState.notifications, key = { it.id }) { item ->
                                NotificationCard(
                                    notification = item,
                                    onClick = {
                                        if (!item.isRead) onMarkNotificationRead(item.id)
                                        if (item.link.isNotBlank()) onNavigateFromNotification(item.link)
                                    },
                                )
                            }
                        }
                    }

                    HubTab.ACTIVITY -> {
                        if (uiState.activity.isEmpty()) {
                            item {
                                EmptyWorkspaceState(
                                    icon = Icons.Rounded.History,
                                    title = "No activity recorded yet",
                                    subtitle = "Task status changes, new milestones, events, and team updates appear chronologically here.",
                                )
                            }
                        } else {
                            items(uiState.activity, key = { it.id }) { entry ->
                                ActivityCard(entry)
                            }
                        }
                    }
                }
            }
        }

        if (uiState.canManageProject && activeTab == HubTab.ANNOUNCEMENTS) {
            FloatingActionButton(
                onClick = { showCreateAnnouncement = true },
                containerColor = MaterialTheme.colorScheme.primary,
                contentColor = MaterialTheme.colorScheme.onPrimary,
                modifier = Modifier
                    .align(Alignment.BottomEnd)
                    .padding(16.dp),
            ) {
                Icon(Icons.Rounded.Add, contentDescription = "Post announcement")
            }
        } else if (uiState.canSendTeamMessages && activeTab == HubTab.NOTIFICATIONS) {
            FloatingActionButton(
                onClick = { showTeamMessageSheet = true },
                containerColor = MaterialTheme.colorScheme.primary,
                contentColor = MaterialTheme.colorScheme.onPrimary,
                modifier = Modifier
                    .align(Alignment.BottomEnd)
                    .padding(16.dp),
            ) {
                Icon(Icons.AutoMirrored.Rounded.Send, contentDescription = "Send team message")
            }
        }
    }

    if (showTeamMessageSheet) {
        TeamMessageSheet(
            onDismiss = { showTeamMessageSheet = false },
            onSend = { title, message ->
                onSendTeamMessage(title, message)
                showTeamMessageSheet = false
            },
        )
    }

    if (showLeadMessageSheet) {
        LeadMessageSheet(
            leads = uiState.projectLeads,
            onDismiss = { showLeadMessageSheet = false },
            onSend = { title, message, sendToAll, recipientIds ->
                onSendLeadMessage(title, message, sendToAll, recipientIds)
                showLeadMessageSheet = false
            },
        )
    }

    if (showCreateAnnouncement || editingAnnouncement != null) {
        val target = editingAnnouncement
        AnnouncementEditorSheet(
            existing = target,
            onDismiss = {
                showCreateAnnouncement = false
                editingAnnouncement = null
            },
            onSave = { draft ->
                if (target != null) onUpdateAnnouncement(target.id, draft) else onCreateAnnouncement(draft)
                showCreateAnnouncement = false
                editingAnnouncement = null
            },
        )
    }

    if (deleteCandidate != null) {
        val target = deleteCandidate!!
        ConfirmDestructiveDialog(
            title = "Delete announcement?",
            body = "Remove “${target.title}” from the team board?",
            confirmLabel = "Delete",
            onConfirm = {
                onDeleteAnnouncement(target.id)
                deleteCandidate = null
            },
            onDismiss = { deleteCandidate = null },
        )
    }
}

@Composable
private fun AnnouncementCard(
    announcement: WorkspaceAnnouncement,
    canManage: Boolean,
    onEdit: () -> Unit,
    onDelete: () -> Unit,
) {
    MetallicCard(highlighted = announcement.pinned, contentPadding = PaddingValues(16.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.Top,
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(announcement.title, style = MaterialTheme.typography.titleMedium)
                Spacer(Modifier.height(2.dp))
                Text(
                    text = buildList {
                        announcement.createdBy?.name?.takeIf { it.isNotBlank() }?.let { add(it) }
                        val rel = DateFormatter.formatRelativeTime(announcement.createdAt)
                        if (rel.isNotBlank()) add(rel)
                    }.joinToString(" · "),
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            if (announcement.pinned) {
                Spacer(Modifier.width(8.dp))
                StatusPill("Pinned", MaterialTheme.colorScheme.primary)
            }
        }

        Spacer(Modifier.height(10.dp))
        Text(
            text = announcement.message,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )

        if (canManage) {
            Spacer(Modifier.height(6.dp))
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                IconButton(onClick = onEdit) {
                    Icon(Icons.Rounded.Edit, contentDescription = "Edit announcement")
                }
                IconButton(onClick = onDelete) {
                    Icon(
                        Icons.Rounded.DeleteOutline,
                        contentDescription = "Delete announcement",
                        tint = MaterialTheme.colorScheme.error,
                    )
                }
            }
        }
    }
}

@Composable
private fun NotificationCard(
    notification: WorkspaceNotification,
    onClick: () -> Unit,
) {
    val lpColors = LocalLaunchPadColors.current
    val icon = when (notification.type) {
        "task" -> Icons.AutoMirrored.Rounded.Assignment
        "milestone" -> Icons.Rounded.Flag
        "event" -> Icons.Rounded.CalendarMonth
        "team_message" -> Icons.Rounded.Forum
        "lead_message" -> Icons.Rounded.Mail
        "member_joined" -> Icons.Rounded.GroupAdd
        "member_left" -> Icons.Rounded.PersonRemove
        else -> Icons.Rounded.Campaign
    }

    MetallicCard(
        highlighted = !notification.isRead,
        contentPadding = PaddingValues(14.dp),
        onClick = onClick,
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.Top,
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier
                    .size(36.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .background(lpColors.goldSubtleBg),
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.size(18.dp),
                )
            }
            Column(modifier = Modifier.weight(1f)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    Text(
                        text = notification.title,
                        style = MaterialTheme.typography.titleSmall,
                        fontWeight = if (!notification.isRead) FontWeight.SemiBold else FontWeight.Medium,
                        modifier = Modifier.weight(1f),
                    )
                    if (!notification.isRead) {
                        Spacer(Modifier.width(8.dp))
                        Box(
                            modifier = Modifier
                                .size(8.dp)
                                .clip(CircleShape)
                                .background(MaterialTheme.colorScheme.primary),
                        )
                    }
                }
                Spacer(Modifier.height(2.dp))
                Text(
                    text = notification.message,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
                val meta = buildList {
                    notification.createdBy?.name?.takeIf { it.isNotBlank() }?.let { add("From $it") }
                    val rel = DateFormatter.formatRelativeTime(notification.createdAt)
                    if (rel.isNotBlank()) add(rel)
                }.joinToString(" · ")
                if (meta.isNotBlank()) {
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = meta,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }
    }
}

@Composable
private fun ActivityCard(entry: ActivityEntry) {
    val lpColors = LocalLaunchPadColors.current
    val icon = when (entry.entityType) {
        "task" -> Icons.AutoMirrored.Rounded.Assignment
        "milestone" -> Icons.Rounded.Flag
        "event" -> Icons.Rounded.CalendarMonth
        "certification" -> Icons.Rounded.WorkspacePremium
        else -> Icons.Rounded.Campaign
    }

    MetallicCard(contentPadding = PaddingValues(14.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.Top,
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier
                    .size(32.dp)
                    .clip(RoundedCornerShape(8.dp))
                    .background(lpColors.goldSubtleBg),
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.size(16.dp),
                )
            }
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "${entry.actorName.ifBlank { entry.actor?.name ?: "Teammate" }} ${entry.action}",
                    style = MaterialTheme.typography.titleSmall,
                    color = MaterialTheme.colorScheme.onSurface,
                )
                if (entry.details.isNotBlank()) {
                    Spacer(Modifier.height(2.dp))
                    Text(
                        text = entry.details,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                val rel = DateFormatter.formatRelativeTime(entry.createdAt)
                if (rel.isNotBlank()) {
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = rel,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun AnnouncementEditorSheet(
    existing: WorkspaceAnnouncement?,
    onDismiss: () -> Unit,
    onSave: (AnnouncementDraft) -> Unit,
) {
    var title by remember { mutableStateOf(existing?.title.orEmpty()) }
    var message by remember { mutableStateOf(existing?.message.orEmpty()) }
    var pinned by remember { mutableStateOf(existing?.pinned ?: false) }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp)
                .padding(bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text(
                text = if (existing != null) "Edit announcement" else "Publish announcement",
                style = MaterialTheme.typography.headlineSmall,
            )
            OutlinedTextField(
                value = title,
                onValueChange = { title = it },
                label = { Text("Headline *") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = message,
                onValueChange = { message = it },
                label = { Text("Announcement body *") },
                minLines = 3,
                maxLines = 6,
                modifier = Modifier.fillMaxWidth(),
            )
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.clickable { pinned = !pinned },
            ) {
                Checkbox(checked = pinned, onCheckedChange = { pinned = it })
                Icon(Icons.Rounded.PushPin, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(6.dp))
                Text("Pin to top of team updates", style = MaterialTheme.typography.bodyMedium)
            }
            Button(
                onClick = {
                    if (title.isNotBlank() && message.isNotBlank()) {
                        onSave(AnnouncementDraft(title = title, message = message, pinned = pinned))
                    }
                },
                enabled = title.isNotBlank() && message.isNotBlank(),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
            ) {
                Text(if (existing != null) "Save update" else "Publish update")
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun TeamMessageSheet(
    onDismiss: () -> Unit,
    onSend: (title: String, message: String) -> Unit,
) {
    var title by remember { mutableStateOf("") }
    var message by remember { mutableStateOf("") }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp)
                .padding(bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text(text = "Send team message", style = MaterialTheme.typography.headlineSmall)
            Text(
                text = "Delivers directly to every active project member’s notification inbox.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            OutlinedTextField(
                value = title,
                onValueChange = { if (it.length <= 140) title = it },
                label = { Text("Subject *") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = message,
                onValueChange = { if (it.length <= 4000) message = it },
                label = { Text("Message *") },
                minLines = 3,
                maxLines = 6,
                modifier = Modifier.fillMaxWidth(),
            )
            Button(
                onClick = { onSend(title, message) },
                enabled = title.isNotBlank() && message.isNotBlank(),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
            ) {
                Icon(Icons.AutoMirrored.Rounded.Send, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(8.dp))
                Text("Send to team")
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun LeadMessageSheet(
    leads: List<ProjectLeadOption>,
    onDismiss: () -> Unit,
    onSend: (title: String, message: String, sendToAll: Boolean, recipientIds: List<String>) -> Unit,
) {
    var sendToAll by remember(leads) { mutableStateOf(leads.size > 1) }
    var selectedIds by remember(leads) {
        mutableStateOf(if (leads.size == 1) setOf(leads.first().id) else emptySet())
    }
    var title by remember { mutableStateOf("") }
    var message by remember { mutableStateOf("") }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp)
                .padding(bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text(text = "Message the project lead", style = MaterialTheme.typography.headlineSmall)
            Text(
                text = "Select an individual lead, multiple leads, or all leads at once.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )

            if (leads.size > 1) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable {
                            sendToAll = !sendToAll
                            if (!sendToAll && selectedIds.isEmpty()) {
                                selectedIds = setOf(leads.first().id)
                            }
                        },
                ) {
                    Checkbox(
                        checked = sendToAll,
                        onCheckedChange = { checked ->
                            sendToAll = checked
                            if (!checked && selectedIds.isEmpty()) {
                                selectedIds = setOf(leads.first().id)
                            }
                        },
                    )
                    Text("All leads (${leads.size})", style = MaterialTheme.typography.titleSmall)
                }
            }

            leads.forEach { lead ->
                val checked = sendToAll || selectedIds.contains(lead.id)
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier
                        .fillMaxWidth()
                        .clickable {
                            if (sendToAll) {
                                sendToAll = false
                                selectedIds = setOf(lead.id)
                            } else {
                                selectedIds = if (selectedIds.contains(lead.id)) selectedIds - lead.id else selectedIds + lead.id
                            }
                        },
                ) {
                    Checkbox(
                        checked = checked,
                        onCheckedChange = {
                            if (sendToAll) {
                                sendToAll = false
                                selectedIds = setOf(lead.id)
                            } else {
                                selectedIds = if (selectedIds.contains(lead.id)) selectedIds - lead.id else selectedIds + lead.id
                            }
                        },
                    )
                    Column {
                        Text(lead.name, style = MaterialTheme.typography.bodyMedium)
                        Text(
                            text = lead.post,
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }

            OutlinedTextField(
                value = title,
                onValueChange = { if (it.length <= 140) title = it },
                label = { Text("Subject *") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = message,
                onValueChange = { if (it.length <= 4000) message = it },
                label = { Text("Message *") },
                minLines = 3,
                maxLines = 6,
                modifier = Modifier.fillMaxWidth(),
            )
            Button(
                onClick = { onSend(title, message, sendToAll, selectedIds.toList()) },
                enabled = title.isNotBlank() && message.isNotBlank() && (sendToAll || selectedIds.isNotEmpty()),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
            ) {
                Icon(Icons.AutoMirrored.Rounded.Send, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(8.dp))
                Text("Send to lead")
            }
        }
    }
}
