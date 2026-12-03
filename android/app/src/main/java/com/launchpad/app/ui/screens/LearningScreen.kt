package com.launchpad.app.ui.screens

import android.content.Intent
import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.Add
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Close
import androidx.compose.material.icons.rounded.DeleteOutline
import androidx.compose.material.icons.rounded.ExpandLess
import androidx.compose.material.icons.rounded.ExpandMore
import androidx.compose.material.icons.rounded.RadioButtonUnchecked
import androidx.compose.material.icons.rounded.School
import androidx.compose.material.icons.rounded.Share
import androidx.compose.material.icons.rounded.WorkspacePremium
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.FloatingActionButton
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.pulltorefresh.PullToRefreshBox
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.window.Dialog
import com.launchpad.app.data.model.CourseCertificate
import com.launchpad.app.data.model.CourseDraft
import com.launchpad.app.data.model.LearningCourse
import com.launchpad.app.data.model.LessonDraft
import com.launchpad.app.domain.DateFormatter
import com.launchpad.app.ui.components.EmptyWorkspaceState
import com.launchpad.app.ui.components.LaunchPadBrandMark
import com.launchpad.app.ui.components.MetallicCard
import com.launchpad.app.ui.components.StatusPill
import com.launchpad.app.ui.state.LaunchPadUiState
import com.launchpad.app.ui.theme.LocalLaunchPadColors

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LearningScreen(
    uiState: LaunchPadUiState,
    onRefresh: () -> Unit,
    onCreateCourse: (CourseDraft) -> Unit,
    onCompleteLesson: (courseId: String, lessonId: String) -> Unit,
    onOpenCertificate: (courseId: String) -> Unit,
    onDismissCertificate: () -> Unit,
) {
    var expandedCourseId by remember { mutableStateOf<String?>(null) }
    var showCreateCourse by remember { mutableStateOf(false) }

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
                    Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                        Text(
                            text = "Learning center",
                            style = MaterialTheme.typography.headlineMedium,
                            color = MaterialTheme.colorScheme.onBackground,
                        )
                        Text(
                            text = "Complete project courses lesson by lesson and claim your verified completion certificate.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }

                if (uiState.courses.isEmpty()) {
                    item {
                        EmptyWorkspaceState(
                            icon = Icons.Rounded.School,
                            title = "No courses published yet",
                            subtitle = if (uiState.canManageProject) {
                                "Publish onboarding guides, architecture briefs, or demo checklists for your project team."
                            } else {
                                "Courses published by your project lead will appear here."
                            },
                            actionLabel = if (uiState.canManageProject) "Create course" else null,
                            onAction = if (uiState.canManageProject) ({ showCreateCourse = true }) else null,
                        )
                    }
                } else {
                    items(uiState.courses, key = { it.id }) { course ->
                        val expanded = expandedCourseId == course.id
                        CourseCard(
                            course = course,
                            expanded = expanded,
                            busy = uiState.actionBusy,
                            onToggleExpand = {
                                expandedCourseId = if (expanded) null else course.id
                            },
                            onCompleteLesson = { lessonId -> onCompleteLesson(course.id, lessonId) },
                            onViewCertificate = { onOpenCertificate(course.id) },
                        )
                    }
                }
            }
        }

        if (uiState.canManageProject) {
            FloatingActionButton(
                onClick = { showCreateCourse = true },
                containerColor = MaterialTheme.colorScheme.primary,
                contentColor = MaterialTheme.colorScheme.onPrimary,
                modifier = Modifier
                    .align(Alignment.BottomEnd)
                    .padding(16.dp),
            ) {
                Icon(Icons.Rounded.Add, contentDescription = "Publish course")
            }
        }
    }

    if (showCreateCourse) {
        CourseCreatorSheet(
            onDismiss = { showCreateCourse = false },
            onSave = { draft ->
                onCreateCourse(draft)
                showCreateCourse = false
            },
        )
    }

    if (uiState.activeCertificate != null) {
        CertificateDialog(
            certificate = uiState.activeCertificate,
            onDismiss = onDismissCertificate,
        )
    }
}

@Composable
private fun CourseCard(
    course: LearningCourse,
    expanded: Boolean,
    busy: Boolean,
    onToggleExpand: () -> Unit,
    onCompleteLesson: (String) -> Unit,
    onViewCertificate: () -> Unit,
) {
    val lpColors = LocalLaunchPadColors.current
    val total = course.progress.lessonCount.coerceAtLeast(course.lessons.size)
    val done = course.progress.completedCount
    val ratio = if (total == 0) 0f else (done.toFloat() / total.toFloat()).coerceIn(0f, 1f)

    MetallicCard(highlighted = course.isCompleted, contentPadding = PaddingValues(16.dp)) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .clickable(onClick = onToggleExpand),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.Top,
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(course.title, style = MaterialTheme.typography.titleMedium)
                if (course.description.isNotBlank()) {
                    Spacer(Modifier.height(4.dp))
                    Text(
                        text = course.description,
                        style = MaterialTheme.typography.bodySmall,
                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                    )
                }
            }
            Spacer(Modifier.width(8.dp))
            Icon(
                imageVector = if (expanded) Icons.Rounded.ExpandLess else Icons.Rounded.ExpandMore,
                contentDescription = if (expanded) "Collapse lessons" else "Expand lessons",
                tint = MaterialTheme.colorScheme.onSurfaceVariant,
            )
        }

        Spacer(Modifier.height(12.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text(
                text = "$done / $total lessons completed",
                style = MaterialTheme.typography.labelMedium.copy(fontFeatureSettings = "tnum"),
                color = if (course.isCompleted) lpColors.statusDone else lpColors.goldHighlight,
            )
            if (course.isCompleted) {
                StatusPill("Completed", lpColors.statusDone)
            }
        }

        Spacer(Modifier.height(8.dp))

        LinearProgressIndicator(
            progress = { ratio },
            modifier = Modifier
                .fillMaxWidth()
                .height(7.dp)
                .clip(RoundedCornerShape(999.dp)),
            color = if (course.isCompleted) lpColors.statusDone else MaterialTheme.colorScheme.primary,
            trackColor = MaterialTheme.colorScheme.surfaceVariant,
        )

        if (course.isCompleted) {
            Spacer(Modifier.height(12.dp))
            Button(
                onClick = onViewCertificate,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Icon(Icons.Rounded.WorkspacePremium, contentDescription = null, modifier = Modifier.size(18.dp))
                Spacer(Modifier.width(8.dp))
                Text("View completion certificate")
            }
        }

        AnimatedVisibility(visible = expanded) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 14.dp),
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                HorizontalDivider(color = lpColors.cardBorder)
                course.lessons.sortedBy { it.order }.forEach { lesson ->
                    val lessonDone = course.progress.completedLessonIds.contains(lesson.id)
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = MaterialTheme.colorScheme.background.copy(alpha = 0.55f),
                        border = BorderStroke(
                            1.dp,
                            if (lessonDone) lpColors.statusDone.copy(alpha = 0.35f) else lpColors.cardBorder,
                        ),
                    ) {
                        Column(
                            modifier = Modifier
                                .fillMaxWidth()
                                .padding(12.dp),
                            verticalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(8.dp),
                            ) {
                                Icon(
                                    imageVector = if (lessonDone) Icons.Rounded.CheckCircle else Icons.Rounded.RadioButtonUnchecked,
                                    contentDescription = null,
                                    tint = if (lessonDone) lpColors.statusDone else MaterialTheme.colorScheme.onSurfaceVariant,
                                    modifier = Modifier.size(18.dp),
                                )
                                Text(
                                    text = lesson.title,
                                    style = MaterialTheme.typography.titleSmall,
                                    modifier = Modifier.weight(1f),
                                )
                            }
                            Text(
                                text = lesson.content,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                            if (!lessonDone) {
                                OutlinedButton(
                                    onClick = { onCompleteLesson(lesson.id) },
                                    enabled = !busy,
                                ) {
                                    Text("Mark lesson complete")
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
private fun CertificateDialog(
    certificate: CourseCertificate,
    onDismiss: () -> Unit,
) {
    val context = LocalContext.current
    val lpColors = LocalLaunchPadColors.current
    val completedDate = DateFormatter.formatShortDate(certificate.completedAt)

    Dialog(onDismissRequest = onDismiss) {
        Surface(
            shape = RoundedCornerShape(20.dp),
            color = MaterialTheme.colorScheme.surface,
            border = BorderStroke(1.5.dp, MaterialTheme.colorScheme.primary),
        ) {
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(22.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    LaunchPadBrandMark(size = 32.dp)
                    IconButton(onClick = onDismiss) {
                        Icon(Icons.Rounded.Close, contentDescription = "Close certificate")
                    }
                }

                Icon(
                    imageVector = Icons.Rounded.WorkspacePremium,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.size(44.dp),
                )

                Text(
                    text = "Certificate of Completion",
                    style = MaterialTheme.typography.headlineSmall,
                    color = MaterialTheme.colorScheme.primary,
                    textAlign = TextAlign.Center,
                )

                Text(
                    text = "Presented to",
                    style = MaterialTheme.typography.labelMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )

                Text(
                    text = certificate.learner,
                    style = MaterialTheme.typography.headlineMedium,
                    color = MaterialTheme.colorScheme.onSurface,
                    textAlign = TextAlign.Center,
                )

                Text(
                    text = "for completing “${certificate.course}” in ${certificate.project}",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                    textAlign = TextAlign.Center,
                )

                HorizontalDivider(
                    modifier = Modifier.padding(vertical = 4.dp),
                    color = lpColors.cardBorderAccent,
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Column {
                        Text(
                            text = "Completed",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        Text(
                            text = completedDate,
                            style = MaterialTheme.typography.labelMedium.copy(fontFeatureSettings = "tnum"),
                        )
                    }
                    Column(horizontalAlignment = Alignment.End) {
                        Text(
                            text = "Certificate ID",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        Text(
                            text = certificate.id,
                            style = MaterialTheme.typography.labelMedium,
                            maxLines = 1,
                        )
                    }
                }

                Spacer(Modifier.height(6.dp))

                Button(
                    onClick = {
                        val shareText = buildString {
                            append("LaunchPad Certificate of Completion\n")
                            append("Learner: ${certificate.learner}\n")
                            append("Course: ${certificate.course}\n")
                            append("Project: ${certificate.project}\n")
                            append("Completed: $completedDate\n")
                            append("Certificate ID: ${certificate.id}")
                        }
                        val intent = Intent(Intent.ACTION_SEND).apply {
                            type = "text/plain"
                            putExtra(Intent.EXTRA_SUBJECT, "LaunchPad Certificate — ${certificate.course}")
                            putExtra(Intent.EXTRA_TEXT, shareText)
                        }
                        context.startActivity(Intent.createChooser(intent, "Share certificate"))
                    },
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Icon(Icons.Rounded.Share, contentDescription = null, modifier = Modifier.size(18.dp))
                    Spacer(Modifier.width(8.dp))
                    Text("Share certificate")
                }
            }
        }
    }
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
private fun CourseCreatorSheet(
    onDismiss: () -> Unit,
    onSave: (CourseDraft) -> Unit,
) {
    var title by remember { mutableStateOf("") }
    var description by remember { mutableStateOf("") }
    val lessonTitles = remember { mutableStateListOf("") }
    val lessonBodies = remember { mutableStateListOf("") }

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
            Text(text = "Publish new course", style = MaterialTheme.typography.headlineSmall)

            OutlinedTextField(
                value = title,
                onValueChange = { title = it },
                label = { Text("Course title *") },
                singleLine = true,
                modifier = Modifier.fillMaxWidth(),
            )

            OutlinedTextField(
                value = description,
                onValueChange = { description = it },
                label = { Text("Summary") },
                minLines = 2,
                modifier = Modifier.fillMaxWidth(),
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text("Lessons (${lessonTitles.size})", style = MaterialTheme.typography.titleSmall)
                TextButton(
                    onClick = {
                        lessonTitles.add("")
                        lessonBodies.add("")
                    },
                ) {
                    Icon(Icons.Rounded.Add, contentDescription = null, modifier = Modifier.size(16.dp))
                    Spacer(Modifier.width(4.dp))
                    Text("Add lesson")
                }
            }

            for (i in lessonTitles.indices) {
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = MaterialTheme.colorScheme.surfaceVariant.copy(alpha = 0.4f),
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(12.dp),
                        verticalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically,
                        ) {
                            Text("Lesson ${i + 1}", style = MaterialTheme.typography.labelMedium)
                            if (lessonTitles.size > 1) {
                                IconButton(
                                    onClick = {
                                        lessonTitles.removeAt(i)
                                        lessonBodies.removeAt(i)
                                    },
                                ) {
                                    Icon(
                                        Icons.Rounded.DeleteOutline,
                                        contentDescription = "Remove lesson",
                                        tint = MaterialTheme.colorScheme.error,
                                    )
                                }
                            }
                        }
                        OutlinedTextField(
                            value = lessonTitles[i],
                            onValueChange = { lessonTitles[i] = it },
                            label = { Text("Lesson title *") },
                            singleLine = true,
                            modifier = Modifier.fillMaxWidth(),
                        )
                        OutlinedTextField(
                            value = lessonBodies[i],
                            onValueChange = { lessonBodies[i] = it },
                            label = { Text("Lesson content *") },
                            minLines = 2,
                            modifier = Modifier.fillMaxWidth(),
                        )
                    }
                }
            }

            val validLessons = lessonTitles.indices
                .map { LessonDraft(lessonTitles[it], lessonBodies[it]) }
                .filter { it.title.isNotBlank() && it.content.isNotBlank() }

            Button(
                onClick = {
                    if (title.isNotBlank() && validLessons.isNotEmpty()) {
                        onSave(CourseDraft(title, description, validLessons))
                    }
                },
                enabled = title.isNotBlank() && validLessons.size == lessonTitles.size,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp),
            ) {
                Text("Publish course")
            }
        }
    }
}
