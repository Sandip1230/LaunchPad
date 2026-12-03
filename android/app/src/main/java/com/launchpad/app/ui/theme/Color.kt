package com.launchpad.app.ui.theme

import androidx.compose.ui.graphics.Color

/**
 * Authentic LaunchPad royal blue-grey metallic + gold accent palette
 * mirrored directly from frontend/src/index.css for both dark and light modes.
 */
object LaunchPadPalette {
    // Dark theme (default metallic navy-slate)
    val DarkGraphite950 = Color(0xFF0C1421)
    val DarkGraphite900 = Color(0xFF142132)
    val DarkGraphite800 = Color(0xFF24354A)
    val DarkSurfaceHigh = Color(0xFF1B2B40)

    val DarkSteel100 = Color(0xFFF2F5F8)
    val DarkSteel200 = Color(0xFFDCE5EE)
    val DarkSteel300 = Color(0xFFBDCBD9)
    val DarkSteel400 = Color(0xFF9CACC0)
    val DarkSteel500 = Color(0xFF8092A7)
    val DarkSteel600 = Color(0xFF586D84)

    val DarkGold100 = Color(0xFFFFF6DF)
    val DarkGold200 = Color(0xFFF6D990)
    val DarkGold300 = Color(0xFFE9C16B)
    val DarkGold400 = Color(0xFFDDB14F)
    val DarkGold500 = Color(0xFFA97924)
    val DarkGold600 = Color(0xFF79551D)
    val DarkGold700 = Color(0xFF4E3918)

    // Light theme (cool architectural steel + warm burnished gold)
    val LightGraphite950 = Color(0xFFF3F6FA)
    val LightGraphite900 = Color(0xFFFFFFFF)
    val LightGraphite800 = Color(0xFFE6EDF4)
    val LightSurfaceHigh = Color(0xFFDCE5F0)

    val LightSteel100 = Color(0xFF132033)
    val LightSteel200 = Color(0xFF263A51)
    val LightSteel300 = Color(0xFF3D5269)
    val LightSteel400 = Color(0xFF536981)
    val LightSteel500 = Color(0xFF687F96)
    val LightSteel600 = Color(0xFFBDCBD9)

    val LightGold100 = Color(0xFF4A3410)
    val LightGold200 = Color(0xFF634718)
    val LightGold300 = Color(0xFF8A641E)
    val LightGold400 = Color(0xFFB38326)
    val LightGold500 = Color(0xFFC49336)
    val LightGold600 = Color(0xFFD3A94F)
    val LightGold700 = Color(0xFFEAD39A)

    // Semantic status accents (high contrast on both light and dark surfaces)
    val StatusDoneDark = Color(0xFF4ADE80)
    val StatusDoneLight = Color(0xFF15803D)
    val StatusProgressDark = Color(0xFF60A5FA)
    val StatusProgressLight = Color(0xFF1D4ED8)
    val StatusWarnDark = Color(0xFFFBBF24)
    val StatusWarnLight = Color(0xFFB45309)
    val StatusErrorDark = Color(0xFFFB7185)
    val StatusErrorLight = Color(0xFFBE123C)
}
