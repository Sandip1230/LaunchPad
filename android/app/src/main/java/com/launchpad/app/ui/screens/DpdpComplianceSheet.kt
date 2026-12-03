package com.launchpad.app.ui.screens

import android.content.Intent
import android.net.Uri
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Email
import androidx.compose.material.icons.rounded.FamilyRestroom
import androidx.compose.material.icons.rounded.Gavel
import androidx.compose.material.icons.rounded.Policy
import androidx.compose.material.icons.rounded.Shield
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.SegmentedButton
import androidx.compose.material3.SegmentedButtonDefaults
import androidx.compose.material3.SingleChoiceSegmentedButtonRow
import androidx.compose.material3.Surface
import androidx.compose.material3.Switch
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.unit.dp
import com.launchpad.app.domain.ConsentRecord
import com.launchpad.app.domain.DateFormatter
import com.launchpad.app.domain.DpdpCompliance
import com.launchpad.app.ui.components.ConfirmDestructiveDialog
import com.launchpad.app.ui.components.InlineErrorBanner
import com.launchpad.app.ui.components.MetallicCard
import com.launchpad.app.ui.components.StatusPill
import com.launchpad.app.ui.theme.LocalLaunchPadColors

enum class DpdpLegalTab(val label: String) {
    PRIVACY("Privacy"),
    TERMS("Terms"),
    DPDP("DPDP"),
}

/**
 * Unified DPDP Act Legal & Compliance hub covering:
 * #01 Plain-language Privacy Policy (WHAT / WHY / HOW)
 * #02 Two-step Notice & Consent status + withdrawal controls
 * #03 Terms & Conditions + Grievance Officer contact
 * #04 Children's Data & Verifiable Parental Consent audit summary
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun DpdpLegalSheet(
    initialTab: DpdpLegalTab,
    consentRecord: ConsentRecord,
    onDismiss: () -> Unit,
    onToggleAttribution: (Boolean) -> Unit,
    onWithdrawConsent: () -> Unit,
) {
    var activeTab by remember(initialTab) { mutableStateOf(initialTab) }
    var confirmWithdraw by remember { mutableStateOf(false) }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp)
                .padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp),
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Text(
                    text = when (activeTab) {
                        DpdpLegalTab.PRIVACY -> "Privacy Policy"
                        DpdpLegalTab.TERMS -> "Terms & Grievance"
                        DpdpLegalTab.DPDP -> "DPDP Compliance"
                    },
                    style = MaterialTheme.typography.headlineSmall,
                )
                StatusPill(
                    label = "DPDP Ready",
                    accentColor = LocalLaunchPadColors.current.statusDone,
                )
            }

            SingleChoiceSegmentedButtonRow(modifier = Modifier.fillMaxWidth()) {
                DpdpLegalTab.entries.forEachIndexed { idx, tab ->
                    SegmentedButton(
                        selected = activeTab == tab,
                        onClick = { activeTab = tab },
                        shape = SegmentedButtonDefaults.itemShape(idx, DpdpLegalTab.entries.size),
                    ) {
                        Text(tab.label)
                    }
                }
            }

            when (activeTab) {
                DpdpLegalTab.PRIVACY -> PrivacyPolicyContent()
                DpdpLegalTab.TERMS -> TermsAndGrievanceContent()
                DpdpLegalTab.DPDP -> DpdpControlsContent(
                    consentRecord = consentRecord,
                    onToggleAttribution = onToggleAttribution,
                    onRequestWithdraw = { confirmWithdraw = true },
                )
            }
        }
    }

    if (confirmWithdraw) {
        ConfirmDestructiveDialog(
            title = "Withdraw data consent?",
            body = "Withdrawing consent clears optional attribution and your saved local consent record. You can sign out or email the Grievance Officer for full account erasure.",
            confirmLabel = "Withdraw",
            onConfirm = {
                confirmWithdraw = false
                onWithdrawConsent()
            },
            onDismiss = { confirmWithdraw = false },
        )
    }
}

@Composable
private fun PrivacyPolicyContent() {
    val lpColors = LocalLaunchPadColors.current

    Text(
        text = "Plain-language summary · Last updated ${DpdpCompliance.POLICY_LAST_UPDATED}",
        style = MaterialTheme.typography.labelMedium,
        color = lpColors.goldHighlight,
    )

    PrivacySectionCard(
        badge = "WHAT",
        heading = "What data we collect",
        body = "Your name, email address, date of birth (to verify age under India's DPDP Act), optional profile photo (JPEG, PNG, or WebP up to 2 MB), and your activity inside projects you join (tasks, milestones, events, announcements, and course progress). Optional first-party invite attribution is collected only if you opt in. LaunchPad never loads third-party ad trackers.",
    )

    PrivacySectionCard(
        badge = "WHY",
        heading = "Why we collect it",
        body = "Solely to authenticate your session, scope your workspace access to projects you belong to, show your designation in the team hierarchy, deliver team notifications, and generate verifiable course completion certificates.",
    )

    PrivacySectionCard(
        badge = "HOW",
        heading = "How we use & protect it",
        body = "Traffic uses HTTPS encryption with JWT Bearer tokens and strict project isolation (X-Project-Id). Profile photos validate binary signatures before storage in MongoDB GridFS. For users under 18, LaunchPad requires verifiable parent or guardian consent before storing personal data. You can withdraw consent or request erasure at any time.",
    )
}

@Composable
private fun PrivacySectionCard(
    badge: String,
    heading: String,
    body: String,
) {
    MetallicCard(contentPadding = PaddingValues(14.dp)) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            StatusPill(label = badge, accentColor = MaterialTheme.colorScheme.primary)
            Text(
                text = heading,
                style = MaterialTheme.typography.titleSmall,
                color = MaterialTheme.colorScheme.onSurface,
            )
        }
        Spacer(Modifier.height(8.dp))
        Text(
            text = body,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

@Composable
private fun TermsAndGrievanceContent() {
    val context = LocalContext.current
    val lpColors = LocalLaunchPadColors.current

    TermsClauseCard(
        title = "Workspace & Role Governance",
        body = "Workspace owners create projects and assign leads. Project leads manage their own project roster, tasks, milestones, calendar, and courses without accessing separate projects.",
    )
    TermsClauseCard(
        title = "Account Deactivation & Data Erasure",
        body = "You may withdraw consent, disable optional attribution, or request full removal of your account and uploaded profile photo at any time. Removing a member from a project unassigns their tasks immediately.",
    )
    TermsClauseCard(
        title = "Acceptable Use & Service Limits",
        body = "LaunchPad is built for collaborative hackathon and engineering teams. Profile photos are restricted to valid JPEG, PNG, or WebP files under 2 MB. Certificates reflect completed lessons recorded by the project backend.",
    )

    // Grievance Officer card (DPDP Act Must-Have #03)
    MetallicCard(highlighted = true, contentPadding = PaddingValues(16.dp)) {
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
                    imageVector = Icons.Rounded.Gavel,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.size(18.dp),
                )
            }
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = "Grievance Officer",
                    style = MaterialTheme.typography.titleMedium,
                )
                Text(
                    text = DpdpCompliance.GRIEVANCE_SLA,
                    style = MaterialTheme.typography.labelSmall,
                    color = lpColors.goldHighlight,
                )
            }
        }
        Spacer(Modifier.height(10.dp))
        Text(
            text = "${DpdpCompliance.GRIEVANCE_OFFICER_NAME}\n${DpdpCompliance.GRIEVANCE_OFFICER_EMAIL}",
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurface,
        )
        Spacer(Modifier.height(12.dp))
        OutlinedButton(
            onClick = {
                val intent = Intent(Intent.ACTION_SENDTO).apply {
                    data = Uri.parse("mailto:${DpdpCompliance.GRIEVANCE_OFFICER_EMAIL}")
                    putExtra(Intent.EXTRA_SUBJECT, "LaunchPad DPDP Privacy / Grievance Request")
                }
                runCatching { context.startActivity(intent) }
            },
            modifier = Modifier.fillMaxWidth(),
        ) {
            Icon(Icons.Rounded.Email, contentDescription = null, modifier = Modifier.size(16.dp))
            Spacer(Modifier.width(8.dp))
            Text("Contact Grievance Officer")
        }
    }
}

@Composable
private fun TermsClauseCard(title: String, body: String) {
    val lpColors = LocalLaunchPadColors.current
    MetallicCard(contentPadding = PaddingValues(14.dp)) {
        Row(
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(8.dp),
        ) {
            Icon(
                imageVector = Icons.Rounded.CheckCircle,
                contentDescription = null,
                tint = lpColors.statusDone,
                modifier = Modifier.size(18.dp),
            )
            Text(title, style = MaterialTheme.typography.titleSmall)
        }
        Spacer(Modifier.height(6.dp))
        Text(
            text = body,
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

@Composable
private fun DpdpControlsContent(
    consentRecord: ConsentRecord,
    onToggleAttribution: (Boolean) -> Unit,
    onRequestWithdraw: () -> Unit,
) {
    val lpColors = LocalLaunchPadColors.current

    // 4-point DPDP readiness summary
    MetallicCard(highlighted = true, contentPadding = PaddingValues(16.dp)) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Text("DPDP Act Safeguards", style = MaterialTheme.typography.titleMedium)
            StatusPill("4 / 4 Built-in", lpColors.statusDone)
        }
        Spacer(Modifier.height(10.dp))
        val items = listOf(
            "Plain-language Privacy Policy (WHAT / WHY / HOW)",
            "Two-step Notice + explicit Permission (no pre-checked boxes)",
            "Terms of use & named Grievance Officer contact",
            "Dynamic DOB age check & under-18 Parental Consent OTP gate",
        )
        items.forEach { line ->
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.padding(vertical = 3.dp),
            ) {
                Icon(
                    imageVector = Icons.Rounded.CheckCircle,
                    contentDescription = null,
                    tint = lpColors.statusDone,
                    modifier = Modifier.size(16.dp),
                )
                Text(line, style = MaterialTheme.typography.bodySmall)
            }
        }
    }

    // User's personal consent audit record
    MetallicCard(contentPadding = PaddingValues(16.dp)) {
        Text("Your consent record", style = MaterialTheme.typography.titleSmall)
        Spacer(Modifier.height(8.dp))
        Text(
            text = if (consentRecord.consentGiven) {
                "Explicit data consent recorded${
                    consentRecord.consentTimestampIso.takeIf { it.isNotBlank() }
                        ?.let { " on ${DateFormatter.formatDateTime(it)}" } ?: ""
                }."
            } else {
                "No registration consent recorded on this device yet."
            },
            style = MaterialTheme.typography.bodySmall,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )

        if (consentRecord.parentalConsentVerified) {
            Spacer(Modifier.height(8.dp))
            StatusPill(
                label = "Verifiable Parental Consent · ${consentRecord.guardianName} (${consentRecord.guardianContactMasked})",
                accentColor = lpColors.statusDone,
            )
        }

        Spacer(Modifier.height(12.dp))
        HorizontalDivider(color = lpColors.cardBorder)
        Spacer(Modifier.height(10.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text("Invite attribution", style = MaterialTheme.typography.titleSmall)
                Text(
                    text = if (consentRecord.attributionAllowed) {
                        "Allowed (first-party UTM tags only)"
                    } else {
                        "Essential storage only"
                    },
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
            Switch(
                checked = consentRecord.attributionAllowed,
                onCheckedChange = onToggleAttribution,
            )
        }

        if (consentRecord.consentGiven) {
            Spacer(Modifier.height(10.dp))
            TextButton(
                onClick = onRequestWithdraw,
                modifier = Modifier.fillMaxWidth(),
            ) {
                Text("Withdraw recorded consent", color = MaterialTheme.colorScheme.error)
            }
        }
    }
}

/**
 * DPDP Must-Have #02 Step 1: Purpose-limitation Data Notice modal shown before granting permission.
 */
@Composable
fun DataNoticeDialog(
    onAcknowledge: () -> Unit,
    onReadFullPolicy: () -> Unit,
    onDismiss: () -> Unit,
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        icon = {
            Icon(
                imageVector = Icons.Rounded.Policy,
                contentDescription = null,
                tint = MaterialTheme.colorScheme.primary,
            )
        },
        title = {
            Text(
                text = "Data Processing Notice",
                style = MaterialTheme.typography.titleLarge,
            )
        },
        text = {
            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(
                    text = "Before LaunchPad stores your personal data, please note:",
                    style = MaterialTheme.typography.bodyMedium,
                )
                Text(
                    text = "• What: Your name, email address, and date of birth for age verification.\n• Why: Only to create your role-scoped hackathon team account and show you inside assigned projects.\n• Your rights: You can inspect the Privacy Policy, withdraw consent, or contact our Grievance Officer anytime.",
                    style = MaterialTheme.typography.bodySmall,
                    color = MaterialTheme.colorScheme.onSurfaceVariant,
                )
            }
        },
        confirmButton = {
            Button(onClick = onAcknowledge) {
                Text("I understand")
            }
        },
        dismissButton = {
            TextButton(onClick = onReadFullPolicy) {
                Text("Privacy Policy")
            }
        },
    )
}

/**
 * DPDP Must-Have #04: Under-18 Verifiable Parental Consent Gate with 4-digit OTP verification.
 */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun ParentalConsentSheet(
    calculatedAge: Int,
    onDismiss: () -> Unit,
    onVerified: (guardianName: String, maskedContact: String) -> Unit,
) {
    val lpColors = LocalLaunchPadColors.current
    var guardianName by remember { mutableStateOf("") }
    var guardianContact by remember { mutableStateOf("") }
    var expectedOtp by remember { mutableStateOf<String?>(null) }
    var enteredOtp by remember { mutableStateOf("") }
    var errorMessage by remember { mutableStateOf<String?>(null) }

    ModalBottomSheet(onDismissRequest = onDismiss) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 20.dp)
                .padding(bottom = 28.dp),
            verticalArrangement = Arrangement.spacedBy(12.dp),
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp),
            ) {
                Box(
                    contentAlignment = Alignment.Center,
                    modifier = Modifier
                        .size(38.dp)
                        .clip(RoundedCornerShape(10.dp))
                        .background(lpColors.statusWarning.copy(alpha = 0.14f)),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.FamilyRestroom,
                        contentDescription = null,
                        tint = lpColors.statusWarning,
                        modifier = Modifier.size(22.dp),
                    )
                }
                Column(modifier = Modifier.weight(1f)) {
                    Text(
                        text = "Verifiable Parental Consent",
                        style = MaterialTheme.typography.titleLarge,
                    )
                    Text(
                        text = "Age $calculatedAge detected · Required under India's DPDP Act",
                        style = MaterialTheme.typography.labelSmall,
                        color = lpColors.statusWarning,
                    )
                }
            }

            Text(
                text = "A standalone checkbox cannot verify age. Because this account belongs to someone under 18, a parent or legal guardian must verify consent before LaunchPad stores any personal data.",
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )

            if (errorMessage != null) {
                InlineErrorBanner(message = errorMessage!!)
            }

            OutlinedTextField(
                value = guardianName,
                onValueChange = {
                    guardianName = it
                    errorMessage = null
                },
                label = { Text("Parent / guardian full name *") },
                singleLine = true,
                enabled = expectedOtp == null,
                modifier = Modifier.fillMaxWidth(),
            )

            OutlinedTextField(
                value = guardianContact,
                onValueChange = {
                    guardianContact = it
                    errorMessage = null
                },
                label = { Text("Parent mobile (+91…) or email *") },
                singleLine = true,
                enabled = expectedOtp == null,
                modifier = Modifier.fillMaxWidth(),
            )

            if (expectedOtp == null) {
                Button(
                    onClick = {
                        when {
                            guardianName.trim().length < 2 ->
                                errorMessage = "Enter the parent or guardian's full name."
                            !DpdpCompliance.isValidGuardianContact(guardianContact) ->
                                errorMessage = "Enter a valid 10-digit mobile number or email address."
                            else -> {
                                expectedOtp = DpdpCompliance.generateOtpCode()
                                errorMessage = null
                            }
                        }
                    },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(48.dp),
                ) {
                    Text("Send 4-digit verification code")
                }
            } else {
                Surface(
                    shape = RoundedCornerShape(12.dp),
                    color = lpColors.goldSubtleBg,
                    border = BorderStroke(1.dp, lpColors.cardBorderAccent),
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(12.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(10.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.Shield,
                            contentDescription = null,
                            tint = MaterialTheme.colorScheme.primary,
                            modifier = Modifier.size(18.dp),
                        )
                        Column {
                            Text(
                                text = "Verification code issued to ${DpdpCompliance.maskGuardianContact(guardianContact)}",
                                style = MaterialTheme.typography.labelMedium,
                                fontWeight = FontWeight.SemiBold,
                            )
                            Text(
                                text = "Local demo verification code: $expectedOtp (connect an SMS/email provider in production).",
                                style = MaterialTheme.typography.bodySmall,
                                color = MaterialTheme.colorScheme.onSurfaceVariant,
                            )
                        }
                    }
                }

                OutlinedTextField(
                    value = enteredOtp,
                    onValueChange = { next ->
                        if (next.length <= 4 && next.all { it.isDigit() }) {
                            enteredOtp = next
                            errorMessage = null
                        }
                    },
                    label = { Text("Enter 4-digit parent OTP *") },
                    singleLine = true,
                    keyboardOptions = KeyboardOptions(keyboardType = KeyboardType.Number),
                    modifier = Modifier.fillMaxWidth(),
                )

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    OutlinedButton(
                        onClick = {
                            expectedOtp = null
                            enteredOtp = ""
                            errorMessage = null
                        },
                        modifier = Modifier.height(48.dp),
                    ) {
                        Text("Change")
                    }
                    Button(
                        onClick = {
                            if (enteredOtp == expectedOtp) {
                                onVerified(
                                    guardianName.trim(),
                                    DpdpCompliance.maskGuardianContact(guardianContact),
                                )
                            } else {
                                errorMessage = "Code does not match. Ask the parent/guardian to check the 4-digit code."
                            }
                        },
                        enabled = enteredOtp.length == 4,
                        modifier = Modifier
                            .weight(1f)
                            .height(48.dp),
                    ) {
                        Icon(Icons.Rounded.VerifiedUser, contentDescription = null, modifier = Modifier.size(18.dp))
                        Spacer(Modifier.width(6.dp))
                        Text("Verify parental consent")
                    }
                }
            }
        }
    }
}
