package com.launchpad.app.ui.theme

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import com.launchpad.app.data.model.AppThemeMode

data class LaunchPadExtendedColors(
    val cardBorder: Color,
    val cardBorderAccent: Color,
    val cardGradientTop: Color,
    val cardGradientBottom: Color,
    val goldHighlight: Color,
    val goldSubtleBg: Color,
    val statusDone: Color,
    val statusProgress: Color,
    val statusWarning: Color,
    val statusError: Color,
    val isDark: Boolean,
)

val LocalLaunchPadColors = staticCompositionLocalOf {
    LaunchPadExtendedColors(
        cardBorder = LaunchPadPalette.DarkSteel500.copy(alpha = 0.28f),
        cardBorderAccent = LaunchPadPalette.DarkGold300.copy(alpha = 0.45f),
        cardGradientTop = LaunchPadPalette.DarkGraphite800,
        cardGradientBottom = LaunchPadPalette.DarkGraphite900,
        goldHighlight = LaunchPadPalette.DarkGold200,
        goldSubtleBg = LaunchPadPalette.DarkGold400.copy(alpha = 0.10f),
        statusDone = LaunchPadPalette.StatusDoneDark,
        statusProgress = LaunchPadPalette.StatusProgressDark,
        statusWarning = LaunchPadPalette.StatusWarnDark,
        statusError = LaunchPadPalette.StatusErrorDark,
        isDark = true,
    )
}

private val DarkColorScheme = darkColorScheme(
    primary = LaunchPadPalette.DarkGold400,
    onPrimary = LaunchPadPalette.DarkGraphite950,
    primaryContainer = LaunchPadPalette.DarkGold700,
    onPrimaryContainer = LaunchPadPalette.DarkGold100,
    secondary = LaunchPadPalette.DarkSteel300,
    onSecondary = LaunchPadPalette.DarkGraphite950,
    secondaryContainer = LaunchPadPalette.DarkGraphite800,
    onSecondaryContainer = LaunchPadPalette.DarkSteel100,
    tertiary = LaunchPadPalette.DarkGold200,
    onTertiary = LaunchPadPalette.DarkGraphite950,
    background = LaunchPadPalette.DarkGraphite950,
    onBackground = LaunchPadPalette.DarkSteel100,
    surface = LaunchPadPalette.DarkGraphite900,
    onSurface = LaunchPadPalette.DarkSteel100,
    surfaceVariant = LaunchPadPalette.DarkGraphite800,
    onSurfaceVariant = LaunchPadPalette.DarkSteel300,
    surfaceContainerLowest = LaunchPadPalette.DarkGraphite950,
    surfaceContainerLow = Color(0xFF101B2A),
    surfaceContainer = LaunchPadPalette.DarkGraphite900,
    surfaceContainerHigh = LaunchPadPalette.DarkSurfaceHigh,
    surfaceContainerHighest = LaunchPadPalette.DarkGraphite800,
    outline = LaunchPadPalette.DarkSteel600,
    outlineVariant = LaunchPadPalette.DarkSteel500.copy(alpha = 0.28f),
    error = LaunchPadPalette.StatusErrorDark,
    onError = LaunchPadPalette.DarkGraphite950,
    errorContainer = Color(0xFF4C1122),
    onErrorContainer = Color(0xFFFFD9DF),
)

private val LightColorScheme = lightColorScheme(
    primary = LaunchPadPalette.LightGold400,
    onPrimary = Color.White,
    primaryContainer = LaunchPadPalette.LightGold700,
    onPrimaryContainer = LaunchPadPalette.LightGold100,
    secondary = LaunchPadPalette.LightSteel300,
    onSecondary = Color.White,
    secondaryContainer = LaunchPadPalette.LightGraphite800,
    onSecondaryContainer = LaunchPadPalette.LightSteel100,
    tertiary = LaunchPadPalette.LightGold300,
    onTertiary = Color.White,
    background = LaunchPadPalette.LightGraphite950,
    onBackground = LaunchPadPalette.LightSteel100,
    surface = LaunchPadPalette.LightGraphite900,
    onSurface = LaunchPadPalette.LightSteel100,
    surfaceVariant = LaunchPadPalette.LightGraphite800,
    onSurfaceVariant = LaunchPadPalette.LightSteel300,
    surfaceContainerLowest = Color.White,
    surfaceContainerLow = LaunchPadPalette.LightGraphite950,
    surfaceContainer = Color(0xFFEEF3F8),
    surfaceContainerHigh = LaunchPadPalette.LightGraphite800,
    surfaceContainerHighest = LaunchPadPalette.LightSurfaceHigh,
    outline = LaunchPadPalette.LightSteel500,
    outlineVariant = LaunchPadPalette.LightSteel600,
    error = LaunchPadPalette.StatusErrorLight,
    onError = Color.White,
    errorContainer = Color(0xFFFFE4E6),
    onErrorContainer = Color(0xFF881337),
)

private val LaunchPadShapes = Shapes(
    extraSmall = RoundedCornerShape(8.dp),
    small = RoundedCornerShape(10.dp),
    medium = RoundedCornerShape(14.dp),
    large = RoundedCornerShape(16.dp),
    extraLarge = RoundedCornerShape(24.dp),
)

@Composable
fun LaunchPadTheme(
    themeMode: AppThemeMode = AppThemeMode.DARK,
    content: @Composable () -> Unit,
) {
    val useDark = when (themeMode) {
        AppThemeMode.DARK -> true
        AppThemeMode.LIGHT -> false
        AppThemeMode.SYSTEM -> isSystemInDarkTheme()
    }

    val colorScheme = if (useDark) DarkColorScheme else LightColorScheme
    val extendedColors = if (useDark) {
        LaunchPadExtendedColors(
            cardBorder = LaunchPadPalette.DarkSteel500.copy(alpha = 0.28f),
            cardBorderAccent = LaunchPadPalette.DarkGold300.copy(alpha = 0.45f),
            cardGradientTop = LaunchPadPalette.DarkGraphite800,
            cardGradientBottom = LaunchPadPalette.DarkGraphite900,
            goldHighlight = LaunchPadPalette.DarkGold200,
            goldSubtleBg = LaunchPadPalette.DarkGold400.copy(alpha = 0.11f),
            statusDone = LaunchPadPalette.StatusDoneDark,
            statusProgress = LaunchPadPalette.StatusProgressDark,
            statusWarning = LaunchPadPalette.StatusWarnDark,
            statusError = LaunchPadPalette.StatusErrorDark,
            isDark = true,
        )
    } else {
        LaunchPadExtendedColors(
            cardBorder = LaunchPadPalette.LightSteel600,
            cardBorderAccent = LaunchPadPalette.LightGold400.copy(alpha = 0.50f),
            cardGradientTop = Color(0xFFFFFFFF),
            cardGradientBottom = Color(0xFFF6F9FC),
            goldHighlight = LaunchPadPalette.LightGold200,
            goldSubtleBg = LaunchPadPalette.LightGold400.copy(alpha = 0.11f),
            statusDone = LaunchPadPalette.StatusDoneLight,
            statusProgress = LaunchPadPalette.StatusProgressLight,
            statusWarning = LaunchPadPalette.StatusWarnLight,
            statusError = LaunchPadPalette.StatusErrorLight,
            isDark = false,
        )
    }

    CompositionLocalProvider(LocalLaunchPadColors provides extendedColors) {
        MaterialTheme(
            colorScheme = colorScheme,
            typography = LaunchPadTypography,
            shapes = LaunchPadShapes,
            content = content,
        )
    }
}
