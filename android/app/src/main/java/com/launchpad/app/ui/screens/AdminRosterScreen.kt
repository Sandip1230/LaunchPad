package com.launchpad.app.ui.screens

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
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Badge
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.PersonAdd
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.Workspaces
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.launchpad.app.data.model.RosterMember
import com.launchpad.app.ui.components.ConfirmDestructiveDialog
import com.launchpad.app.ui.components.EmptyWorkspaceState
import com.launchpad.app.ui.components.MetallicCard
import com.launchpad.app.ui.components.StatusPill
import com.launchpad.app.ui.components.UserAvatar
import com.launchpad.app.ui.state.LaunchPadUiState
import com.launchpad.app.ui.theme.LocalLaunchPadColors

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AdminRosterScreen(
    uiState: LaunchPadUiState,
    onRefresh: () -> Unit,
    onAssignPrimaryPost: (userId: String, post: String) -> Unit,
    onAssignAdditionalDesignations: (userId: String, designations: List<String>) -> Unit,
    onToggleActive: (userId: String, isActive: Boolean) -> Unit,
    onRemoveMember: (userId: String) -> Unit,
    onAddMemberByEmail: (email: String, primaryPost: String, additional: List<String>) -> Unit,
) {
    var search by rememberSaveable { mutableStateOf("") }
    var primaryPickerFor by remember { mutableStateOf<RosterMember?>(null) }
    var extraPickerFor by remember { mutableStateOf<RosterMember?>(null) }
    var removeCandidate by remember { mutableStateOf<RosterMember?>(null) }
    var showAddMemberSheet by remember { mutableStateOf(false) }

    val filtered = remember(uiState.rosterUsers, search) {
        val term = search.trim().lowercase()
        if (term.isEmpty()) uiState.rosterUsers
        else uiState.rosterUsers.filter { member ->
            member.name.lowercase().contains(term) ||
                member.email.lowercase().contains(term) ||
                member.post.lowercase().contains(term) ||
                member.additionalDesignations.any { it.lowercase().contains(term) }
        }
    }

    Box(modifier = Modifier.fillMaxSize()) {
        PullToRefreshBox(
            isRefreshing = uiState.isRefreshing,
            onRefresh = onRefresh,
            modifier = Modifier.fillMaxSize(),
        ) {
            LazyColumn(
                modifier = Modifier.fillMaxSize(),
                contentPadding = PaddingValues(start = 16.dp, end = 16.dp, top = 14.dp, bottom = 88.dp),
                verticalArrangement = Arrangement.spacedBy(12.dp),
            ) {
                item {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Text(
                            text = "Team roster",
                            style = MaterialTheme.typography.headlineMedium,
                            color = MaterialTheme.colorScheme.onBackground,
                        )
                        Text(
                            text = "Assign primary and additional designations, pause access, or add registered teammates to ${uiState.activeProject?.name ?: "this project"}.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        OutlinedTextField(
                            value = search,
                            onValueChange = { search = it },
                            placeholder = { Text("Filter by name, email, or role") },
                            leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth(),
                        )
                    }
                }

                if (filtered.isEmpty()) {
                    item {
                        EmptyWorkspaceState(
                            icon = Icons.Rounded.Workspaces,
                            title = "No members found",
                            subtitle = "Add a registered member by email to assign them to this project.",
                            actionLabel = "Add member",
                            onAction = { showAddMemberSheet = true },
                        )
                    }
                } else {
                    items(filtered, key = { it.id }) { member ->
                        RosterMemberCard(
                            member = member,
                            photoUrl = uiState.resolvePhoto(member.photo),
                            isProjectLead = uiState.activeProject?.lead?.id == member.id,
                            onPickPrimary = { primaryPickerFor = member },
                            onPickAdditional = { extraPickerFor = member },
                            onToggleActive = { active -> onToggleActive(member.id, active) },
                            onRemove = { removeCandidate = member },
                        )
                    }
                }
            }
        }

        FloatingActionButton(
            onClick = { showAddMemberSheet = true },
            containerColor = MaterialTheme.colorScheme.primary,
            contentColor = MaterialTheme.colorScheme.onPrimary,
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .padding(16.dp),
        ) {
            Icon(Icons.Rounded.PersonAdd, contentDescription = "Add member to project")
        }
    }

    if (primaryPickerFor != null) {
        val member = primaryPickerFor!!
        PrimaryDesignationSheet(
            memberName = member.name,
            currentPost = member.post,
            options = uiState.assignablePosts.filterNot { it == "Lead" },
            onDismiss = { primaryPickerFor = null },
            onSelect = { selected ->
                onAssignPrimaryPost(member.id, selected)
                primaryPickerFor = null
            },
        )
    }

    if (extraPickerFor != null) {
        val member = extraPickerFor!!
        AdditionalDesignationsSheet(
            memberName = member.name,
            initialSelected = member.additionalDesignations,
            options = uiState.assignablePosts.filterNot {
                it == "Unassigned" || it == "Lead" || it == member.post
            },
            onDismiss = { extraPickerFor = null },
            onSave = { selected ->
                onAssignAdditionalDesignations(member.id, selected)
                extraPickerFor = null
            },
        )
    }

    if (showAddMemberSheet) {
        AddProjectMemberSheet(
            options = uiState.assignablePosts.filterNot { it == "Lead" },
            onDismiss = { showAddMemberSheet = false },
            onAdd = { email, primary ->
                onAddMemberByEmail(email, primary, emptyList())
                showAddMemberSheet = false
            },
        )
    }

    if (removeCandidate != null) {
        val target = removeCandidate!!
        ConfirmDestructiveDialog(
            title = "Remove from project?",
            body = "Remove ${target.name} from this project? Any tasks assigned to them will become unassigned.",
            confirmLabel = "Remove",
            onConfirm = {
                onRemoveMember(target.id)
                removeCandidate = null
            },
            onDismiss = { removeCandidate = null },
        )
    }
}

@Composable
private fun RosterMemberCard(
    member: RosterMember,
    photoUrl: String?,
    isProjectLead: Boolean,
    onPickPrimary: () -> Unit,
    onPickAdditional: () -> Unit,
    onToggleActive: (Boolean) -> Unit,
    onRemove: () -> Unit,
) {
    val lpColors = LocalLaunchPadColors.current

    MetallicCard(contentPadding = PaddingValues(16.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            UserAvatar(name = member.name, photoUrl = photoUrl, size = 42.dp)
            Column(modifier = Modifier.weight(1f)) {
                Text(member.name, style = MaterialTheme.typography.titleMedium)
                Text(
                    text = member.email,
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            StatusPill(
                label = when {
                    isProjectLead -> "Lead"
                    !member.isProjectMember -> "Outside"
                    member.isActive -> "Active"
                    else -> "Paused"
                },
                accentColor = when {
                    isProjectLead -> MaterialTheme.colorScheme.primary
                    member.isActive && member.isProjectMember -> lpColors.statusDone
                    else -> MaterialTheme.colorScheme.onSurfaceVariant
                },
            )
        }

        Spacer(Modifier.height(12.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            OutlinedButton(
                onClick = onPickPrimary,
                enabled = !isProjectLead,
                modifier = Modifier.weight(1f),
            ) {
                Icon(Icons.Rounded.Badge, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(6.dp))
                Text(member.post.ifBlank { "Unassigned" }, maxLines = 1)
            }
            OutlinedButton(
                onClick = onPickAdditional,
                enabled = member.isProjectMember,
            ) {
                Text("+ Roles (${member.additionalDesignations.size})")
            }
        }

        if (member.additionalDesignations.isNotEmpty()) {
            Spacer(Modifier.height(6.dp))
            Text(
                text = "Additional: ${member.additionalDesignations.joinToString(" · ")}",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }

        if (!isProjectLead) {
            Spacer(Modifier.height(10.dp))
            HorizontalDivider(color = lpColors.cardBorder)
            Spacer(Modifier.height(6.dp))
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Switch(
                        checked = member.isActive && member.isProjectMember,
                        onCheckedChange = onToggleActive,
                    )
                    Text(
                        text = if (member.isActive && member.isProjectMember) "Project access enabled" else "Paused / unassigned",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
                if (member.isProjectMember) {
                    IconButton(onClick = onRemove) {
                        Icon(
                            Icons.Rounded.DeleteOutline,
                            contentDescription = "Remove member",
                            tint = MaterialTheme.colorScheme.error,
                        )
                    }
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun PrimaryDesignationSheet(
    memberName: String,
    currentPost: String,
    options: List<String>,
    onDismiss: () -> Unit,
    onSelect: (String) -> Unit,
) {
    var filter by remember { mutableStateOf("") }
    val filtered = remember(options, filter) {
        val q = filter.trim().lowercase()
        if (q.isEmpty()) options else options.filter { it.lowercase().contains(q) }
    }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 20.dp)
                .padding(bottom = 20.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text("Primary designation · $memberName", style = MaterialTheme.typography.titleLarge)
            OutlinedTextField(
                value = filter,
                onValueChange = { filter = it },
                placeholder = { Text("Search 90 designations…") },
                leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            LazyColumn(modifier = Modifier.heightIn(max = 360.dp)) {
                items(filtered) { post ->
                    val selected = post == currentPost
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { onSelect(post) }
                            .padding(vertical = 12.dp, horizontal = 4.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Text(
                            text = post,
                            style = MaterialTheme.typography.bodyLarge,
                            color = if (selected) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface,
                        )
                        if (selected) {
                            Icon(
                                Icons.Rounded.Check,
                                contentDescription = "Selected",
                                tint = MaterialTheme.colorScheme.primary,
                            )
                        }
                    }
                    HorizontalDivider(color = LocalLaunchPadColors.current.cardBorder.copy(alpha = 0.4f))
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun AdditionalDesignationsSheet(
    memberName: String,
    initialSelected: List<String>,
    options: List<String>,
    onDismiss: () -> Unit,
    onSave: (List<String>) -> Unit,
) {
    var filter by remember { mutableStateOf("") }
    val selected = remember { mutableStateListOf<String>().apply { addAll(initialSelected) } }
    val filtered = remember(options, filter) {
        val q = filter.trim().lowercase()
        if (q.isEmpty()) options else options.filter { it.lowercase().contains(q) }
    }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 20.dp)
                .padding(bottom = 20.dp),
            verticalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Text("Additional roles · $memberName", style = MaterialTheme.typography.titleLarge)
            OutlinedTextField(
                value = filter,
                onValueChange = { filter = it },
                placeholder = { Text("Search roles…") },
                leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            LazyColumn(modifier = Modifier.heightIn(max = 320.dp)) {
                items(filtered) { role ->
                    val isChecked = selected.contains(role)
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable {
                                if (isChecked) selected.remove(role) else selected.add(role)
                            }
                            .padding(vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                    ) {
                        Checkbox(
                            checked = isChecked,
                            onCheckedChange = { checked ->
                                if (checked) {
                                    if (!selected.contains(role)) selected.add(role)
                                } else {
                                    selected.remove(role)
                                }
                            },
                        )
                        Text(role, style = MaterialTheme.typography.bodyMedium)
                    }
                }
            }
            Button(
                onClick = { onSave(selected.toList()) },
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
            ) {
                Text("Save additional roles (${selected.size})")
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun AddProjectMemberSheet(
    options: List<String>,
    onDismiss: () -> Unit,
    onAdd: (email: String, primaryPost: String) -> Unit,
) {
    var email by remember { mutableStateOf("") }
    var selectedPost by remember { mutableStateOf("Software Engineer") }
    var filter by remember { mutableStateOf("") }
    val filtered = remember(options, filter) {
        val q = filter.trim().lowercase()
        if (q.isEmpty()) options else options.filter { it.lowercase().contains(q) }
    }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 20.dp)
                .padding(bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text("Add member to project", style = MaterialTheme.typography.headlineSmall)
            OutlinedTextField(
                value = email,
                onValueChange = { email = it },
                label = { Text("Registered member email *") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = filter,
                onValueChange = { filter = it },
                label = { Text("Search primary designation (selected: $selectedPost)") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            LazyColumn(modifier = Modifier.heightIn(max = 200.dp)) {
                items(filtered) { post ->
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .clickable { selectedPost = post }
                            .padding(vertical = 8.dp),
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Text(
                            text = post,
                            color = if (post == selectedPost) MaterialTheme.colorScheme.primary else MaterialTheme.colorScheme.onSurface,
                        )
                        if (post == selectedPost) {
                            Icon(Icons.Rounded.Check, contentDescription = null, tint = MaterialTheme.colorScheme.primary)
                        }
                    }
                }
            }
            Button(
                onClick = {
                    if (email.isNotBlank()) onAdd(email, selectedPost)
                },
                enabled = email.isNotBlank(),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
            ) {
                Text("Add to project")
            }
        }
    }
}
