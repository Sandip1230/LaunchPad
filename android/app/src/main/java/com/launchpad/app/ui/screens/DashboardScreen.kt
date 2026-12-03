package com.launchpad.app.ui.screens

import android.net.Uri
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.PickVisualMediaRequest
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AdminPanelSettings
import androidx.compose.material.icons.rounded.AutoAwesome
import androidx.compose.material.icons.rounded.FolderSpecial
import androidx.compose.material.icons.rounded.Groups
import androidx.compose.material.icons.rounded.PhotoCamera
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.WorkOutline
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.launchpad.app.data.model.TeamMember
import com.launchpad.app.domain.DailyQuoteEngine
import com.launchpad.app.domain.Designations
import com.launchpad.app.ui.components.EmptyWorkspaceState
import com.launchpad.app.ui.components.InlineErrorBanner
import com.launchpad.app.ui.components.LoadingInlineState
import com.launchpad.app.ui.components.MetallicCard
import com.launchpad.app.ui.components.StatusPill
import com.launchpad.app.ui.components.UserAvatar
import com.launchpad.app.ui.state.LaunchPadUiState
import com.launchpad.app.ui.theme.LocalLaunchPadColors

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DashboardScreen(
    uiState: LaunchPadUiState,
    onRefresh: () -> Unit,
    onUploadPhoto: (bytes: ByteArray, mimeType: String) -> Unit,
    onOpenRoster: () -> Unit,
    onOpenProjects: () -> Unit,
    onJumpToTasks: () -> Unit,
    onJumpToPlan: () -> Unit,
    onJumpToHub: () -> Unit,
) {
    val context = LocalContext.current
    val lpColors = LocalLaunchPadColors.current
    val user = uiState.user
    val activeProject = uiState.activeProject

    val designation = activeProject?.primaryDesignation
        ?.takeIf { it.isNotBlank() && it != "Unassigned" }
        ?: user?.post?.takeIf { it.isNotBlank() && it != "Unassigned" }
        ?: "Not assigned yet"

    val quote = remember(user?.id, user?.role, designation) {
        DailyQuoteEngine.getDailyQuote(user = user, activeDesignation = designation)
    }

    val photoPicker = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.PickVisualMedia()
    ) { uri: Uri? ->
        if (uri != null) {
            val mime = context.contentResolver.getType(uri) ?: "image/jpeg"
            val supportedMime = when (mime) {
                "image/png", "image/webp", "image/jpeg" -> mime
                else -> "image/jpeg"
            }
            val bytes = context.contentResolver.openInputStream(uri)?.use { it.readBytes() }
            if (bytes != null && bytes.isNotEmpty()) {
                onUploadPhoto(bytes, supportedMime)
            }
        }
    }

    val orderedTeam = remember(uiState.teamMembers) {
        uiState.teamMembers.sortedWith(
            compareBy<TeamMember> { Designations.hierarchyRank(it.post) }
                .thenBy { it.post.lowercase() }
                .thenBy { it.name.lowercase() }
        )
    }

    PullToRefreshBox(
        isRefreshing = uiState.isRefreshing,
        onRefresh = onRefresh,
        modifier = Modifier.fillMaxSize(),
    ) {
        LazyColumn(
            modifier = Modifier.fillMaxSize(),
            contentPadding = PaddingValues(horizontal = 16.dp, vertical = 14.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            // Greeting header
            item {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.Top,
                ) {
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "Welcome back, ${user?.firstName ?: "Member"}.",
                            style = MaterialTheme.typography.headlineMedium,
                            color = MaterialTheme.colorScheme.onBackground,
                        )
                        Spacer(Modifier.height(4.dp))
                        Text(
                            text = "Your profile, project team, and active sprint overview.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    Spacer(Modifier.width(8.dp))
                    StatusPill(
                        label = when {
                            uiState.isWorkspaceOwner -> "Owner"
                            uiState.canManageProject -> "Lead"
                            else -> "Member"
                        },
                        accentColor = MaterialTheme.colorScheme.primary,
                    )
                }
            }

            if (uiState.workspaceError != null) {
                item {
                    InlineErrorBanner(
                        message = uiState.workspaceError,
                        onRetry = onRefresh,
                    )
                }
            }

            // Daily role-based quote
            item {
                MetallicCard(highlighted = true, contentPadding = PaddingValues(16.dp)) {
                    Row(
                        verticalAlignment = Alignment.Top,
                        horizontalArrangement = Arrangement.spacedBy(12.dp),
                    ) {
                        Box(
                            contentAlignment = Alignment.Center,
                            modifier = Modifier
                                .size(34.dp)
                                .clip(RoundedCornerShape(10.dp))
                                .background(lpColors.goldSubtleBg),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.AutoAwesome,
                                contentDescription = null,
                                tint = MaterialTheme.colorScheme.primary,
                                modifier = Modifier.size(18.dp),
                            )
                        }
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "“${quote.text}”",
                                style = MaterialTheme.typography.bodyLarge.copy(fontStyle = FontStyle.Italic),
                                color = MaterialTheme.colorScheme.onSurface,
                            )
                            Spacer(Modifier.height(6.dp))
                            Text(
                                text = "Daily note for ${quote.roleLabel}",
                                style = MaterialTheme.typography.labelSmall,
                                color = lpColors.goldHighlight,
                            )
                        }
                    }
                }
            }

            // Profile & Assignment card
            item {
                MetallicCard(contentPadding = PaddingValues(16.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.Top,
                        horizontalArrangement = Arrangement.spacedBy(14.dp),
                    ) {
                        UserAvatar(
                            name = user?.name ?: "Member",
                            photoUrl = uiState.resolvePhoto(user?.photo),
                            size = 56.dp,
                            roundedSquare = true,
                        )
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = user?.name.orEmpty().ifBlank { "Member" },
                                style = MaterialTheme.typography.titleLarge,
                                color = MaterialTheme.colorScheme.onSurface,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                            Text(
                                text = user?.email.orEmpty(),
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                            Spacer(Modifier.height(10.dp))
                            OutlinedButton(
                                onClick = {
                                    photoPicker.launch(
                                        PickVisualMediaRequest(ActivityResultContracts.PickVisualMedia.ImageOnly)
                                    )
                                },
                                enabled = !uiState.photoUploading && !uiState.demoMode,
                                contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                            ) {
                                if (uiState.photoUploading) {
                                    CircularProgressIndicator(modifier = Modifier.size(14.dp), strokeWidth = 2.dp)
                                } else {
                                    Icon(
                                        imageVector = Icons.Rounded.PhotoCamera,
                                        contentDescription = null,
                                        modifier = Modifier.size(15.dp),
                                    )
                                }
                                Spacer(Modifier.width(6.dp))
                                Text(
                                    text = when {
                                        uiState.photoUploading -> "Uploading…"
                                        uiState.demoMode -> "Photo (Live API)"
                                        else -> "Update photo"
                                    },
                                    style = MaterialTheme.typography.labelMedium,
                                )
                            }
                        }
                    }

                    Spacer(Modifier.height(14.dp))
                    HorizontalDivider(color = lpColors.cardBorder)
                    Spacer(Modifier.height(14.dp))

                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(16.dp),
                    ) {
                        Column(modifier = Modifier.weight(1f)) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.Shield,
                                    contentDescription = null,
                                    tint = MaterialTheme.colorScheme.primary,
                                    modifier = Modifier.size(15.dp),
                                )
                                Text(
                                    text = "Designation",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                            Spacer(Modifier.height(4.dp))
                            Text(
                                text = designation,
                                style = MaterialTheme.typography.titleSmall,
                                color = MaterialTheme.colorScheme.onSurface,
                            )
                            val extras = activeProject?.additionalDesignations.orEmpty()
                            if (extras.isNotEmpty()) {
                                Spacer(Modifier.height(2.dp))
                                Text(
                                    text = extras.joinToString(" · "),
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                        }

                        Column(modifier = Modifier.weight(1f)) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp),
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.WorkOutline,
                                    contentDescription = null,
                                    tint = MaterialTheme.colorScheme.primary,
                                    modifier = Modifier.size(15.dp),
                                )
                                Text(
                                    text = "Active project",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                            Spacer(Modifier.height(4.dp))
                            Text(
                                text = activeProject?.name ?: "No project assigned",
                                style = MaterialTheme.typography.titleSmall,
                                color = MaterialTheme.colorScheme.onSurface,
                            )
                            if (!activeProject?.description.isNullOrBlank()) {
                                Spacer(Modifier.height(2.dp))
                                Text(
                                    text = activeProject!!.description,
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    maxLines = 2,
                                    overflow = TextOverflow.Ellipsis,
                                )
                            }
                        }
                    }
                }
            }

            // Compact live sprint pulse strip (clickable shortcuts)
            item {
                val openTasks = uiState.tasks.count { it.status != "done" }
                val activeMilestones = uiState.milestones.count { it.status != "completed" }
                val unreadCount = uiState.unreadNotificationsCount

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    PulseChip(
                        label = "Open tasks",
                        count = openTasks.toString(),
                        onClick = onJumpToTasks,
                        modifier = Modifier.weight(1f),
                    )
                    PulseChip(
                        label = "Milestones",
                        count = activeMilestones.toString(),
                        onClick = onJumpToPlan,
                        modifier = Modifier.weight(1f),
                    )
                    PulseChip(
                        label = "Unread",
                        count = unreadCount.toString(),
                        highlight = unreadCount > 0,
                        onClick = onJumpToHub,
                        modifier = Modifier.weight(1f),
                    )
                }
            }

            // Role-based management actions (Roster for Lead/Owner, Projects for Owner)
            if (uiState.canManageProject || uiState.isWorkspaceOwner) {
                item {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        if (uiState.canManageProject) {
                            ManagementShortcutTile(
                                icon = Icons.Rounded.AdminPanelSettings,
                                title = "Team roster",
                                subtitle = "Roles & access",
                                onClick = onOpenRoster,
                                modifier = Modifier.weight(1f),
                            )
                        }
                        if (uiState.isWorkspaceOwner) {
                            ManagementShortcutTile(
                                icon = Icons.Rounded.FolderSpecial,
                                title = "Projects",
                                subtitle = "${uiState.projects.size} active",
                                onClick = onOpenProjects,
                                modifier = Modifier.weight(1f),
                            )
                        }
                    }
                }
            }

            // Project Team Hierarchy
            item {
                MetallicCard(contentPadding = PaddingValues(16.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp),
                        ) {
                            Box(
                                contentAlignment = Alignment.Center,
                                modifier = Modifier
                                    .size(34.dp)
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(lpColors.goldSubtleBg),
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.Groups,
                                    contentDescription = null,
                                    tint = MaterialTheme.colorScheme.primary,
                                    modifier = Modifier.size(18.dp),
                                )
                            }
                            Column {
                                Text(
                                    text = "Project team",
                                    style = MaterialTheme.typography.titleLarge,
                                    color = MaterialTheme.colorScheme.onSurface,
                                )
                                Text(
                                    text = "Ordered by project designation",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                        }

                        if (orderedTeam.isNotEmpty()) {
                            StatusPill(
                                label = "${orderedTeam.size} active",
                                accentColor = MaterialTheme.colorScheme.secondary,
                            )
                        }
                    }

                    Spacer(Modifier.height(14.dp))

                    when {
                        uiState.workspaceLoading && orderedTeam.isEmpty() -> {
                            LoadingInlineState("Loading project team…")
                        }

                        orderedTeam.isEmpty() -> {
                            Text(
                                text = "No active members are assigned to this project yet.",
                                style = MaterialTheme.typography.bodyMedium,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }

                        else -> {
                            Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
                                Designations.TIERS.forEach { tier ->
                                    val membersInTier = orderedTeam.filter { member ->
                                        val rank = Designations.hierarchyRank(member.post)
                                        if (tier.rank == 3) rank >= 3 else rank == tier.rank
                                    }
                                    if (membersInTier.isNotEmpty()) {
                                        Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                                            Text(
                                                text = tier.label.uppercase(),
                                                style = MaterialTheme.typography.labelSmall,
                                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                            )
                                            membersInTier.forEachIndexed { idx, member ->
                                                TeamMemberRow(
                                                    member = member,
                                                    photoUrl = uiState.resolvePhoto(member.photo),
                                                )
                                                if (idx < membersInTier.lastIndex) {
                                                    HorizontalDivider(
                                                        color = lpColors.cardBorder.copy(alpha = 0.5f)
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

            if (activeProject == null && !uiState.projectsLoading) {
                item {
                    EmptyWorkspaceState(
                        icon = Icons.Rounded.WorkOutline,
                        title = "Not assigned to a project yet",
                        subtitle = "Ask your project lead or workspace owner to add your account to an active hackathon project.",
                    )
                }
            }

            item { Spacer(Modifier.height(12.dp)) }
        }
    }
}

@Composable
private fun PulseChip(
    label: String,
    count: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
    highlight: Boolean = false,
) {
    val lpColors = LocalLaunchPadColors.current
    Surface(
        modifier = modifier,
        onClick = onClick,
        shape = RoundedCornerShape(14.dp),
        color = MaterialTheme.colorScheme.surface,
        border = BorderStroke(
            1.dp,
            if (highlight) lpColors.cardBorderAccent else lpColors.cardBorder,
        ),
    ) {
        Column(
            modifier = Modifier.padding(horizontal = 12.dp, vertical = 10.dp),
            verticalArrangement = Arrangement.spacedBy(2.dp),
        ) {
            Text(
                text = count,
                style = MaterialTheme.typography.titleLarge.copy(fontFeatureSettings = "tnum"),
                color = if (highlight) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface,
            )
            Text(
                text = label,
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

@Composable
private fun ManagementShortcutTile(
    icon: androidx.compose.ui.graphics.vector.ImageVector,
    title: String,
    subtitle: String,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val lpColors = LocalLaunchPadColors.current
    Surface(
        modifier = modifier,
        onClick = onClick,
        shape = RoundedCornerShape(14.dp),
        color = lpColors.goldSubtleBg,
        border = BorderStroke(1.dp, lpColors.cardBorderAccent),
    ) {
        Row(
            modifier = Modifier.padding(14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(22.dp),
            )
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = title,
                    style = MaterialTheme.typography.titleSmall,
                    color = MaterialTheme.colorScheme.onSurface,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
                Text(
                    text = subtitle,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }
        }
    }
}

@Composable
private fun TeamMemberRow(
    member: TeamMember,
    photoUrl: String?,
) {
    val roleLine = buildList {
        add(member.post.takeIf { it.isNotBlank() } ?: "Unassigned")
        addAll(member.additionalDesignations)
    }.joinToString(" · ")

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(vertical = 6.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        UserAvatar(name = member.name, photoUrl = photoUrl, size = 36.dp)
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = member.name,
                style = MaterialTheme.typography.titleSmall,
                fontWeight = FontWeight.Medium,
                color = MaterialTheme.colorScheme.onSurface,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
            Text(
                text = roleLine,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}
