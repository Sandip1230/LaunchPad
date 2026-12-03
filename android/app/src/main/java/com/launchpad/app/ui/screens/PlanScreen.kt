package com.launchpad.app.ui.screens

import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.aspectRatio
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
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowLeft
import androidx.compose.material.icons.automirrored.rounded.KeyboardArrowRight
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.Flag
import androidx.compose.material.icons.rounded.LocationOn
import androidx.compose.material.icons.rounded.Schedule
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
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
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import com.launchpad.app.data.model.EventDraft
import com.launchpad.app.data.model.MilestoneDraft
import com.launchpad.app.data.model.WorkspaceEvent
import com.launchpad.app.data.model.WorkspaceMilestone
import com.launchpad.app.domain.DateFormatter
import com.launchpad.app.ui.components.ConfirmDestructiveDialog
import com.launchpad.app.ui.components.EmptyWorkspaceState
import com.launchpad.app.ui.components.MetallicCard
import com.launchpad.app.ui.components.StatusPill
import com.launchpad.app.ui.state.LaunchPadUiState
import com.launchpad.app.ui.theme.LocalLaunchPadColors
import java.time.LocalDate
import java.time.YearMonth

private enum class PlanTab(val label: String) {
    MILESTONES("Milestones"),
    CALENDAR("Calendar"),
}

private val MILESTONE_STATUSES = listOf(
    "planned" to "Planned",
    "in-progress" to "In progress",
    "completed" to "Completed",
)

private val EVENT_TYPES = listOf(
    "team" to "Team",
    "meeting" to "Meeting",
    "hackathon" to "Hackathon",
    "deadline" to "Deadline",
)

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun PlanScreen(
    uiState: LaunchPadUiState,
    onRefresh: () -> Unit,
    onCreateMilestone: (MilestoneDraft) -> Unit,
    onUpdateMilestone: (String, MilestoneDraft) -> Unit,
    onChangeMilestoneStatus: (String, String) -> Unit,
    onDeleteMilestone: (String) -> Unit,
    onCreateEvent: (EventDraft) -> Unit,
    onUpdateEvent: (String, EventDraft) -> Unit,
    onDeleteEvent: (String) -> Unit,
) {
    var activeTab by rememberSaveable { mutableStateOf(PlanTab.MILESTONES) }
    var editingMilestone by remember { mutableStateOf<WorkspaceMilestone?>(null) }
    var showCreateMilestone by remember { mutableStateOf(false) }
    var deleteMilestoneCandidate by remember { mutableStateOf<WorkspaceMilestone?>(null) }

    var editingEvent by remember { mutableStateOf<WorkspaceEvent?>(null) }
    var showCreateEvent by remember { mutableStateOf(false) }
    var deleteEventCandidate by remember { mutableStateOf<WorkspaceEvent?>(null) }

    var visibleYearMonth by remember { mutableStateOf(YearMonth.now()) }
    var selectedDate by remember { mutableStateOf(LocalDate.now()) }

    val lpColors = LocalLaunchPadColors.current

    val completedMilestones = uiState.milestones.count { it.status == "completed" }
    val milestoneProgress = if (uiState.milestones.isEmpty()) 0f else {
        completedMilestones.toFloat() / uiState.milestones.size.toFloat()
    }

    val datesWithItems = remember(uiState.events, uiState.milestones, uiState.tasks) {
        val map = mutableMapOf<LocalDate, MutableSet<String>>()
        uiState.events.forEach { ev ->
            DateFormatter.parseLocalDate(ev.startsAt)?.let { d ->
                map.getOrPut(d) { mutableSetOf() }.add("event")
            }
        }
        uiState.milestones.forEach { ms ->
            DateFormatter.parseLocalDate(ms.dueDate)?.let { d ->
                map.getOrPut(d) { mutableSetOf() }.add("milestone")
            }
        }
        uiState.tasks.forEach { task ->
            DateFormatter.parseLocalDate(task.dueDate)?.let { d ->
                map.getOrPut(d) { mutableSetOf() }.add("task")
            }
        }
        map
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
                    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        Text(
                            text = if (activeTab == PlanTab.MILESTONES) "Project milestones" else "Team calendar",
                            style = MaterialTheme.typography.headlineMedium,
                            color = MaterialTheme.colorScheme.onBackground,
                        )

                        SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                            PlanTab.entries.forEachIndexed { idx, tab ->
                                SegmentedButton(
                                    selected = activeTab == tab,
                                    onClick = { activeTab = tab },
                                    shape = SegmentedButtonDefaults.itemShape(idx, PlanTab.entries.size),
                                ) {
                                    Text(tab.label)
                                }
                            }
                        }
                    }
                }

                if (activeTab == PlanTab.MILESTONES) {
                    if (uiState.milestones.isNotEmpty()) {
                        item {
                            MetallicCard(contentPadding = PaddingValues(16.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Text(
                                        text = "Milestone progress",
                                        style = MaterialTheme.typography.titleSmall,
                                        color = MaterialTheme.colorScheme.onSurface,
                                    )
                                    Text(
                                        text = "$completedMilestones / ${uiState.milestones.size} completed",
                                        style = MaterialTheme.typography.labelMedium.copy(fontFeatureSettings = "tnum"),
                                        color = lpColors.goldHighlight,
                                    )
                                }
                                Spacer(Modifier.height(10.dp))
                                LinearProgressIndicator(
                                    progress = { milestoneProgress },
                                    modifier = Modifier
                                        .fillMaxWidth()
                                        .height(8.dp)
                                        .clip(RoundedCornerShape(999.dp)),
                                    color = MaterialTheme.colorScheme.primary,
                                    trackColor = MaterialTheme.colorScheme.surfaceVariant,
                                )
                            }
                        }
                    }

                    if (uiState.milestones.isEmpty()) {
                        item {
                            EmptyWorkspaceState(
                                icon = Icons.Rounded.Flag,
                                title = "No milestones scheduled",
                                subtitle = "Add shared hackathon checkpoints so the whole team aligns around key demo dates.",
                                actionLabel = if (uiState.canManageProject) "Add milestone" else null,
                                onAction = if (uiState.canManageProject) ({ showCreateMilestone = true }) else null,
                            )
                        }
                    } else {
                        items(uiState.milestones, key = { it.id }) { milestone ->
                            MilestoneCard(
                                milestone = milestone,
                                canManage = uiState.canManageProject,
                                onStatusChange = { next -> onChangeMilestoneStatus(milestone.id, next) },
                                onEdit = { editingMilestone = milestone },
                                onDelete = { deleteMilestoneCandidate = milestone },
                            )
                        }
                    }
                } else {
                    // Calendar Month View
                    item {
                        MonthCalendarCard(
                            yearMonth = visibleYearMonth,
                            selectedDate = selectedDate,
                            datesWithItems = datesWithItems,
                            onPrevMonth = { visibleYearMonth = visibleYearMonth.minusMonths(1) },
                            onNextMonth = { visibleYearMonth = visibleYearMonth.plusMonths(1) },
                            onSelectDate = { selectedDate = it },
                        )
                    }

                    // Items on selected day
                    val dayEvents = uiState.events.filter {
                        DateFormatter.parseLocalDate(it.startsAt) == selectedDate
                    }
                    val dayMilestones = uiState.milestones.filter {
                        DateFormatter.parseLocalDate(it.dueDate) == selectedDate
                    }
                    val dayTasks = uiState.tasks.filter {
                        DateFormatter.parseLocalDate(it.dueDate) == selectedDate
                    }

                    item {
                        Text(
                            text = "Schedule for ${DateFormatter.formatShortDate(selectedDate.toString())}",
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onBackground,
                        )
                    }

                    if (dayEvents.isEmpty() && dayMilestones.isEmpty() && dayTasks.isEmpty()) {
                        item {
                            MetallicCard(contentPadding = PaddingValues(14.dp)) {
                                Text(
                                    text = "Nothing scheduled on this day.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                        }
                    } else {
                        items(dayEvents, key = { "day-ev-${it.id}" }) { event ->
                            EventCard(
                                event = event,
                                canManage = uiState.canManageProject,
                                onEdit = { editingEvent = event },
                                onDelete = { deleteEventCandidate = event },
                            )
                        }
                        items(dayMilestones, key = { "day-ms-${it.id}" }) { ms ->
                            MetallicCard(contentPadding = PaddingValues(14.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Text(ms.title, style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                                    StatusPill("Milestone", MaterialTheme.colorScheme.primary)
                                }
                            }
                        }
                        items(dayTasks, key = { "day-tk-${it.id}" }) { task ->
                            MetallicCard(contentPadding = PaddingValues(14.dp)) {
                                Row(
                                    modifier = Modifier.fillMaxWidth(),
                                    horizontalArrangement = Arrangement.SpaceBetween,
                                    verticalAlignment = Alignment.CenterVertically,
                                ) {
                                    Text(task.title, style = MaterialTheme.typography.titleSmall, modifier = Modifier.weight(1f))
                                    StatusPill("Task due", lpColors.statusProgress)
                                }
                            }
                        }
                    }

                    // All upcoming events section
                    item {
                        Spacer(Modifier.height(4.dp))
                        Text(
                            text = "All team events (${uiState.events.size})",
                            style = MaterialTheme.typography.titleMedium,
                            color = MaterialTheme.colorScheme.onBackground,
                        )
                    }

                    if (uiState.events.isEmpty()) {
                        item {
                            EmptyWorkspaceState(
                                icon = Icons.Rounded.CalendarMonth,
                                title = "No calendar events yet",
                                subtitle = "Schedule standups, mentor sessions, and hackathon deadlines.",
                                actionLabel = if (uiState.canManageProject) "Schedule event" else null,
                                onAction = if (uiState.canManageProject) ({ showCreateEvent = true }) else null,
                            )
                        }
                    } else {
                        items(uiState.events, key = { "all-ev-${it.id}" }) { event ->
                            EventCard(
                                event = event,
                                canManage = uiState.canManageProject,
                                onEdit = { editingEvent = event },
                                onDelete = { deleteEventCandidate = event },
                            )
                        }
                    }
                }
            }
        }

        if (uiState.canManageProject) {
            FloatingActionButton(
                onClick = {
                    if (activeTab == PlanTab.MILESTONES) showCreateMilestone = true else showCreateEvent = true
                },
                containerColor = MaterialTheme.colorScheme.primary,
                contentColor = MaterialTheme.colorScheme.onPrimary,
                modifier = Modifier
                    .align(Alignment.BottomEnd)
                    .padding(16.dp),
            ) {
                Icon(
                    imageVector = Icons.Rounded.Add,
                    contentDescription = if (activeTab == PlanTab.MILESTONES) "Add milestone" else "Schedule event",
                )
            }
        }
    }

    if (showCreateMilestone || editingMilestone != null) {
        val target = editingMilestone
        MilestoneEditorSheet(
            existing = target,
            onDismiss = {
                showCreateMilestone = false
                editingMilestone = null
            },
            onSave = { draft ->
                if (target != null) onUpdateMilestone(target.id, draft) else onCreateMilestone(draft)
                showCreateMilestone = false
                editingMilestone = null
            },
        )
    }

    if (deleteMilestoneCandidate != null) {
        val target = deleteMilestoneCandidate!!
        ConfirmDestructiveDialog(
            title = "Delete milestone?",
            body = "Remove “${target.title}” from the project roadmap?",
            confirmLabel = "Delete",
            onConfirm = {
                onDeleteMilestone(target.id)
                deleteMilestoneCandidate = null
            },
            onDismiss = { deleteMilestoneCandidate = null },
        )
    }

    if (showCreateEvent || editingEvent != null) {
        val target = editingEvent
        EventEditorSheet(
            existing = target,
            defaultDate = selectedDate,
            onDismiss = {
                showCreateEvent = false
                editingEvent = null
            },
            onSave = { draft ->
                if (target != null) onUpdateEvent(target.id, draft) else onCreateEvent(draft)
                showCreateEvent = false
                editingEvent = null
            },
        )
    }

    if (deleteEventCandidate != null) {
        val target = deleteEventCandidate!!
        ConfirmDestructiveDialog(
            title = "Delete calendar event?",
            body = "Cancel and remove “${target.title}” from the team calendar?",
            confirmLabel = "Delete",
            onConfirm = {
                onDeleteEvent(target.id)
                deleteEventCandidate = null
            },
            onDismiss = { deleteEventCandidate = null },
        )
    }
}

@Composable
private fun MilestoneCard(
    milestone: WorkspaceMilestone,
    canManage: Boolean,
    onStatusChange: (String) -> Unit,
    onEdit: () -> Unit,
    onDelete: () -> Unit,
) {
    val lpColors = LocalLaunchPadColors.current
    val accent = when (milestone.status) {
        "completed" -> lpColors.statusDone
        "in-progress" -> lpColors.statusProgress
        else -> MaterialTheme.colorScheme.primary
    }
    val label = MILESTONE_STATUSES.firstOrNull { it.first == milestone.status }?.second ?: milestone.status

    MetallicCard(contentPadding = PaddingValues(16.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.Top,
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(milestone.title, style = MaterialTheme.typography.titleMedium)
                Spacer(Modifier.height(2.dp))
                Text(
                    text = buildList {
                        add("Due ${DateFormatter.formatShortDate(milestone.dueDate)}")
                        if (milestone.project.isNotBlank()) add(milestone.project)
                    }.joinToString(" · "),
                    style = MaterialTheme.typography.labelSmall.copy(fontFeatureSettings = "tnum"),
                    color = lpColors.goldHighlight,
                )
            }
            Spacer(Modifier.width(8.dp))
            StatusPill(label, accent)
        }

        if (milestone.description.isNotBlank()) {
            Spacer(Modifier.height(8.dp))
            Text(
                text = milestone.description,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }

        if (canManage) {
            Spacer(Modifier.height(12.dp))
            SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                MILESTONE_STATUSES.forEachIndexed { idx, (code, name) ->
                    SegmentedButton(
                        selected = milestone.status == code,
                        onClick = { if (milestone.status != code) onStatusChange(code) },
                        shape = SegmentedButtonDefaults.itemShape(idx, MILESTONE_STATUSES.size),
                    ) {
                        Text(name, style = MaterialTheme.typography.labelSmall, maxLines = 1)
                    }
                }
            }
            Spacer(Modifier.height(4.dp))
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                IconButton(onClick = onEdit) {
                    Icon(Icons.Rounded.Edit, contentDescription = "Edit milestone")
                }
                IconButton(onClick = onDelete) {
                    Icon(
                        Icons.Rounded.DeleteOutline,
                        contentDescription = "Delete milestone",
                        tint = MaterialTheme.colorScheme.error,
                    )
                }
            }
        }
    }
}

@Composable
private fun MonthCalendarCard(
    yearMonth: YearMonth,
    selectedDate: LocalDate,
    datesWithItems: Map<LocalDate, Set<String>>,
    onPrevMonth: () -> Unit,
    onNextMonth: () -> Unit,
    onSelectDate: (LocalDate) -> Unit,
) {
    val lpColors = LocalLaunchPadColors.current
    val today = LocalDate.now()
    val firstDay = yearMonth.atDay(1)
    val startOffset = firstDay.dayOfWeek.value % 7 // Sunday = 0
    val totalDays = yearMonth.lengthOfMonth()
    val totalCells = ((startOffset + totalDays + 6) / 7) * 7

    MetallicCard(contentPadding = PaddingValues(14.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            IconButton(onClick = onPrevMonth) {
                Icon(Icons.AutoMirrored.Rounded.KeyboardArrowLeft, contentDescription = "Previous month")
            }
            Text(
                text = DateFormatter.formatMonthYear(yearMonth.year, yearMonth.monthValue),
                style = MaterialTheme.typography.titleMedium,
            )
            IconButton(onClick = onNextMonth) {
                Icon(Icons.AutoMirrored.Rounded.KeyboardArrowRight, contentDescription = "Next month")
            }
        }

        Spacer(Modifier.height(6.dp))

        Row(modifier = Modifier.fillMaxWidth()) {
            listOf("Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat").forEach { day ->
                Text(
                    text = day,
                    style = MaterialTheme.typography.labelSmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.Center,
                    modifier = Modifier.weight(1f),
                )
            }
        }

        Spacer(Modifier.height(6.dp))

        Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
            for (row in 0 until totalCells / 7) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                ) {
                    for (col in 0 until 7) {
                        val cellIndex = row * 7 + col
                        val dayNum = cellIndex - startOffset + 1
                        if (dayNum < 1 || dayNum > totalDays) {
                            Spacer(modifier = Modifier.weight(1f).aspectRatio(1f))
                        } else {
                            val date = yearMonth.atDay(dayNum)
                            val isSelected = date == selectedDate
                            val isToday = date == today
                            val kinds = datesWithItems[date].orEmpty()

                            Box(
                                contentAlignment = Alignment.Center,
                                modifier = Modifier
                                    .weight(1f)
                                    .aspectRatio(1f)
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(
                                        when {
                                            isSelected -> MaterialTheme.colorScheme.primary
                                            isToday -> lpColors.goldSubtleBg
                                            else -> Color.Transparent
                                        }
                                    )
                                    .then(
                                        if (isToday && !isSelected) {
                                            Modifier.border(
                                                1.dp,
                                                MaterialTheme.colorScheme.primary.copy(alpha = 0.5f),
                                                RoundedCornerShape(10.dp),
                                            )
                                        } else Modifier
                                    )
                                    .clickable { onSelectDate(date) },
                            ) {
                                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                    Text(
                                        text = dayNum.toString(),
                                        style = MaterialTheme.typography.labelMedium.copy(
                                            fontFeatureSettings = "tnum",
                                            fontWeight = if (isSelected || isToday) FontWeight.Bold else FontWeight.Normal,
                                        ),
                                        color = if (isSelected) MaterialTheme.colorScheme.onPrimary
                                        else MaterialTheme.colorScheme.onSurface,
                                    )
                                    if (kinds.isNotEmpty()) {
                                        Spacer(Modifier.height(2.dp))
                                        Row(horizontalArrangement = Arrangement.spacedBy(2.dp)) {
                                            kinds.take(3).forEach { kind ->
                                                val dotColor = if (isSelected) {
                                                    MaterialTheme.colorScheme.onPrimary
                                                } else when (kind) {
                                                    "milestone" -> MaterialTheme.colorScheme.primary
                                                    "event" -> lpColors.statusDone
                                                    else -> lpColors.statusProgress
                                                }
                                                Box(
                                                    modifier = Modifier
                                                        .size(4.dp)
                                                        .clip(CircleShape)
                                                        .background(dotColor),
                                                )
                                            }
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
private fun EventCard(
    event: WorkspaceEvent,
    canManage: Boolean,
    onEdit: () -> Unit,
    onDelete: () -> Unit,
) {
    val lpColors = LocalLaunchPadColors.current
    val badgeColor = when (event.type) {
        "hackathon" -> MaterialTheme.colorScheme.primary
        "deadline" -> lpColors.statusError
        "meeting" -> lpColors.statusProgress
        else -> lpColors.statusDone
    }
    val typeLabel = EVENT_TYPES.firstOrNull { it.first == event.type }?.second ?: event.type

    MetallicCard(contentPadding = PaddingValues(16.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.Top,
        ) {
            Text(
                text = event.title,
                style = MaterialTheme.typography.titleMedium,
                modifier = Modifier.weight(1f),
            )
            Spacer(Modifier.width(8.dp))
            StatusPill(typeLabel, badgeColor)
        }

        Spacer(Modifier.height(6.dp))

        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Icon(
                imageVector = Icons.Rounded.Schedule,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(15.dp),
            )
            Text(
                text = DateFormatter.formatEventTimeRange(event.startsAt, event.endsAt, event.allDay),
                style = MaterialTheme.typography.bodySmall.copy(fontFeatureSettings = "tnum"),
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }

        if (event.location.isNotBlank()) {
            Spacer(Modifier.height(4.dp))
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(6.dp),
            ) {
                Icon(
                    imageVector = Icons.Rounded.LocationOn,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    modifier = Modifier.size(15.dp),
                )
                Text(
                    text = event.location,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        }

        if (event.description.isNotBlank()) {
            Spacer(Modifier.height(8.dp))
            Text(
                text = event.description,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }

        if (canManage) {
            Spacer(Modifier.height(4.dp))
            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.End) {
                IconButton(onClick = onEdit) {
                    Icon(Icons.Rounded.Edit, contentDescription = "Edit event")
                }
                IconButton(onClick = onDelete) {
                    Icon(
                        Icons.Rounded.DeleteOutline,
                        contentDescription = "Delete event",
                        tint = MaterialTheme.colorScheme.error,
                    )
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun MilestoneEditorSheet(
    existing: WorkspaceMilestone?,
    onDismiss: () -> Unit,
    onSave: (MilestoneDraft) -> Unit,
) {
    var title by remember { mutableStateOf(existing?.title.orEmpty()) }
    var description by remember { mutableStateOf(existing?.description.orEmpty()) }
    var track by remember { mutableStateOf(existing?.project.orEmpty()) }
    var dueDate by remember {
        mutableStateOf(
            DateFormatter.toDateInput(existing?.dueDate).ifBlank { LocalDate.now().plusDays(3).toString() }
        )
    }
    var status by remember { mutableStateOf(existing?.status ?: "planned") }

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
                text = if (existing != null) "Edit milestone" else "New milestone",
                style = MaterialTheme.typography.headlineSmall,
            )
            OutlinedTextField(
                value = title,
                onValueChange = { title = it },
                label = { Text("Milestone title *") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = description,
                onValueChange = { description = it },
                label = { Text("Description") },
                minLines = 2,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = track,
                onValueChange = { track = it },
                label = { Text("Track / area") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = dueDate,
                onValueChange = { dueDate = it },
                label = { Text("Target date (YYYY-MM-DD) *") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                MILESTONE_STATUSES.forEachIndexed { idx, (code, label) ->
                    SegmentedButton(
                        selected = status == code,
                        onClick = { status = code },
                        shape = SegmentedButtonDefaults.itemShape(idx, MILESTONE_STATUSES.size),
                    ) {
                        Text(label)
                    }
                }
            }
            val parsedIso = DateFormatter.localDateToIso(dueDate)
            Button(
                onClick = {
                    if (title.isNotBlank() && parsedIso != null) {
                        onSave(
                            MilestoneDraft(
                                title = title,
                                description = description,
                                project = track,
                                dueDateIso = parsedIso,
                                status = status,
                            )
                        )
                    }
                },
                enabled = title.isNotBlank() && parsedIso != null,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
            ) {
                Text(if (existing != null) "Save milestone" else "Create milestone")
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun EventEditorSheet(
    existing: WorkspaceEvent?,
    defaultDate: LocalDate,
    onDismiss: () -> Unit,
    onSave: (EventDraft) -> Unit,
) {
    var title by remember { mutableStateOf(existing?.title.orEmpty()) }
    var description by remember { mutableStateOf(existing?.description.orEmpty()) }
    var location by remember { mutableStateOf(existing?.location.orEmpty()) }
    var dateStr by remember {
        mutableStateOf(
            DateFormatter.toDateInput(existing?.startsAt).ifBlank { defaultDate.toString() }
        )
    }
    var startTime by remember { mutableStateOf("10:00") }
    var endTime by remember { mutableStateOf("11:00") }
    var allDay by remember { mutableStateOf(existing?.allDay ?: false) }
    var type by remember { mutableStateOf(existing?.type ?: "team") }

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
                text = if (existing != null) "Edit event" else "Schedule team event",
                style = MaterialTheme.typography.headlineSmall,
            )
            OutlinedTextField(
                value = title,
                onValueChange = { title = it },
                label = { Text("Event title *") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = dateStr,
                onValueChange = { dateStr = it },
                label = { Text("Date (YYYY-MM-DD) *") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.clickable { allDay = !allDay },
            ) {
                Checkbox(checked = allDay, onCheckedChange = { allDay = it })
                Text("All-day event", style = MaterialTheme.typography.bodyMedium)
            }
            if (!allDay) {
                Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedTextField(
                        value = startTime,
                        onValueChange = { startTime = it },
                        label = { Text("Start (HH:MM)") },
                        singleLine = true,
                        modifier = Modifier.weight(1f),
                    )
                    OutlinedTextField(
                        value = endTime,
                        onValueChange = { endTime = it },
                        label = { Text("End (HH:MM)") },
                        singleLine = true,
                        modifier = Modifier.weight(1f),
                    )
                }
            }
            OutlinedTextField(
                value = location,
                onValueChange = { location = it },
                label = { Text("Location or link") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = description,
                onValueChange = { description = it },
                label = { Text("Notes") },
                minLines = 2,
                modifier = Modifier.fillMaxWidth(),
            )
            SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                EVENT_TYPES.forEachIndexed { idx, (code, label) ->
                    SegmentedButton(
                        selected = type == code,
                        onClick = { type = code },
                        shape = SegmentedButtonDefaults.itemShape(idx, EVENT_TYPES.size),
                    ) {
                        Text(label, style = MaterialTheme.typography.labelSmall, maxLines = 1)
                    }
                }
            }

            val startsIso = if (allDay) {
                DateFormatter.localDateTimeToIso(dateStr, "00:00")
            } else {
                DateFormatter.localDateTimeToIso(dateStr, startTime)
            }
            val endsIso = if (allDay) {
                DateFormatter.localDateTimeToIso(dateStr, "23:59")
            } else {
                DateFormatter.localDateTimeToIso(dateStr, endTime)
            }

            Button(
                onClick = {
                    if (title.isNotBlank() && startsIso != null && endsIso != null) {
                        onSave(
                            EventDraft(
                                title = title,
                                description = description,
                                startsAtIso = startsIso,
                                endsAtIso = endsIso,
                                allDay = allDay,
                                type = type,
                                location = location,
                            )
                        )
                    }
                },
                enabled = title.isNotBlank() && startsIso != null && endsIso != null,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
            ) {
                Text(if (existing != null) "Save event" else "Schedule event")
            }
        }
    }
}
