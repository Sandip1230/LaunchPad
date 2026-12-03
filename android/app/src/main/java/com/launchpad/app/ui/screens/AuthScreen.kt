package com.launchpad.app.ui.screens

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
import androidx.compose.foundation.layout.imePadding
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.AdminPanelSettings
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.DarkMode
import androidx.compose.material.icons.rounded.Explore
import androidx.compose.material.icons.rounded.FamilyRestroom
import androidx.compose.material.icons.rounded.LightMode
import androidx.compose.material.icons.rounded.Policy
import androidx.compose.material.icons.rounded.Settings
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.VisibilityOff
import androidx.compose.material3.Button
import androidx.compose.material3.Checkbox
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.DatePicker
import androidx.compose.material3.DatePickerDialog
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.material3.rememberDatePickerState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.rememberCoroutineScope
import androidx.compose.runtime.saveable.rememberSaveable
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.unit.dp
import androidx.credentials.CredentialManager
import androidx.credentials.CustomCredential
import androidx.credentials.GetCredentialRequest
import androidx.credentials.exceptions.GetCredentialCancellationException
import com.google.android.libraries.identity.googleid.GetGoogleIdOption
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential
import com.launchpad.app.BuildConfig
import com.launchpad.app.domain.ConsentRecord
import com.launchpad.app.domain.DpdpCompliance
import com.launchpad.app.ui.components.InlineErrorBanner
import com.launchpad.app.ui.components.LaunchPadBrandMark
import com.launchpad.app.ui.components.MetallicCard
import com.launchpad.app.ui.components.StatusPill
import com.launchpad.app.ui.state.LaunchPadUiState
import com.launchpad.app.ui.theme.LocalLaunchPadColors
import kotlinx.coroutines.launch
import java.time.Instant
import java.time.ZoneOffset

private enum class AuthTab(val label: String) {
    SIGN_IN("Sign in"),
    REGISTER("Register"),
    ADMIN("Admin"),
}

@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun AuthScreen(
    uiState: LaunchPadUiState,
    onLogin: (email: String, password: String, asAdmin: Boolean) -> Unit,
    onRegister: (name: String, email: String, password: String, consentRecord: ConsentRecord) -> Unit,
    onGoogleToken: (idToken: String) -> Unit,
    onAuthError: (String) -> Unit,
    onEnterDemo: () -> Unit,
    onOpenSettings: () -> Unit,
    onOpenLegal: (DpdpLegalTab) -> Unit,
    onToggleTheme: () -> Unit,
) {
    val lpColors = LocalLaunchPadColors.current
    val context = LocalContext.current
    val scope = rememberCoroutineScope()

    var activeTab by rememberSaveable { mutableStateOf(AuthTab.SIGN_IN) }
    var name by rememberSaveable { mutableStateOf("") }
    var email by rememberSaveable { mutableStateOf("") }
    var password by rememberSaveable { mutableStateOf("") }
    var passwordVisible by rememberSaveable { mutableStateOf(false) }

    // DPDP Act Registration Compliance States
    var dobText by rememberSaveable { mutableStateOf("") }
    var showDobPicker by remember { mutableStateOf(false) }
    var noticeAcknowledged by rememberSaveable { mutableStateOf(false) }
    var showNoticeDialog by remember { mutableStateOf(false) }
    var consentChecked by rememberSaveable { mutableStateOf(false) }
    var attributionAllowed by rememberSaveable { mutableStateOf(false) }
    var parentalConsentVerified by rememberSaveable { mutableStateOf(false) }
    var guardianName by rememberSaveable { mutableStateOf("") }
    var guardianContactMasked by rememberSaveable { mutableStateOf("") }
    var parentalVerifiedAtIso by rememberSaveable { mutableStateOf("") }
    var showParentalGate by remember { mutableStateOf(false) }
    var localComplianceError by remember { mutableStateOf<String?>(null) }

    val parsedDob = remember(dobText) { DpdpCompliance.parseDateOfBirth(dobText) }
    val calculatedAge = remember(parsedDob) { parsedDob?.let { DpdpCompliance.calculateAge(it) } }
    val isMinor = remember(parsedDob) { parsedDob != null && DpdpCompliance.isMinor(parsedDob) }

    val backdrop = Brush.verticalGradient(
        colors = listOf(
            MaterialTheme.colorScheme.background,
            MaterialTheme.colorScheme.surface,
        )
    )

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(backdrop)
            .statusBarsPadding()
            .navigationBarsPadding()
            .imePadding(),
        contentAlignment = Alignment.TopCenter,
    ) {
        Column(
            modifier = Modifier
                .widthIn(max = 520.dp)
                .fillMaxSize()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp, vertical = 16.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            // Top bar controls (Brand + Theme + Server settings)
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    LaunchPadBrandMark(size = 36.dp)
                    Text(
                        text = "LaunchPad",
                        style = MaterialTheme.typography.titleLarge,
                        color = MaterialTheme.colorScheme.onBackground,
                    )
                }

                Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                    IconButton(onClick = onToggleTheme) {
                        Icon(
                            imageVector = if (lpColors.isDark) Icons.Rounded.LightMode else Icons.Rounded.DarkMode,
                            contentDescription = "Switch theme",
                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    IconButton(onClick = onOpenSettings) {
                        Icon(
                            imageVector = Icons.Rounded.Settings,
                            contentDescription = "Server settings",
                            tint = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }
            }

            // Headline & value proposition
            Column(verticalArrangement = Arrangement.spacedBy(6.dp)) {
                Text(
                    text = "Command your hackathon team.",
                    style = MaterialTheme.typography.headlineLarge,
                    color = MaterialTheme.colorScheme.onBackground,
                )
                Text(
                    text = "Role-scoped projects, tasks, milestones, shared calendar, team announcements, and course certificates in one metallic workspace.",
                    style = MaterialTheme.typography.bodyMedium,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }

            // Live API connectivity pill
            Surface(
                shape = RoundedCornerShape(12.dp),
                color = MaterialTheme.colorScheme.surfaceContainerHigh.copy(alpha = 0.7f),
                border = BorderStroke(1.dp, lpColors.cardBorder),
                onClick = onOpenSettings,
            ) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 14.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.weight(1f),
                    ) {
                        val dotColor = when (uiState.serverHealthOk) {
                            true -> lpColors.statusDone
                            false -> lpColors.statusError
                            null -> MaterialTheme.colorScheme.primary
                        }
                        Box(
                            modifier = Modifier
                                .size(8.dp)
                                .clip(CircleShape)
                                .background(dotColor),
                        )
                        Column {
                            Text(
                                text = uiState.serverHealthLabel ?: "Checking LaunchPad API…",
                                style = MaterialTheme.typography.labelMedium,
                                color = MaterialTheme.colorScheme.onSurface,
                            )
                            Text(
                                text = uiState.apiBaseUrl,
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                                maxLines = 1,
                            )
                        }
                    }
                    Text(
                        text = "Configure",
                        style = MaterialTheme.typography.labelMedium,
                        color = MaterialTheme.colorScheme.primary,
                    )
                }
            }

            // Auth Card
            MetallicCard(contentPadding = PaddingValues(18.dp)) {
                SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                    AuthTab.entries.forEachIndexed { index, tab ->
                        SegmentedButton(
                            selected = activeTab == tab,
                            onClick = {
                                activeTab = tab
                                localComplianceError = null
                            },
                            shape = SegmentedButtonDefaults.itemShape(index, AuthTab.entries.size),
                        ) {
                            Text(tab.label, maxLines = 1)
                        }
                    }
                }

                Spacer(Modifier.height(16.dp))

                val displayedError = localComplianceError ?: uiState.authError
                if (displayedError != null) {
                    InlineErrorBanner(message = displayedError)
                    Spacer(Modifier.height(12.dp))
                }

                if (activeTab == AuthTab.ADMIN) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                        modifier = Modifier.padding(bottom = 12.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.AdminPanelSettings,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(18.dp),
                        )
                        Text(
                            text = "Workspace owner credentials matching ADMIN_EMAIL.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                }

                if (activeTab == AuthTab.REGISTER) {
                    OutlinedTextField(
                        value = name,
                        onValueChange = {
                            name = it
                            localComplianceError = null
                        },
                        label = { Text("Full name") },
                        singleLine = true,
                        keyboardOptions = KeyboardOptions(imeAction = ImeAction.Next),
                        modifier = Modifier.fillMaxWidth(),
                    )
                    Spacer(Modifier.height(12.dp))
                }

                OutlinedTextField(
                    value = email,
                    onValueChange = {
                        email = it
                        localComplianceError = null
                    },
                    label = { Text("Email address") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(
                        keyboardType = KeyboardType.Email,
                        imeAction = ImeAction.Next,
                    ),
                    modifier = Modifier.fillMaxWidth(),
                )

                Spacer(Modifier.height(12.dp))

                OutlinedTextField(
                    value = password,
                    onValueChange = {
                        password = it
                        localComplianceError = null
                    },
                    label = { Text("Password") },
                    singleLine = true,
                    visualTransformation = if (passwordVisible) VisualTransformation.None else PasswordVisualTransformation(),
                    keyboardOptions = KeyboardOptions(
                        keyboardType = KeyboardType.Password,
                        imeAction = if (activeTab == AuthTab.REGISTER) ImeAction.Next else ImeAction.Done,
                    ),
                    trailingIcon = {
                        IconButton(onClick = { passwordVisible = !passwordVisible }) {
                            Icon(
                                imageVector = if (passwordVisible) Icons.Rounded.VisibilityOff else Icons.Rounded.Visibility,
                                contentDescription = if (passwordVisible) "Hide password" else "Show password",
                            )
                        }
                    },
                    modifier = Modifier.fillMaxWidth(),
                )

                // DPDP Act Registration Safeguards: Dynamic DOB Age Check + 2-Step Consent + Under-18 Parental Gate
                if (activeTab == AuthTab.REGISTER) {
                    Spacer(Modifier.height(14.dp))

                    OutlinedTextField(
                        value = dobText,
                        onValueChange = {
                            dobText = it
                            parentalConsentVerified = false
                            localComplianceError = null
                        },
                        label = { Text("Date of birth (YYYY-MM-DD)") },
                        placeholder = { Text("2001-05-12") },
                        singleLine = true,
                        trailingIcon = {
                            IconButton(onClick = { showDobPicker = true }) {
                                Icon(
                                    imageVector = Icons.Rounded.CalendarMonth,
                                    contentDescription = "Pick date of birth",
                                    tint = MaterialTheme.colorScheme.primary,
                                )
                            }
                        },
                        supportingText = {
                            Text("Used to verify age under India's DPDP Act instead of an unverified 18+ checkbox.")
                        },
                        modifier = Modifier.fillMaxWidth(),
                    )

                    if (calculatedAge != null) {
                        Spacer(Modifier.height(8.dp))
                        val ageColor = if (isMinor) lpColors.statusWarning else lpColors.statusDone
                        Surface(
                            shape = RoundedCornerShape(12.dp),
                            color = ageColor.copy(alpha = 0.11f),
                            border = BorderStroke(1.dp, ageColor.copy(alpha = 0.40f)),
                        ) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 12.dp, vertical = 10.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Column(modifier = Modifier.weight(1f)) {
                                    Text(
                                        text = "Calculated age: $calculatedAge",
                                        style = MaterialTheme.typography.titleSmall.copy(fontFeatureSettings = "tnum"),
                                        color = ageColor,
                                    )
                                    Text(
                                        text = if (isMinor) {
                                            if (parentalConsentVerified) {
                                                "Parental consent verified · $guardianName ($guardianContactMasked)"
                                            } else {
                                                "Under 18 · Verifiable parental consent required before storing data"
                                            }
                                        } else {
                                            "Adult account · Eligible for direct DPDP consent"
                                        },
                                        style = MaterialTheme.typography.bodySmall,
                                        color = MaterialTheme.colorScheme.onSurfaceVariant,
                                    )
                                }
                                if (isMinor && !parentalConsentVerified) {
                                    TextButton(onClick = { showParentalGate = true }) {
                                        Icon(
                                            Icons.Rounded.FamilyRestroom,
                                            contentDescription = null,
                                            modifier = Modifier.size(16.dp),
                                        )
                                        Spacer(Modifier.width(4.dp))
                                        Text("Verify parent")
                                    }
                                } else if (isMinor) {
                                    StatusPill("Verified", lpColors.statusDone)
                                }
                            }
                        }
                    }

                    Spacer(Modifier.height(14.dp))

                    // Two-step Consent Flow: Step 1 (Notice) -> Step 2 (Explicit Permission)
                    Surface(
                        shape = RoundedCornerShape(12.dp),
                        color = MaterialTheme.colorScheme.background.copy(alpha = 0.55f),
                        border = BorderStroke(
                            1.dp,
                            if (noticeAcknowledged && consentChecked) lpColors.statusDone.copy(alpha = 0.45f)
                            else lpColors.cardBorder,
                        ),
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
                                Text(
                                    text = "DPDP Consent (2 steps)",
                                    style = MaterialTheme.typography.titleSmall,
                                )
                                StatusPill(
                                    label = if (noticeAcknowledged && consentChecked && (!isMinor || parentalConsentVerified)) {
                                        "Consent ready"
                                    } else {
                                        "Stored on server: 0"
                                    },
                                    accentColor = if (noticeAcknowledged && consentChecked && (!isMinor || parentalConsentVerified)) {
                                        lpColors.statusDone
                                    } else {
                                        MaterialTheme.colorScheme.onSurfaceVariant
                                    },
                                )
                            }

                            // Step 1: Data Notice
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clip(RoundedCornerShape(8.dp))
                                    .clickable { showNoticeDialog = true }
                                    .padding(vertical = 6.dp, horizontal = 4.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.SpaceBetween,
                            ) {
                                Row(
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                                    modifier = Modifier.weight(1f),
                                ) {
                                    Icon(
                                        imageVector = if (noticeAcknowledged) Icons.Rounded.CheckCircle else Icons.Rounded.Policy,
                                        contentDescription = null,
                                        tint = if (noticeAcknowledged) lpColors.statusDone else MaterialTheme.colorScheme.primary,
                                        modifier = Modifier.size(18.dp),
                                    )
                                    Text(
                                        text = if (noticeAcknowledged) {
                                            "1. Data Notice reviewed"
                                        } else {
                                            "1. Review Data Processing Notice"
                                        },
                                        style = MaterialTheme.typography.bodySmall,
                                        fontWeight = FontWeight.Medium,
                                    )
                                }
                                Text(
                                    text = if (noticeAcknowledged) "Re-read" else "Open",
                                    style = MaterialTheme.typography.labelMedium,
                                    color = MaterialTheme.colorScheme.primary,
                                )
                            }

                            // Step 2: Explicit Permission (unchecked by default)
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable {
                                        if (!noticeAcknowledged) {
                                            showNoticeDialog = true
                                        } else {
                                            consentChecked = !consentChecked
                                            localComplianceError = null
                                        }
                                    },
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Checkbox(
                                    checked = consentChecked,
                                    onCheckedChange = { next ->
                                        if (!noticeAcknowledged && next) {
                                            showNoticeDialog = true
                                        } else {
                                            consentChecked = next
                                            localComplianceError = null
                                        }
                                    },
                                )
                                Text(
                                    text = "2. I consent to LaunchPad processing my account data as described in the Data Notice & Privacy Policy.",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurface,
                                )
                            }

                            // Optional separate attribution choice
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .clickable { attributionAllowed = !attributionAllowed },
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Checkbox(
                                    checked = attributionAllowed,
                                    onCheckedChange = { attributionAllowed = it },
                                )
                                Text(
                                    text = "Allow first-party invite attribution (optional)",
                                    style = MaterialTheme.typography.bodySmall,
                                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                                )
                            }
                        }
                    }
                }

                Spacer(Modifier.height(18.dp))

                Button(
                    onClick = {
                        when (activeTab) {
                            AuthTab.SIGN_IN -> onLogin(email, password, false)
                            AuthTab.ADMIN -> onLogin(email, password, true)
                            AuthTab.REGISTER -> {
                                val complianceErr = DpdpCompliance.validateRegistrationCompliance(
                                    dob = parsedDob,
                                    noticeAcknowledged = noticeAcknowledged,
                                    consentChecked = consentChecked,
                                    parentalConsentVerified = parentalConsentVerified,
                                )
                                if (complianceErr != null) {
                                    localComplianceError = complianceErr
                                    if (isMinor && !parentalConsentVerified && noticeAcknowledged && consentChecked) {
                                        showParentalGate = true
                                    }
                                } else {
                                    localComplianceError = null
                                    onRegister(
                                        name,
                                        email,
                                        password,
                                        ConsentRecord(
                                            noticeAcknowledged = true,
                                            consentGiven = true,
                                            consentTimestampIso = Instant.now().toString(),
                                            attributionAllowed = attributionAllowed,
                                            dateOfBirthIso = parsedDob.toString(),
                                            parentalConsentVerified = parentalConsentVerified,
                                            guardianName = guardianName,
                                            guardianContactMasked = guardianContactMasked,
                                            parentalVerifiedAtIso = parentalVerifiedAtIso,
                                        ),
                                    )
                                }
                            }
                        }
                    },
                    enabled = !uiState.authBusy,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp),
                ) {
                    if (uiState.authBusy) {
                        CircularProgressIndicator(
                            modifier = Modifier.size(20.dp),
                            strokeWidth = 2.dp,
                            color = MaterialTheme.colorScheme.onPrimary,
                        )
                        Spacer(Modifier.width(10.dp))
                        Text("Connecting…")
                    } else {
                        Text(
                            when (activeTab) {
                                AuthTab.SIGN_IN -> "Sign in to workspace"
                                AuthTab.REGISTER -> if (isMinor && !parentalConsentVerified) {
                                    "Verify parental consent to continue"
                                } else {
                                    "Create member account"
                                }
                                AuthTab.ADMIN -> "Sign in as workspace owner"
                            }
                        )
                    }
                }

                if (BuildConfig.GOOGLE_WEB_CLIENT_ID.isNotBlank() && activeTab != AuthTab.REGISTER) {
                    Spacer(Modifier.height(14.dp))
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        HorizontalDivider(modifier = Modifier.weight(1f), color = lpColors.cardBorder)
                        Text(
                            text = "or",
                            style = MaterialTheme.typography.labelSmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                        HorizontalDivider(modifier = Modifier.weight(1f), color = lpColors.cardBorder)
                    }
                    Spacer(Modifier.height(14.dp))

                    OutlinedButton(
                        onClick = {
                            scope.launch {
                                try {
                                    val credentialManager = CredentialManager.create(context)
                                    val googleOption = GetGoogleIdOption.Builder()
                                        .setFilterByAuthorizedAccounts(false)
                                        .setServerClientId(BuildConfig.GOOGLE_WEB_CLIENT_ID)
                                        .build()
                                    val request = GetCredentialRequest.Builder()
                                        .addCredentialOption(googleOption)
                                        .build()
                                    val result = credentialManager.getCredential(context, request)
                                    val cred = result.credential
                                    if (cred is CustomCredential &&
                                        cred.type == GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL
                                    ) {
                                        val token = GoogleIdTokenCredential.createFrom(cred.data).idToken
                                        onGoogleToken(token)
                                    } else {
                                        onAuthError("Google sign-in returned an unsupported credential.")
                                    }
                                } catch (_: GetCredentialCancellationException) {
                                    // User closed the picker
                                } catch (e: Exception) {
                                    onAuthError(
                                        e.localizedMessage
                                            ?: "Google sign-in requires Google Play Services and a signed-in Google account on this device."
                                    )
                                }
                            }
                        },
                        enabled = !uiState.authBusy,
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(48.dp),
                    ) {
                        Text("Continue with Google")
                    }
                }
            }

            // Interactive Demo Workspace preview
            MetallicCard(contentPadding = PaddingValues(16.dp)) {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.Explore,
                        contentDescription = null,
                        tint = MaterialTheme.colorScheme.primary,
                        modifier = Modifier.size(24.dp),
                    )
                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = "Explore Demo Workspace",
                            style = MaterialTheme.typography.titleSmall,
                            color = MaterialTheme.colorScheme.onSurface,
                        )
                        Text(
                            text = "Preview tasks, milestones, team hierarchy, LMS certificates, and admin roster offline.",
                            style = MaterialTheme.typography.bodySmall,
                            color = MaterialTheme.colorScheme.onSurfaceVariant,
                        )
                    }
                    TextButton(onClick = onEnterDemo) {
                        Text("Launch")
                    }
                }
            }

            // DPDP Legal & Compliance footer (Privacy Policy WHAT/WHY/HOW, Terms & Grievance Officer, DPDP Status)
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceEvenly,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                TextButton(onClick = { onOpenLegal(DpdpLegalTab.PRIVACY) }) {
                    Text("Privacy Policy", style = MaterialTheme.typography.labelMedium)
                }
                TextButton(onClick = { onOpenLegal(DpdpLegalTab.TERMS) }) {
                    Text("Terms & Grievance", style = MaterialTheme.typography.labelMedium)
                }
                TextButton(onClick = { onOpenLegal(DpdpLegalTab.DPDP) }) {
                    Text("DPDP Ready", style = MaterialTheme.typography.labelMedium)
                }
            }

            Spacer(Modifier.height(8.dp))
        }
    }

    if (showDobPicker) {
        val datePickerState = rememberDatePickerState(
            initialSelectedDateMillis = parsedDob?.atStartOfDay(ZoneOffset.UTC)?.toInstant()?.toEpochMilli()
        )
        DatePickerDialog(
            onDismissRequest = { showDobPicker = false },
            confirmButton = {
                TextButton(
                    onClick = {
                        datePickerState.selectedDateMillis?.let { millis ->
                            val picked = Instant.ofEpochMilli(millis).atZone(ZoneOffset.UTC).toLocalDate()
                            dobText = picked.toString()
                            parentalConsentVerified = false
                            localComplianceError = null
                        }
                        showDobPicker = false
                    },
                ) {
                    Text("Select")
                }
            },
            dismissButton = {
                TextButton(onClick = { showDobPicker = false }) {
                    Text("Cancel")
                }
            },
        ) {
            DatePicker(state = datePickerState)
        }
    }

    if (showNoticeDialog) {
        DataNoticeDialog(
            onAcknowledge = {
                noticeAcknowledged = true
                showNoticeDialog = false
                localComplianceError = null
            },
            onReadFullPolicy = {
                showNoticeDialog = false
                onOpenLegal(DpdpLegalTab.PRIVACY)
            },
            onDismiss = { showNoticeDialog = false },
        )
    }

    if (showParentalGate && calculatedAge != null) {
        ParentalConsentSheet(
            calculatedAge = calculatedAge,
            onDismiss = { showParentalGate = false },
            onVerified = { gName, masked ->
                guardianName = gName
                guardianContactMasked = masked
                parentalConsentVerified = true
                parentalVerifiedAtIso = Instant.now().toString()
                showParentalGate = false
                localComplianceError = null
            },
        )
    }
}
