package com.launchpad.app.ui

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.tween
import androidx.compose.animation.scaleIn
import androidx.compose.animation.scaleOut
import androidx.compose.animation.slideInHorizontally
import androidx.compose.animation.slideOutHorizontally
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ArrowBack
import androidx.compose.material.icons.automirrored.rounded.Assignment
import androidx.compose.material.icons.rounded.AdminPanelSettings
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.Campaign
import androidx.compose.material.icons.rounded.Check
import androidx.compose.material.icons.rounded.Dashboard
import androidx.compose.material.icons.rounded.FolderSpecial
import androidx.compose.material.icons.rounded.KeyboardArrowDown
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.WorkspacePremium
import androidx.compose.material3.Badge
import androidx.compose.material3.BadgedBox
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.NavigationBar
import androidx.compose.material3.NavigationBarItem
import androidx.compose.material3.NavigationRail
import androidx.compose.material3.NavigationRailItem
import androidx.compose.material3.Scaffold
import androidx.compose.material3.SnackbarHost
import androidx.compose.material3.SnackbarHostState
import androidx.compose.material3.Text
import androidx.compose.material3.TopAppBar
import androidx.compose.material3.TopAppBarDefaults
import androidx.compose.material3.windowsizeclass.WindowSizeClass
import androidx.compose.material3.windowsizeclass.WindowWidthSizeClass
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.navigation.NavGraph.Companion.findStartDestination
import androidx.navigation.compose.NavHost
import androidx.navigation.compose.composable
import androidx.navigation.compose.currentBackStackEntryAsState
import androidx.navigation.compose.rememberNavController
import com.launchpad.app.data.model.AppThemeMode
import com.launchpad.app.ui.components.LaunchPadBrandMark
import com.launchpad.app.ui.components.LoadingPillars
import com.launchpad.app.ui.screens.AdminRosterScreen
import com.launchpad.app.ui.screens.AuthScreen
import com.launchpad.app.ui.screens.CertificationsScreen
import com.launchpad.app.ui.screens.DashboardScreen
import com.launchpad.app.ui.screens.DpdpLegalSheet
import com.launchpad.app.ui.screens.DpdpLegalTab
import com.launchpad.app.ui.screens.HubScreen
import com.launchpad.app.ui.screens.PlanScreen
import com.launchpad.app.ui.screens.ProjectsScreen
import com.launchpad.app.ui.screens.SettingsSheet
import com.launchpad.app.ui.screens.TasksScreen
import com.launchpad.app.ui.state.LaunchPadUiState
import com.launchpad.app.ui.state.LaunchPadViewModel
import com.launchpad.app.ui.theme.LocalLaunchPadColors

private enum class TopLevelDestination(
    val route: String,
    val label: String,
    val icon: ImageVector,
) {
    HOME("home", "Home", Icons.Rounded.Dashboard),
    TASKS("tasks", "Tasks", Icons.AutoMirrored.Rounded.Assignment),
    PLAN("plan", "Plan", Icons.Rounded.CalendarMonth),
    HUB("hub", "Hub", Icons.Rounded.Campaign),
    CERTS("certs", "Certs", Icons.Rounded.WorkspacePremium),
}

private const val ROUTE_ROSTER = "roster"
private const val ROUTE_PROJECTS = "projects"

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun LaunchPadApp(
    viewModel: LaunchPadViewModel,
    uiState: LaunchPadUiState,
    windowSizeClass: WindowSizeClass,
) {
    val snackbarHostState = remember { SnackbarHostState() }
    var showSettingsSheet by remember { mutableStateOf(false) }
    var activeLegalTab by remember { mutableStateOf<DpdpLegalTab?>(null) }

    LaunchedEffect(uiState.snackbarMessage) {
        val message = uiState.snackbarMessage
        if (!message.isNullOrBlank()) {
            snackbarHostState.showSnackbar(message)
            viewModel.consumeSnackbar()
        }
    }

    if (!uiState.initialized) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .background(MaterialTheme.colorScheme.background),
            contentAlignment = Alignment.Center,
        ) {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(14.dp),
            ) {
                LaunchPadBrandMark(size = 56.dp)
                LoadingPillars(
                    pillarCount = 5,
                    pillarWidth = 4.5.dp,
                    pillarHeight = 32.dp,
                    spacing = 4.dp,
                )
            }
        }
        return
    }

    if (uiState.user == null) {
        Scaffold(
            snackbarHost = { SnackbarHost(snackbarHostState) },
            containerColor = MaterialTheme.colorScheme.background,
        ) { innerPadding ->
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding),
            ) {
                AuthScreen(
                    uiState = uiState,
                    onLogin = viewModel::login,
                    onRegister = viewModel::register,
                    onGoogleToken = viewModel::loginWithGoogleIdToken,
                    onAuthError = viewModel::reportAuthError,
                    onEnterDemo = { viewModel.enterDemoWorkspace(silent = false) },
                    onOpenSettings = { showSettingsSheet = true },
                    onOpenLegal = { tab -> activeLegalTab = tab },
                    onToggleTheme = {
                        val next = if (uiState.themeMode == AppThemeMode.LIGHT) AppThemeMode.DARK else AppThemeMode.LIGHT
                        viewModel.setThemeMode(next)
                    },
                )
            }
        }
    } else {
        val navController = rememberNavController()
        val backStackEntry by navController.currentBackStackEntryAsState()
        val currentRoute = backStackEntry?.destination?.route ?: TopLevelDestination.HOME.route
        val isSubScreen = currentRoute == ROUTE_ROSTER || currentRoute == ROUTE_PROJECTS
        val useNavRail = windowSizeClass.widthSizeClass != WindowWidthSizeClass.Compact
        var projectMenuExpanded by remember { mutableStateOf(false) }

        fun navigateTopLevel(route: String) {
            navController.navigate(route) {
                popUpTo(navController.graph.findStartDestination().id) {
                    saveState = true
                }
                launchSingleTop = true
                restoreState = true
            }
        }

        Scaffold(
            snackbarHost = { SnackbarHost(snackbarHostState) },
            containerColor = MaterialTheme.colorScheme.background,
            topBar = {
                TopAppBar(
                    colors = TopAppBarDefaults.topAppBarColors(
                        containerColor = MaterialTheme.colorScheme.surface,
                        titleContentColor = MaterialTheme.colorScheme.onSurface,
                    ),
                    navigationIcon = {
                        if (isSubScreen) {
                            IconButton(onClick = { navController.popBackStack() }) {
                                Icon(
                                    imageVector = Icons.AutoMirrored.Rounded.ArrowBack,
                                    contentDescription = "Back",
                                )
                            }
                        } else {
                            Box(modifier = Modifier.padding(start = 12.dp, end = 4.dp)) {
                                LaunchPadBrandMark(size = 30.dp)
                            }
                        }
                    },
                    title = {
                        if (isSubScreen) {
                            Text(
                                text = if (currentRoute == ROUTE_ROSTER) "Team Roster" else "Workspace Projects",
                                style = MaterialTheme.typography.titleLarge,
                                maxLines = 1,
                                overflow = TextOverflow.Ellipsis,
                            )
                        } else {
                            Box {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    modifier = Modifier
                                        .clickable(enabled = uiState.projects.size > 1) {
                                            projectMenuExpanded = true
                                        }
                                        .padding(vertical = 4.dp, horizontal = 4.dp),
                                ) {
                                    Column(modifier = Modifier.weight(1f, fill = false)) {
                                        Text(
                                            text = uiState.activeProject?.name ?: "LaunchPad",
                                            style = MaterialTheme.typography.titleMedium,
                                            maxLines = 1,
                                            overflow = TextOverflow.Ellipsis,
                                        )
                                        if (uiState.demoMode) {
                                            Text(
                                                text = "Demo workspace",
                                                style = MaterialTheme.typography.labelSmall,
                                                color = LocalLaunchPadColors.current.goldHighlight,
                                            )
                                        }
                                    }
                                    if (uiState.projects.size > 1) {
                                        Spacer(Modifier.width(2.dp))
                                        Icon(
                                            imageVector = Icons.Rounded.KeyboardArrowDown,
                                            contentDescription = "Switch project",
                                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                                            modifier = Modifier.size(18.dp),
                                        )
                                    }
                                }
                                DropdownMenu(
                                    expanded = projectMenuExpanded,
                                    onDismissRequest = { projectMenuExpanded = false },
                                ) {
                                    uiState.projects.forEach { project ->
                                        DropdownMenuItem(
                                            text = { Text(project.name) },
                                            trailingIcon = {
                                                if (project.id == uiState.activeProjectId) {
                                                    Icon(
                                                        Icons.Rounded.Check,
                                                        contentDescription = "Active",
                                                        tint = MaterialTheme.colorScheme.primary,
                                                    )
                                                }
                                            },
                                            onClick = {
                                                projectMenuExpanded = false
                                                viewModel.selectProject(project.id)
                                            },
                                        )
                                    }
                                }
                            }
                        }
                    },
                    actions = {
                        if (!isSubScreen && uiState.canManageProject) {
                            IconButton(onClick = { navController.navigate(ROUTE_ROSTER) }) {
                                Icon(
                                    imageVector = Icons.Rounded.AdminPanelSettings,
                                    contentDescription = "Manage team roster",
                                )
                            }
                        }
                        if (!isSubScreen && uiState.isWorkspaceOwner) {
                            IconButton(onClick = { navController.navigate(ROUTE_PROJECTS) }) {
                                Icon(
                                    imageVector = Icons.Rounded.FolderSpecial,
                                    contentDescription = "Manage projects",
                                )
                            }
                        }
                        IconButton(onClick = { showSettingsSheet = true }) {
                            Icon(
                                imageVector = Icons.Rounded.Settings,
                                contentDescription = "Settings",
                            )
                        }
                    },
                )
            },
            bottomBar = {
                if (!useNavRail && !isSubScreen) {
                    NavigationBar(
                        containerColor = MaterialTheme.colorScheme.surface,
                    ) {
                        TopLevelDestination.entries.forEach { dest ->
                            NavigationBarItem(
                                selected = currentRoute == dest.route,
                                onClick = { navigateTopLevel(dest.route) },
                                icon = {
                                    DestinationIcon(
                                        dest = dest,
                                        unreadCount = uiState.unreadNotificationsCount,
                                    )
                                },
                                label = { Text(dest.label, maxLines = 1) },
                            )
                        }
                    }
                }
            },
        ) { innerPadding ->
            Row(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(innerPadding),
            ) {
                if (useNavRail && !isSubScreen) {
                    NavigationRail(
                        containerColor = MaterialTheme.colorScheme.surface,
                        modifier = Modifier.fillMaxHeight(),
                    ) {
                        TopLevelDestination.entries.forEach { dest ->
                            NavigationRailItem(
                                selected = currentRoute == dest.route,
                                onClick = { navigateTopLevel(dest.route) },
                                icon = {
                                    DestinationIcon(
                                        dest = dest,
                                        unreadCount = uiState.unreadNotificationsCount,
                                    )
                                },
                                label = { Text(dest.label) },
                            )
                        }
                    }
                }

                NavHost(
                    navController = navController,
                    startDestination = TopLevelDestination.HOME.route,
                    modifier = Modifier.weight(1f),
                    enterTransition = {
                        slideInHorizontally(
                            animationSpec = tween(240, easing = FastOutSlowInEasing),
                            initialOffsetX = { fullWidth -> fullWidth / 5 },
                        ) + scaleIn(
                            animationSpec = tween(240, easing = FastOutSlowInEasing),
                            initialScale = 0.965f,
                        )
                    },
                    exitTransition = {
                        slideOutHorizontally(
                            animationSpec = tween(200, easing = FastOutSlowInEasing),
                            targetOffsetX = { fullWidth -> -fullWidth / 8 },
                        ) + scaleOut(
                            animationSpec = tween(200, easing = FastOutSlowInEasing),
                            targetScale = 0.975f,
                        )
                    },
                    popEnterTransition = {
                        slideInHorizontally(
                            animationSpec = tween(240, easing = FastOutSlowInEasing),
                            initialOffsetX = { fullWidth -> -fullWidth / 5 },
                        ) + scaleIn(
                            animationSpec = tween(240, easing = FastOutSlowInEasing),
                            initialScale = 0.965f,
                        )
                    },
                    popExitTransition = {
                        slideOutHorizontally(
                            animationSpec = tween(200, easing = FastOutSlowInEasing),
                            targetOffsetX = { fullWidth -> fullWidth / 8 },
                        ) + scaleOut(
                            animationSpec = tween(200, easing = FastOutSlowInEasing),
                            targetScale = 0.975f,
                        )
                    },
                ) {
                    composable(TopLevelDestination.HOME.route) {
                        DashboardScreen(
                            uiState = uiState,
                            onRefresh = viewModel::refreshWorkspace,
                            onUploadPhoto = viewModel::uploadProfilePhoto,
                            onOpenRoster = { navController.navigate(ROUTE_ROSTER) },
                            onOpenProjects = { navController.navigate(ROUTE_PROJECTS) },
                            onJumpToTasks = { navigateTopLevel(TopLevelDestination.TASKS.route) },
                            onJumpToPlan = { navigateTopLevel(TopLevelDestination.PLAN.route) },
                            onJumpToHub = { navigateTopLevel(TopLevelDestination.HUB.route) },
                        )
                    }

                    composable(TopLevelDestination.TASKS.route) {
                        TasksScreen(
                            uiState = uiState,
                            onRefresh = viewModel::refreshWorkspace,
                            onCreateTask = viewModel::createTask,
                            onUpdateTask = viewModel::updateTask,
                            onChangeStatus = viewModel::updateTaskStatus,
                            onDeleteTask = viewModel::deleteTask,
                        )
                    }

                    composable(TopLevelDestination.PLAN.route) {
                        PlanScreen(
                            uiState = uiState,
                            onRefresh = viewModel::refreshWorkspace,
                            onCreateMilestone = viewModel::createMilestone,
                            onUpdateMilestone = viewModel::updateMilestone,
                            onChangeMilestoneStatus = viewModel::updateMilestoneStatus,
                            onDeleteMilestone = viewModel::deleteMilestone,
                            onCreateEvent = viewModel::createEvent,
                            onUpdateEvent = viewModel::updateEvent,
                            onDeleteEvent = viewModel::deleteEvent,
                        )
                    }

                    composable(TopLevelDestination.HUB.route) {
                        HubScreen(
                            uiState = uiState,
                            onRefresh = viewModel::refreshWorkspace,
                            onCreateAnnouncement = viewModel::createAnnouncement,
                            onUpdateAnnouncement = viewModel::updateAnnouncement,
                            onDeleteAnnouncement = viewModel::deleteAnnouncement,
                            onMarkNotificationRead = viewModel::markNotificationRead,
                            onMarkAllNotificationsRead = viewModel::markAllNotificationsRead,
                            onSendTeamMessage = viewModel::sendTeamMessage,
                            onSendLeadMessage = viewModel::sendLeadMessage,
                            onNavigateFromNotification = { link ->
                                when {
                                    link.contains("task") -> navigateTopLevel(TopLevelDestination.TASKS.route)
                                    link.contains("milestone") || link.contains("calendar") ->
                                        navigateTopLevel(TopLevelDestination.PLAN.route)
                                    link.contains("cert") -> navigateTopLevel(TopLevelDestination.CERTS.route)
                                }
                            },
                        )
                    }

                    composable(TopLevelDestination.CERTS.route) {
                        CertificationsScreen(
                            uiState = uiState,
                            onRefresh = viewModel::refreshWorkspace,
                            onCreateCertification = viewModel::createCertification,
                            onUpdateCertification = viewModel::updateCertification,
                            onDeleteCertification = viewModel::deleteCertification,
                            onAddComment = viewModel::addCertificationComment,
                            onDeleteComment = viewModel::deleteCertificationComment,
                            onUpdateDefaultAccess = viewModel::updateCertificationDefaultAccess,
                            onUpdateMemberAccess = viewModel::updateCertificationMemberAccess,
                        )
                    }

                    composable(ROUTE_ROSTER) {
                        AdminRosterScreen(
                            uiState = uiState,
                            onRefresh = viewModel::refreshWorkspace,
                            onAssignPrimaryPost = viewModel::assignPrimaryPost,
                            onAssignAdditionalDesignations = viewModel::assignAdditionalDesignations,
                            onToggleActive = viewModel::toggleMemberActive,
                            onRemoveMember = viewModel::removeMemberFromProject,
                            onAddMemberByEmail = viewModel::addProjectMemberByEmail,
                        )
                    }

                    composable(ROUTE_PROJECTS) {
                        ProjectsScreen(
                            uiState = uiState,
                            onRefresh = { viewModel.refreshProjectsAndWorkspace() },
                            onSelectProject = { id ->
                                viewModel.selectProject(id)
                                navController.popBackStack()
                            },
                            onCreateProject = viewModel::createProject,
                            onRenameProject = viewModel::renameProject,
                            onTransferLead = viewModel::transferProjectLead,
                        )
                    }
                }
            }
        }
    }

    if (showSettingsSheet) {
        SettingsSheet(
            uiState = uiState,
            onDismiss = { showSettingsSheet = false },
            onSelectTheme = viewModel::setThemeMode,
            onSaveServerUrl = viewModel::updateServerUrl,
            onCheckHealth = viewModel::checkServerHealth,
            onOpenLegal = { tab -> activeLegalTab = tab },
            onLogout = { viewModel.logout() },
        )
    }

    if (activeLegalTab != null) {
        DpdpLegalSheet(
            initialTab = activeLegalTab!!,
            consentRecord = uiState.consentRecord,
            onDismiss = { activeLegalTab = null },
            onToggleAttribution = viewModel::setAttributionAllowed,
            onWithdrawConsent = viewModel::withdrawConsent,
        )
    }
}

@Composable
private fun DestinationIcon(
    dest: TopLevelDestination,
    unreadCount: Int,
) {
    if (dest == TopLevelDestination.HUB && unreadCount > 0) {
        BadgedBox(
            badge = {
                Badge {
                    Text(if (unreadCount > 9) "9+" else unreadCount.toString())
                }
            },
        ) {
            Icon(dest.icon, contentDescription = dest.label)
        }
    } else {
        Icon(dest.icon, contentDescription = dest.label)
    }
}
