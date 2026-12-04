# LaunchPad for Android

Native Android companion app for **LaunchPad**, built with **Kotlin**, **Jetpack Compose**, and **Material Design 3** in LaunchPad's royal blue-grey metallic and gold theme (with Cinzel + IBM Plex Sans typography and first-class Light & Dark themes).

## Features

- **Authentication & Sessions**: Member sign-in, member registration, workspace owner admin login, Google Sign-In via Android Credential Manager, persistent JWT sessions (`DataStore`), and configurable API Server URL (defaults to `https://launchpad-o5qi.onrender.com/api`, with one-tap local emulator `http://10.0.2.2:5000/api` preset and live `/api/health` diagnostics).
- **India DPDP Act Compliance Built-In**:
  1. **Plain-Language Privacy Policy**: Structured **WHAT / WHY / HOW** disclosure with last-updated date.
  2. **Two-Step Informed Consent**: Purpose-limitation **Data Processing Notice** modal followed by an unchecked explicit consent checkbox (no data sent or stored without consent), plus optional first-party invite attribution and in-app consent withdrawal.
  3. **Terms & Conditions + Grievance Officer**: Plain-language workspace terms and named Grievance Officer contact with one-tap email launch.
  4. **Children's Data Protection**: Date of Birth + native Material 3 `DatePickerDialog` and live dynamic **Age Calculator** (no unverified "18+" checkbox), automatically intercepting under-18 registrations with a **Verifiable Parental Consent** 4-digit OTP gate.
- **Role-Scoped Workspace**:
  - **Dashboard**: Personalized greeting, daily role-based quote (deterministic midnight rotation matching the web app), profile photo upload via Android Photo Picker (`JPEG`/`PNG`/`WebP`, <= 2 MB), active designation & project summary, and 4-tier **Project Team Hierarchy**.
  - **Tasks**: Status filters, search, one-tap status progression, plus lead task creation/editing/deletion with active roster assignment.
  - **Plan (Milestones & Team Calendar)**: Milestone progress tracking and interactive Month Calendar grid showing events, task deadlines, and milestone markers.
  - **Hub (Announcements, Notifications, Activity)**: Pinned-first announcements, inbox-first notifications with mark-read actions, team broadcast composer for leads, in-app **Message the Project Lead** (individual, multiple, or all leads), and chronological team activity feed.
  - **Certifications Vault**: Shared Google Drive certificate link repository for all members and leads, search, comments, and lead-managed **View / Comment / Edit** access permissions.
  - **Team Roster & Projects**: Searchable 90-designation picker, additional designations multi-select, pause/activate member access, add/remove members, and workspace owner multi-project creation & lead transfer.
- **Interactive Demo Workspace**: Explore every workflow offline without creating an account first.
- **Adaptive Android Layout**: Edge-to-edge Material 3 `NavigationBar` on phones and `NavigationRail` on tablets/large screens.

## Building & Running

### Prerequisites

- Android Studio (Ladybug / Meerkat or newer) or JDK 17 / JDK 21 + Android SDK (`compileSdk = 36`, `minSdk = 26`).

### Build & Test Commands

From the `android/` directory:

```bash
# Run unit tests
./gradlew testDebugUnitTest

# Build debug APK
./gradlew assembleDebug

# Build minified release APK (unsigned)
./gradlew assembleRelease
```

On Windows PowerShell (using Android Studio's bundled JDK 21):

```powershell
$env:JAVA_HOME = "C:\Program Files\Android\Android Studio\jbr"
.\gradlew.bat testDebugUnitTest assembleDebug
```

### Overriding Default API URL or Google Web Client ID

Pass Gradle properties at build time (or change the Server URL directly in-app under **Settings**):

```bash
./gradlew assembleDebug \
  -PLAUNCHPAD_API_URL=https://launchpad-o5qi.onrender.com/api \
  -PLAUNCHPAD_GOOGLE_CLIENT_ID=<your-web-client-id>
```
