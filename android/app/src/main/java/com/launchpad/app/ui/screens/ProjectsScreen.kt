package com.launchpad.app.ui.screens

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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.FolderSpecial
import androidx.compose.material.icons.rounded.SwapHoriz
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Text
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.unit.dp
import com.launchpad.app.data.model.ProjectSummary
import com.launchpad.app.ui.components.EmptyWorkspaceState
import com.launchpad.app.ui.components.MetallicCard
import com.launchpad.app.ui.components.StatusPill
import com.launchpad.app.ui.state.LaunchPadUiState
import com.launchpad.app.ui.theme.LocalLaunchPadColors

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ProjectsScreen(
    uiState: LaunchPadUiState,
    onRefresh: () -> Unit,
    onSelectProject: (String) -> Unit,
    onCreateProject: (name: String, description: String, leadEmail: String) -> Unit,
    onRenameProject: (projectId: String, name: String) -> Unit,
    onTransferLead: (projectId: String, leadEmail: String) -> Unit,
) {
    var showCreateSheet by remember { mutableStateOf(false) }
    var transferForProject by remember { mutableStateOf<ProjectSummary?>(null) }
    var renameProjectTarget by remember { mutableStateOf<ProjectSummary?>(null) }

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
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(
                            text = "Workspace projects",
                            style = MaterialTheme.typography.headlineMedium,
                            color = MaterialTheme.colorScheme.onBackground,
                        )
                        Text(
                            text = "Create isolated hackathon projects, switch active context, or transfer lead access.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }

                if (uiState.projects.isEmpty()) {
                    item {
                        EmptyWorkspaceState(
                            icon = Icons.Rounded.FolderSpecial,
                            title = "No projects created",
                            subtitle = "Spin up your first hackathon team workspace and assign a project lead.",
                            actionLabel = "Create project",
                            onAction = { showCreateSheet = true },
                        )
                    }
                } else {
                    items(uiState.projects, key = { it.id }) { project ->
                        val isActive = project.id == uiState.activeProjectId
                        ProjectCard(
                            project = project,
                            isActive = isActive,
                            onSelect = { onSelectProject(project.id) },
                            onRename = { renameProjectTarget = project },
                            onTransferLead = { transferForProject = project },
                        )
                    }
                }
            }
        }

        FloatingActionButton(
            onClick = { showCreateSheet = true },
            containerColor = MaterialTheme.colorScheme.primary,
            contentColor = MaterialTheme.colorScheme.onPrimary,
            modifier = Modifier
                .align(Alignment.BottomEnd)
                .padding(16.dp),
        ) {
            Icon(Icons.Rounded.Add, contentDescription = "Create project")
        }
    }

    if (showCreateSheet) {
        CreateProjectSheet(
            onDismiss = { showCreateSheet = false },
            onCreate = { name, desc, leadEmail ->
                onCreateProject(name, desc, leadEmail)
                showCreateSheet = false
            },
        )
    }

    if (transferForProject != null) {
        val target = transferForProject!!
        TransferLeadSheet(
            projectName = target.name,
            onDismiss = { transferForProject = null },
            onTransfer = { email ->
                onTransferLead(target.id, email)
                transferForProject = null
            },
        )
    }

    if (renameProjectTarget != null) {
        val target = renameProjectTarget!!
        RenameProjectSheet(
            currentName = target.name,
            onDismiss = { renameProjectTarget = null },
            onRename = { nextName ->
                onRenameProject(target.id, nextName)
                renameProjectTarget = null
            },
        )
    }
}

@Composable
private fun ProjectCard(
    project: ProjectSummary,
    isActive: Boolean,
    onSelect: () -> Unit,
    onRename: () -> Unit,
    onTransferLead: () -> Unit,
) {
    val lpColors = LocalLaunchPadColors.current

    MetallicCard(highlighted = isActive, contentPadding = PaddingValues(16.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.Top,
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(project.name, style = MaterialTheme.typography.titleLarge)
                if (project.description.isNotBlank()) {
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = project.description,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
            Row(verticalAlignment = Alignment.CenterVertically) {
                if (isActive) {
                    StatusPill("Active", MaterialTheme.colorScheme.primary)
                }
                IconButton(onClick = onRename) {
                    Icon(
                        imageVector = Icons.Rounded.Edit,
                        contentDescription = "Rename project",
                        tint = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
        }

        Spacer(Modifier.height(10.dp))

        Text(
            text = "Lead: ${project.lead?.name?.ifBlank { project.lead.email } ?: "Unassigned"} · ${project.memberCount} members",
            style = MaterialTheme.typography.labelMedium.copy(fontFeatureSettings = "tnum"),
            color = lpColors.goldHighlight,
        )

        Spacer(Modifier.height(12.dp))
        HorizontalDivider(color = lpColors.cardBorder)
        Spacer(Modifier.height(10.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Button(
                onClick = onSelect,
                enabled = !isActive,
                modifier = Modifier.weight(1f),
            ) {
                Text(if (isActive) "Selected" else "Switch to project")
            }
            OutlinedButton(onClick = onTransferLead) {
                Icon(Icons.Rounded.SwapHoriz, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(6.dp))
                Text("Transfer lead")
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun CreateProjectSheet(
    onDismiss: () -> Unit,
    onCreate: (name: String, description: String, leadEmail: String) -> Unit,
) {
    var name by remember { mutableStateOf("") }
    var description by remember { mutableStateOf("") }
    var leadEmail by remember { mutableStateOf("") }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 20.dp)
                .padding(bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text("Create project", style = MaterialTheme.typography.headlineSmall)
            OutlinedTextField(
                value = name,
                onValueChange = { name = it },
                label = { Text("Project name *") },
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
                value = leadEmail,
                onValueChange = { leadEmail = it },
                label = { Text("Initial project lead email *") },
                supportingText = { Text("Must match an existing active member account.") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            Button(
                onClick = { onCreate(name, description, leadEmail) },
                enabled = name.isNotBlank() && leadEmail.isNotBlank(),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
            ) {
                Text("Create project")
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun TransferLeadSheet(
    projectName: String,
    onDismiss: () -> Unit,
    onTransfer: (email: String) -> Unit,
) {
    var email by remember { mutableStateOf("") }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 20.dp)
                .padding(bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text("Transfer lead · $projectName", style = MaterialTheme.typography.headlineSmall)
            OutlinedTextField(
                value = email,
                onValueChange = { email = it },
                label = { Text("New project lead email *") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            Button(
                onClick = { onTransfer(email) },
                enabled = email.isNotBlank(),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
            ) {
                Text("Transfer project lead")
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun RenameProjectSheet(
    currentName: String,
    onDismiss: () -> Unit,
    onRename: (String) -> Unit,
) {
    var name by remember { mutableStateOf(currentName) }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .padding(horizontal = 20.dp)
                .padding(bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Text("Rename project", style = MaterialTheme.typography.headlineSmall)
            OutlinedTextField(
                value = name,
                onValueChange = { if (it.length <= 120) name = it },
                label = { Text("Project name *") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            Button(
                onClick = { onRename(name) },
                enabled = name.isNotBlank() && name.trim() != currentName.trim(),
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
            ) {
                Text("Save name")
            }
        }
    }
}
