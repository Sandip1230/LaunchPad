package com.launchpad.app.ui.screens

import androidx.compose.foundation.horizontalScroll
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
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Assignment
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CalendarToday
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.PersonOutline
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material3.Button
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.ExposedDropdownMenuBox
import androidx.compose.material3.ExposedDropdownMenuDefaults
import androidx.compose.material3.FilterChip
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.MenuAnchorType
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.launchpad.app.data.model.RosterMember
import com.launchpad.app.data.model.TaskDraft
import com.launchpad.app.data.model.WorkspaceTask
import com.launchpad.app.domain.DateFormatter
import com.launchpad.app.ui.components.ConfirmDestructiveDialog
import com.launchpad.app.ui.components.EmptyWorkspaceState
import com.launchpad.app.ui.components.LoadingInlineState
import com.launchpad.app.ui.components.MetallicCard
import com.launchpad.app.ui.components.StatusPill
import com.launchpad.app.ui.state.LaunchPadUiState
import com.launchpad.app.ui.theme.LocalLaunchPadColors

private val TASK_STATUSES = listOf(
    "todo" to "To do",
    "in-progress" to "In progress",
    "done" to "Done",
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun TasksScreen(
    uiState: LaunchPadUiState,
    onRefresh: () -> Unit,
    onCreateTask: (TaskDraft) -> Unit,
    onUpdateTask: (String, TaskDraft) -> Unit,
    onChangeStatus: (String, String) -> Unit,
    onDeleteTask: (String) -> Unit,
) {
    var statusFilter by rememberSaveable { mutableStateOf("all") }
    var searchQuery by rememberSaveable { mutableStateOf("") }
    var editorTask by remember { mutableStateOf<WorkspaceTask?>(null) }
    var showCreateSheet by remember { mutableStateOf(false) }
    var deleteCandidate by remember { mutableStateOf<WorkspaceTask?>(null) }

    val filteredTasks = remember(uiState.tasks, statusFilter, searchQuery) {
        val term = searchQuery.trim().lowercase()
        uiState.tasks.filter { task ->
            val matchStatus = statusFilter == "all" || task.status == statusFilter
            val matchSearch = term.isEmpty() || listOfNotNull(
                task.title,
                task.description,
                task.project,
                task.assignedTo?.name,
            ).any { it.lowercase().contains(term) }
            matchStatus && matchSearch
        }
    }

    val counts = remember(uiState.tasks) {
        mapOf(
            "all" to uiState.tasks.size,
            "todo" to uiState.tasks.count { it.status == "todo" },
            "in-progress" to uiState.tasks.count { it.status == "in-progress" },
            "done" to uiState.tasks.count { it.status == "done" },
        )
    }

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
                    bottom = if (uiState.canManageProject) 88.dp else 24.dp,
                ),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                item {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text(
                            text = if (uiState.canManageProject) "Team task board" else "Your assigned tasks",
                            style = MaterialTheme.typography.headlineMedium,
                            color = MaterialTheme.colorScheme.onBackground,
                        )

                        OutlinedTextField(
                            value = searchQuery,
                            onValueChange = { searchQuery = it },
                            placeholder = { Text("Search tasks, tracks, or assignees") },
                            leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth(),
                        )

                        Row(
                            modifier = Modifier
                                .fillMaxWidth()
                                .horizontalScroll(rememberScrollState()),
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            listOf("all" to "All")
                                .plus(TASK_STATUSES)
                                .forEach { (key, label) ->
                                    val count = counts[key] ?: 0
                                    FilterChip(
                                        selected = statusFilter == key,
                                        onClick = { statusFilter = key },
                                        label = { Text("$label ($count)") },
                                    )
                                }
                        }
                    }
                }

                when {
                    uiState.workspaceLoading && uiState.tasks.isEmpty() -> {
                        item { LoadingInlineState("Loading tasks…") }
                    }

                    filteredTasks.isEmpty() -> {
                        item {
                            EmptyWorkspaceState(
                                icon = Icons.AutoMirrored.Rounded.Assignment,
                                title = if (uiState.tasks.isEmpty()) "No tasks yet" else "No matching tasks",
                                subtitle = if (uiState.canManageProject) {
                                    "Create a sprint task and assign it to an active project teammate."
                                } else {
                                    "Tasks assigned to you in this project will appear here."
                                },
                                actionLabel = if (uiState.canManageProject) "Create task" else null,
                                onAction = if (uiState.canManageProject) ({ showCreateSheet = true }) else null,
                            )
                        }
                    }

                    else -> {
                        items(filteredTasks, key = { it.id }) { task ->
                            TaskItemCard(
                                task = task,
                                canManage = uiState.canManageProject,
                                busy = uiState.actionBusy,
                                onStatusChange = { nextStatus -> onChangeStatus(task.id, nextStatus) },
                                onEdit = { editorTask = task },
                                onDelete = { deleteCandidate = task },
                            )
                        }
                    }
                }
            }
        }

        if (uiState.canManageProject) {
            FloatingActionButton(
                onClick = { showCreateSheet = true },
                containerColor = MaterialTheme.colorScheme.primary,
                contentColor = MaterialTheme.colorScheme.onPrimary,
                modifier = Modifier
                    .align(Alignment.BottomEnd)
                    .padding(16.dp),
            ) {
                Icon(Icons.Rounded.Add, contentDescription = "Create task")
            }
        }
    }

    if (showCreateSheet || editorTask != null) {
        val editing = editorTask
        TaskEditorSheet(
            existing = editing,
            members = uiState.rosterUsers.filter { it.role == "member" && it.isActive && it.isProjectMember },
            onDismiss = {
                showCreateSheet = false
                editorTask = null
            },
            onSave = { draft ->
                if (editing != null) onUpdateTask(editing.id, draft) else onCreateTask(draft)
                showCreateSheet = false
                editorTask = null
            },
        )
    }

    if (deleteCandidate != null) {
        val target = deleteCandidate!!
        ConfirmDestructiveDialog(
            title = "Delete task?",
            body = "Remove “${target.title}” from this project’s task board? This action cannot be undone.",
            confirmLabel = "Delete",
            onConfirm = {
                onDeleteTask(target.id)
                deleteCandidate = null
            },
            onDismiss = { deleteCandidate = null },
        )
    }
}

@Composable
private fun TaskItemCard(
    task: WorkspaceTask,
    canManage: Boolean,
    busy: Boolean,
    onStatusChange: (String) -> Unit,
    onEdit: () -> Unit,
    onDelete: () -> Unit,
) {
    val lpColors = LocalLaunchPadColors.current
    val statusColor = when (task.status) {
        "done" -> lpColors.statusDone
        "in-progress" -> lpColors.statusProgress
        else -> MaterialTheme.colorScheme.primary
    }
    val statusLabel = TASK_STATUSES.firstOrNull { it.first == task.status }?.second ?: task.status

    MetallicCard(contentPadding = PaddingValues(16.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.Top,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = task.title,
                    style = MaterialTheme.typography.titleMedium,
                    color = MaterialTheme.colorScheme.onSurface,
                )
                if (task.project.isNotBlank()) {
                    Spacer(Modifier.height(2.dp))
                    Text(
                        text = task.project,
                        style = MaterialTheme.typography.labelSmall,
                        color = lpColors.goldHighlight,
                    )
                }
            }
            Spacer(Modifier.width(8.dp))
            StatusPill(label = statusLabel, accentColor = statusColor)
        }

        if (task.description.isNotBlank()) {
            Spacer(Modifier.height(8.dp))
            Text(
                text = task.description,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }

        Spacer(Modifier.height(10.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(14.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(4.dp),
                modifier = Modifier.weight(1f),
            ) {
                Icon(
                    imageVector = Icons.Rounded.PersonOutline,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(15.dp),
                )
                Text(
                    text = task.assignedTo?.let { "${it.name} (${it.post})" } ?: "Unassigned",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
            if (!task.dueDate.isNullOrBlank()) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.CalendarToday,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        modifier = Modifier.size(14.dp),
                    )
                    Text(
                        text = DateFormatter.formatShortDate(task.dueDate),
                        style = MaterialTheme.typography.bodySmall.copy(fontFeatureSettings = "tnum"),
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }

        Spacer(Modifier.height(12.dp))

        // Quick status switcher
        SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
            TASK_STATUSES.forEachIndexed { idx, (code, label) ->
                SegmentedButton(
                    selected = task.status == code,
                    onClick = { if (task.status != code && !busy) onStatusChange(code) },
                    shape = SegmentedButtonDefaults.itemShape(idx, TASK_STATUSES.size),
                    enabled = !busy,
                ) {
                    Text(label, style = MaterialTheme.typography.labelSmall, maxLines = 1)
                }
            }
        }

        if (canManage) {
            Spacer(Modifier.height(6.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.End,
            ) {
                IconButton(onClick = onEdit) {
                    Icon(
                        imageVector = Icons.Rounded.Edit,
                        contentDescription = "Edit task",
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                IconButton(onClick = onDelete) {
                    Icon(
                        imageVector = Icons.Rounded.DeleteOutline,
                        contentDescription = "Delete task",
                        tint = MaterialTheme.colorScheme.error,
                    )
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun TaskEditorSheet(
    existing: WorkspaceTask?,
    members: List<RosterMember>,
    onDismiss: () -> Unit,
    onSave: (TaskDraft) -> Unit,
) {
    var title by remember { mutableStateOf(existing?.title.orEmpty()) }
    var description by remember { mutableStateOf(existing?.description.orEmpty()) }
    var track by remember { mutableStateOf(existing?.project.orEmpty()) }
    var dueDate by remember { mutableStateOf(DateFormatter.toDateInput(existing?.dueDate)) }
    var status by remember { mutableStateOf(existing?.status ?: "todo") }
    var selectedAssigneeId by remember { mutableStateOf(existing?.assignedTo?.id.orEmpty()) }
    var assigneeExpanded by remember { mutableStateOf(false) }

    val selectedAssigneeName = members.firstOrNull { it.id == selectedAssigneeId }
        ?.let { "${it.name} · ${it.post}" }
        ?: existing?.assignedTo?.takeIf { it.id == selectedAssigneeId }?.name
        ?: "Unassigned"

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
                text = if (existing != null) "Edit task" else "New sprint task",
                style = MaterialTheme.typography.headlineSmall,
            )

            OutlinedTextField(
                value = title,
                onValueChange = { title = it },
                label = { Text("Task title *") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )

            OutlinedTextField(
                value = description,
                onValueChange = { description = it },
                label = { Text("Description") },
                minLines = 2,
                maxLines = 4,
                modifier = Modifier.fillMaxWidth(),
            )

            OutlinedTextField(
                value = track,
                onValueChange = { track = it },
                label = { Text("Workstream / track label") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )

            ExposedDropdownMenuBox(
                expanded = assigneeExpanded,
                onExpandedChange = { assigneeExpanded = !assigneeExpanded },
            ) {
                OutlinedTextField(
                    value = selectedAssigneeName,
                    onValueChange = {},
                    readOnly = true,
                    label = { Text("Assign to teammate") },
                    trailingIcon = { ExposedDropdownMenuDefaults.TrailingIcon(expanded = assigneeExpanded) },
                    modifier = Modifier
                        .menuAnchor(MenuAnchorType.PrimaryNotEditable)
                        .fillMaxWidth(),
                )
                ExposedDropdownMenu(
                    expanded = assigneeExpanded,
                    onDismissRequest = { assigneeExpanded = false },
                ) {
                    DropdownMenuItem(
                        text = { Text("Unassigned") },
                        onClick = {
                            selectedAssigneeId = ""
                            assigneeExpanded = false
                        },
                    )
                    members.forEach { member ->
                        DropdownMenuItem(
                            text = { Text("${member.name} (${member.post})") },
                            onClick = {
                                selectedAssigneeId = member.id
                                assigneeExpanded = false
                            },
                        )
                    }
                }
            }

            OutlinedTextField(
                value = dueDate,
                onValueChange = { dueDate = it },
                label = { Text("Due date (YYYY-MM-DD)") },
                placeholder = { Text("2026-12-10") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )

            SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                TASK_STATUSES.forEachIndexed { idx, (code, label) ->
                    SegmentedButton(
                        selected = status == code,
                        onClick = { status = code },
                        shape = SegmentedButtonDefaults.itemShape(idx, TASK_STATUSES.size),
                    ) {
                        Text(label)
                    }
                }
            }

            Spacer(Modifier.height(4.dp))

            Button(
                onClick = {
                    if (title.isNotBlank()) {
                        onSave(
                            TaskDraft(
                                title = title,
                                description = description,
                                project = track,
                                status = status,
                                assignedTo = selectedAssigneeId.ifBlank { null },
                                dueDateIso = DateFormatter.localDateToIso(dueDate),
                            )
                        )
                    }
                },
                enabled = title.isNotBlank(),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
            ) {
                Text(if (existing != null) "Save changes" else "Create task")
            }
        }
    }
}
