package com.launchpad.app.ui.screens

import android.content.ClipData
import android.content.ClipboardManager
import android.content.Context
import android.content.Intent
import android.net.Uri
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.expandVertically
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.OpenInNew
import androidx.compose.material.icons.automirrored.rounded.Send
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.AdminPanelSettings
import androidx.compose.material.icons.rounded.ChatBubbleOutline
import androidx.compose.material.icons.rounded.ContentCopy
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.Edit
import androidx.compose.material.icons.rounded.Link
import androidx.compose.material.icons.rounded.Search
import androidx.compose.material.icons.rounded.WorkspacePremium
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
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import com.launchpad.app.data.model.CertificationAccessInfo
import com.launchpad.app.data.model.CertificationDraft
import com.launchpad.app.data.model.CertificationMemberPermission
import com.launchpad.app.data.model.ProjectCertification
import com.launchpad.app.domain.DateFormatter
import com.launchpad.app.ui.components.ConfirmDestructiveDialog
import com.launchpad.app.ui.components.EmptyWorkspaceState
import com.launchpad.app.ui.components.MetallicCard
import com.launchpad.app.ui.components.StatusPill
import com.launchpad.app.ui.state.LaunchPadUiState
import com.launchpad.app.ui.theme.LocalLaunchPadColors

private val accessLevels = listOf("view", "comment", "edit")

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun CertificationsScreen(
    uiState: LaunchPadUiState,
    onRefresh: () -> Unit,
    onCreateCertification: (CertificationDraft) -> Unit,
    onUpdateCertification: (String, CertificationDraft) -> Unit,
    onDeleteCertification: (String) -> Unit,
    onAddComment: (certId: String, text: String) -> Unit,
    onDeleteComment: (certId: String, commentId: String) -> Unit,
    onUpdateDefaultAccess: (String) -> Unit,
    onUpdateMemberAccess: (userId: String, access: String) -> Unit,
) {
    var searchQuery by remember { mutableStateOf("") }
    var showCreateSheet by remember { mutableStateOf(false) }
    var editingCert by remember { mutableStateOf<ProjectCertification?>(null) }
    var deleteCandidate by remember { mutableStateOf<ProjectCertification?>(null) }
    var showAccessSheet by remember { mutableStateOf(false) }

    val access = uiState.certificationAccess
    val filtered = remember(uiState.certifications, searchQuery) {
        val term = searchQuery.trim().lowercase()
        if (term.isEmpty()) uiState.certifications
        else uiState.certifications.filter { cert ->
            listOf(cert.title, cert.eventName, cert.notes, cert.uploadedBy?.name.orEmpty(), cert.driveUrl)
                .any { it.lowercase().contains(term) }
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
                    Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text(
                                text = "Certifications",
                                style = MaterialTheme.typography.headlineMedium,
                                color = MaterialTheme.colorScheme.onBackground,
                            )
                            if (access.canManageAccess) {
                                TextButton(onClick = { showAccessSheet = true }) {
                                    Icon(
                                        Icons.Rounded.AdminPanelSettings,
                                        contentDescription = null,
                                        modifier = Modifier.size(16.dp),
                                    )
                                    Spacer(Modifier.width(4.dp))
                                    Text("Access")
                                }
                            }
                        }

                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            StatusPill(
                                label = if (access.isLead) "Lead · Full control" else "Access: ${access.level.replaceFirstChar { it.uppercase() }}",
                                accentColor = MaterialTheme.colorScheme.primary,
                            )
                        }

                        Text(
                            text = "Paste Google Drive links for hackathon & event certificates so anyone’s certificate can be fetched anytime.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )

                        OutlinedTextField(
                            value = searchQuery,
                            onValueChange = { searchQuery = it },
                            placeholder = { Text("Search by title, event, or teammate…") },
                            leadingIcon = { Icon(Icons.Rounded.Search, contentDescription = null) },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth(),
                        )
                    }
                }

                if (filtered.isEmpty()) {
                    item {
                        EmptyWorkspaceState(
                            icon = Icons.Rounded.WorkspacePremium,
                            title = if (uiState.certifications.isEmpty()) "No certificates uploaded yet" else "No matching certificates",
                            subtitle = if (uiState.certifications.isEmpty()) {
                                "Upload your certificate to Google Drive and paste the link here for your team."
                            } else {
                                "Try another search query."
                            },
                            actionLabel = if (uiState.certifications.isEmpty()) "Upload certificate" else null,
                            onAction = if (uiState.certifications.isEmpty()) ({ showCreateSheet = true }) else null,
                        )
                    }
                } else {
                    items(filtered, key = { it.id }) { cert ->
                        val isOwner = cert.uploadedBy?.id == uiState.user?.id
                        CertificationCard(
                            cert = cert,
                            access = access,
                            currentUserId = uiState.user?.id.orEmpty(),
                            canDelete = access.canRemoveAny || (access.canEdit && isOwner),
                            busy = uiState.actionBusy,
                            onEdit = { editingCert = cert },
                            onDelete = { deleteCandidate = cert },
                            onAddComment = { text -> onAddComment(cert.id, text) },
                            onDeleteComment = { commentId -> onDeleteComment(cert.id, commentId) },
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
            Icon(Icons.Rounded.Add, contentDescription = "Upload certificate")
        }
    }

    if (showCreateSheet || editingCert != null) {
        val target = editingCert
        CertificationEditorSheet(
            existing = target,
            onDismiss = {
                showCreateSheet = false
                editingCert = null
            },
            onSave = { draft ->
                if (target != null) onUpdateCertification(target.id, draft)
                else onCreateCertification(draft)
                showCreateSheet = false
                editingCert = null
            },
        )
    }

    if (showAccessSheet && access.canManageAccess) {
        CertificationAccessSheet(
            access = access,
            members = uiState.certificationMemberPermissions,
            onDismiss = { showAccessSheet = false },
            onUpdateDefaultAccess = onUpdateDefaultAccess,
            onUpdateMemberAccess = onUpdateMemberAccess,
        )
    }

    if (deleteCandidate != null) {
        val target = deleteCandidate!!
        ConfirmDestructiveDialog(
            title = "Remove certificate?",
            body = "Remove “${target.title}” from this project’s certifications vault?",
            confirmLabel = "Remove",
            onConfirm = {
                onDeleteCertification(target.id)
                deleteCandidate = null
            },
            onDismiss = { deleteCandidate = null },
        )
    }
}

@Composable
private fun CertificationCard(
    cert: ProjectCertification,
    access: CertificationAccessInfo,
    currentUserId: String,
    canDelete: Boolean,
    busy: Boolean,
    onEdit: () -> Unit,
    onDelete: () -> Unit,
    onAddComment: (String) -> Unit,
    onDeleteComment: (String) -> Unit,
) {
    val context = LocalContext.current
    val lpColors = LocalLaunchPadColors.current
    var showComments by remember { mutableStateOf(false) }
    var commentDraft by remember { mutableStateOf("") }

    MetallicCard(contentPadding = PaddingValues(16.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.Top,
        ) {
            Column(modifier = Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text(cert.title, style = MaterialTheme.typography.titleMedium)
                if (cert.eventName.isNotBlank()) {
                    StatusPill(cert.eventName, MaterialTheme.colorScheme.primary)
                }
                val uploaderLine = buildList {
                    cert.uploadedBy?.name?.takeIf { it.isNotBlank() }?.let { add("By $it") }
                    val rel = DateFormatter.formatRelativeTime(cert.createdAt)
                    if (rel.isNotBlank()) add(rel)
                }.joinToString(" · ")
                if (uploaderLine.isNotBlank()) {
                    Text(
                        text = uploaderLine,
                        style = MaterialTheme.typography.labelSmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
            if (access.canEdit || canDelete) {
                Row {
                    if (access.canEdit) {
                        IconButton(onClick = onEdit) {
                            Icon(Icons.Rounded.Edit, contentDescription = "Edit certificate")
                        }
                    }
                    if (canDelete) {
                        IconButton(onClick = onDelete) {
                            Icon(
                                Icons.Rounded.DeleteOutline,
                                contentDescription = "Remove certificate",
                                tint = MaterialTheme.colorScheme.error,
                            )
                        }
                    }
                }
            }
        }

        if (cert.notes.isNotBlank()) {
            Spacer(Modifier.height(8.dp))
            Text(
                text = cert.notes,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }

        Spacer(Modifier.height(10.dp))
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(6.dp),
        ) {
            Icon(
                Icons.Rounded.Link,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary,
                modifier = Modifier.size(16.dp),
            )
            Text(
                text = cert.driveUrl,
                style = MaterialTheme.typography.labelSmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis,
            )
        }

        Spacer(Modifier.height(12.dp))
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Button(
                onClick = {
                    val uri = Uri.parse(cert.driveUrl)
                    if (uri.scheme == "http" || uri.scheme == "https") {
                        context.startActivity(Intent(Intent.ACTION_VIEW, uri))
                    }
                },
                modifier = Modifier.weight(1f),
            ) {
                Icon(Icons.AutoMirrored.Rounded.OpenInNew, contentDescription = null, modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(6.dp))
                Text("Open link")
            }
            OutlinedButton(
                onClick = {
                    val cm = context.getSystemService(Context.CLIPBOARD_SERVICE) as? ClipboardManager
                    cm?.setPrimaryClip(ClipData.newPlainText("Certificate link", cert.driveUrl))
                },
            ) {
                Icon(Icons.Rounded.ContentCopy, contentDescription = "Copy link", modifier = Modifier.size(16.dp))
            }
            OutlinedButton(onClick = { showComments = !showComments }) {
                Icon(Icons.Rounded.ChatBubbleOutline, contentDescription = "Comments", modifier = Modifier.size(16.dp))
                Spacer(Modifier.width(4.dp))
                Text("${cert.comments.size}")
            }
        }

        AnimatedVisibility(
            visible = showComments,
            enter = expandVertically(),
            exit = shrinkVertically(),
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 12.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                HorizontalDivider(color = lpColors.cardBorder)
                if (cert.comments.isEmpty()) {
                    Text(
                        text = "No comments yet.",
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                } else {
                    cert.comments.forEach { comment ->
                        val canDeleteComment = access.isLead || comment.author?.id == currentUserId
                        Surface(
                            shape = RoundedCornerShape(10.dp),
                            color = MaterialTheme.colorScheme.background.copy(alpha = 0.55f),
                            border = BorderStroke(1.dp, lpColors.cardBorder),
                        ) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(10.dp),
                                verticalAlignment = Alignment.Top,
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = comment.authorName,
                                        style = MaterialTheme.typography.labelMedium,
                                    )
                                    Text(
                                        text = comment.text,
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    )
                                }
                                if (canDeleteComment) {
                                    IconButton(
                                        onClick = { onDeleteComment(comment.id) },
                                        enabled = !busy,
                                    ) {
                                        Icon(
                                            Icons.Rounded.DeleteOutline,
                                            contentDescription = "Delete comment",
                                            tint = MaterialTheme.colorScheme.error,
                                            modifier = Modifier.size(16.dp),
                                        )
                                    }
                                }
                            }
                        }
                    }
                }

                if (access.canComment) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        OutlinedTextField(
                            value = commentDraft,
                            onValueChange = { if (it.length <= 1000) commentDraft = it },
                            placeholder = { Text("Write a comment…") },
                            singleLine = true,
                            modifier = Modifier.weight(1f),
                        )
                        IconButton(
                            onClick = {
                                if (commentDraft.isNotBlank()) {
                                    onAddComment(commentDraft)
                                    commentDraft = ""
                                }
                            },
                            enabled = !busy && commentDraft.isNotBlank(),
                        ) {
                            Icon(Icons.AutoMirrored.Rounded.Send, contentDescription = "Post comment")
                        }
                    }
                } else {
                    Text(
                        text = "View-only access. Ask your project lead for Comment access to add notes.",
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
private fun CertificationEditorSheet(
    existing: ProjectCertification?,
    onDismiss: () -> Unit,
    onSave: (CertificationDraft) -> Unit,
) {
    var title by remember { mutableStateOf(existing?.title.orEmpty()) }
    var eventName by remember { mutableStateOf(existing?.eventName.orEmpty()) }
    var driveUrl by remember { mutableStateOf(existing?.driveUrl.orEmpty()) }
    var notes by remember { mutableStateOf(existing?.notes.orEmpty()) }

    val urlValid = driveUrl.trim().startsWith("https://") || driveUrl.trim().startsWith("http://")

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
                text = if (existing != null) "Edit certificate" else "Upload certificate link",
                style = MaterialTheme.typography.headlineSmall,
            )
            OutlinedTextField(
                value = title,
                onValueChange = { if (it.length <= 160) title = it },
                label = { Text("Certificate title *") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = eventName,
                onValueChange = { if (it.length <= 160) eventName = it },
                label = { Text("Hackathon / Event name") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = driveUrl,
                onValueChange = { if (it.length <= 1000) driveUrl = it },
                label = { Text("Google Drive / Certificate URL *") },
                placeholder = { Text("https://drive.google.com/file/d/...") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )
            OutlinedTextField(
                value = notes,
                onValueChange = { if (it.length <= 1000) notes = it },
                label = { Text("Notes (optional)") },
                minLines = 2,
                maxLines = 4,
                modifier = Modifier.fillMaxWidth(),
            )
            Button(
                onClick = {
                    onSave(
                        CertificationDraft(
                            title = title,
                            eventName = eventName,
                            driveUrl = driveUrl,
                            issuedAtIso = existing?.issuedAt,
                            notes = notes,
                        )
                    )
                },
                enabled = title.isNotBlank() && urlValid,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
            ) {
                Text(if (existing != null) "Save changes" else "Save certificate")
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun CertificationAccessSheet(
    access: CertificationAccessInfo,
    members: List<CertificationMemberPermission>,
    onDismiss: () -> Unit,
    onUpdateDefaultAccess: (String) -> Unit,
    onUpdateMemberAccess: (userId: String, access: String) -> Unit,
) {
    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp)
                .padding(bottom = 24.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Text(text = "Certificate access permissions", style = MaterialTheme.typography.headlineSmall)
            Text(
                text = "Set whether members can View, Comment, or Edit certificates. Leads always have full view, edit, and delete access.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )

            Text(text = "Default for all members", style = MaterialTheme.typography.titleSmall)
            SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                accessLevels.forEachIndexed { idx, level ->
                    SegmentedButton(
                        selected = access.defaultAccess == level,
                        onClick = { onUpdateDefaultAccess(level) },
                        shape = SegmentedButtonDefaults.itemShape(idx, accessLevels.size),
                    ) {
                        Text(level.replaceFirstChar { it.uppercase() })
                    }
                }
            }

            if (members.isNotEmpty()) {
                Text(text = "Individual member access", style = MaterialTheme.typography.titleSmall)
                members.forEach { member ->
                    MetallicCard(contentPadding = PaddingValues(12.dp)) {
                        Text(member.name, style = MaterialTheme.typography.titleSmall)
                        Text(
                            text = "${member.post} · Effective: ${member.effectiveAccess.replaceFirstChar { it.uppercase() }}",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        Spacer(Modifier.height(8.dp))
                        val choices = listOf("" to "Default", "view" to "View", "comment" to "Comment", "edit" to "Edit")
                        SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                            choices.forEachIndexed { idx, (value, label) ->
                                SegmentedButton(
                                    selected = member.access == value,
                                    onClick = { onUpdateMemberAccess(member.id, value) },
                                    shape = SegmentedButtonDefaults.itemShape(idx, choices.size),
                                ) {
                                    Text(label, maxLines = 1)
                                }
                            }
                        }
                    }
                }
            }
        }
    }
}
