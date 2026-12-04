package com.launchpad.app.ui.components

import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material3.AlertDialog
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Surface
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
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import coil.compose.AsyncImage
import com.launchpad.app.domain.Designations
import com.launchpad.app.ui.theme.LaunchPadPalette
import com.launchpad.app.ui.theme.LocalLaunchPadColors

/**
 * Crisp vector emblem drawn directly from LaunchPad's favicon.svg geometry.
 */
@Composable
fun LaunchPadBrandMark(
    modifier: Modifier = Modifier,
    size: Dp = 36.dp,
) {
    Canvas(modifier = modifier.size(size)) {
        val scale = this.size.minDimension / 64f
        val corner = 18f * scale
        drawRoundRect(
            color = Color(0xFF13243A),
            topLeft = Offset(2f * scale, 2f * scale),
            size = Size(60f * scale, 60f * scale),
            cornerRadius = CornerRadius(corner, corner),
        )
        drawRoundRect(
            color = Color(0xFFD7AD4D),
            topLeft = Offset(2f * scale, 2f * scale),
            size = Size(60f * scale, 60f * scale),
            cornerRadius = CornerRadius(corner, corner),
            style = Stroke(width = 2f * scale),
        )
        val arrowPath = Path().apply {
            moveTo(19f * scale, 42f * scale)
            lineTo(39f * scale, 22f * scale)
            moveTo(29f * scale, 22f * scale)
            lineTo(39f * scale, 22f * scale)
            lineTo(39f * scale, 32f * scale)
        }
        drawPath(
            path = arrowPath,
            color = Color(0xFFF0C45B),
            style = Stroke(
                width = 3.5f * scale,
                cap = StrokeCap.Round,
                join = StrokeJoin.Round,
            ),
        )
        drawLine(
            color = Color(0xFF71859D),
            start = Offset(16f * scale, 49f * scale),
            end = Offset(48f * scale, 49f * scale),
            strokeWidth = 2.5f * scale,
            cap = StrokeCap.Round,
        )
        drawLine(
            color = Color(0xFF71859D),
            start = Offset(20f * scale, 43f * scale),
            end = Offset(30f * scale, 43f * scale),
            strokeWidth = 2.5f * scale,
            cap = StrokeCap.Round,
        )
        drawCircle(
            color = Color(0xFFF0C45B),
            radius = 2.5f * scale,
            center = Offset(19f * scale, 42f * scale),
        )
    }
}

/**
 * Primary metallic panel matching LaunchPad's `.metal-card` surface:
 * subtle top-left sheen gradient + single 1dp steel border (elevation declared once).
 */
@Composable
fun MetallicCard(
    modifier: Modifier = Modifier,
    highlighted: Boolean = false,
    contentPadding: PaddingValues = PaddingValues(16.dp),
    onClick: (() -> Unit)? = null,
    content: @Composable ColumnScope.() -> Unit,
) {
    val lpColors = LocalLaunchPadColors.current
    val shape = RoundedCornerShape(16.dp)
    val borderColor = if (highlighted) lpColors.cardBorderAccent else lpColors.cardBorder
    val gradient = Brush.linearGradient(
        colors = listOf(lpColors.cardGradientTop, lpColors.cardGradientBottom)
    )

    Surface(
        modifier = modifier
            .fillMaxWidth()
            .clip(shape)
            .then(if (onClick != null) Modifier.clickable(onClick = onClick) else Modifier),
        shape = shape,
        color = Color.Transparent,
        border = BorderStroke(1.dp, borderColor),
    ) {
        Column(
            modifier = Modifier
                .background(gradient)
                .padding(contentPadding),
            content = content,
        )
    }
}

@Composable
fun StatusPill(
    label: String,
    accentColor: Color,
    modifier: Modifier = Modifier,
) {
    val lpColors = LocalLaunchPadColors.current
    Surface(
        modifier = modifier,
        shape = RoundedCornerShape(999.dp),
        color = accentColor.copy(alpha = if (lpColors.isDark) 0.14f else 0.11f),
        border = BorderStroke(1.dp, accentColor.copy(alpha = 0.35f)),
    ) {
        Text(
            text = label,
            style = MaterialTheme.typography.labelSmall,
            color = accentColor,
            maxLines = 1,
            overflow = TextOverflow.Ellipsis,
            modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
        )
    }
}

@Composable
fun UserAvatar(
    name: String,
    photoUrl: String?,
    modifier: Modifier = Modifier,
    size: Dp = 40.dp,
    roundedSquare: Boolean = false,
) {
    var failed by remember(photoUrl) { mutableStateOf(false) }
    val shape = if (roundedSquare) RoundedCornerShape(12.dp) else CircleShape
    val borderColor = MaterialTheme.colorScheme.primary.copy(alpha = 0.45f)

    if (!photoUrl.isNullOrBlank() && !failed) {
        AsyncImage(
            model = photoUrl,
            contentDescription = "$name profile photo",
            contentScale = ContentScale.Crop,
            onError = { failed = true },
            modifier = modifier
                .size(size)
                .clip(shape)
                .border(1.dp, borderColor, shape),
        )
    } else {
        Box(
            contentAlignment = Alignment.Center,
            modifier = modifier
                .size(size)
                .clip(shape)
                .background(
                    Brush.verticalGradient(
                        listOf(LaunchPadPalette.DarkGold500, LaunchPadPalette.DarkGold600)
                    )
                )
                .border(1.dp, borderColor, shape),
        ) {
            Text(
                text = Designations.initials(name),
                style = if (size >= 44.dp) MaterialTheme.typography.titleSmall else MaterialTheme.typography.labelMedium,
                fontWeight = FontWeight.SemiBold,
                color = Color.White,
            )
        }
    }
}

@Composable
fun InlineErrorBanner(
    message: String,
    onRetry: (() -> Unit)? = null,
    modifier: Modifier = Modifier,
) {
    val errorColor = MaterialTheme.colorScheme.error
    Surface(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(12.dp),
        color = MaterialTheme.colorScheme.errorContainer.copy(alpha = 0.85f),
        border = BorderStroke(1.dp, errorColor.copy(alpha = 0.35f)),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 14.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(10.dp),
        ) {
            Icon(
                imageVector = Icons.Rounded.ErrorOutline,
                contentDescription = null,
                tint = errorColor,
                modifier = Modifier.size(20.dp),
            )
            Text(
                text = message,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onErrorContainer,
                modifier = Modifier.weight(1f),
            )
            if (onRetry != null) {
                TextButton(onClick = onRetry) {
                    Icon(
                        imageVector = Icons.Rounded.Refresh,
                        contentDescription = null,
                        modifier = Modifier.size(16.dp),
                    )
                    Spacer(Modifier.width(4.dp))
                    Text("Retry")
                }
            }
        }
    }
}

@Composable
fun EmptyWorkspaceState(
    icon: ImageVector,
    title: String,
    subtitle: String,
    modifier: Modifier = Modifier,
    actionLabel: String? = null,
    onAction: (() -> Unit)? = null,
) {
    MetallicCard(modifier = modifier, contentPadding = PaddingValues(24.dp)) {
        Column(
            modifier = Modifier.fillMaxWidth(),
            horizontalAlignment = Alignment.CenterHorizontally,
        ) {
            Box(
                contentAlignment = Alignment.Center,
                modifier = Modifier
                    .size(48.dp)
                    .clip(RoundedCornerShape(14.dp))
                    .background(LocalLaunchPadColors.current.goldSubtleBg)
                    .border(
                        1.dp,
                        MaterialTheme.colorScheme.primary.copy(alpha = 0.25f),
                        RoundedCornerShape(14.dp),
                    ),
            ) {
                Icon(
                    imageVector = icon,
                    contentDescription = null,
                    tint = MaterialTheme.colorScheme.primary,
                    modifier = Modifier.size(24.dp),
                )
            }
            Spacer(Modifier.height(14.dp))
            Text(
                text = title,
                style = MaterialTheme.typography.titleMedium,
                color = MaterialTheme.colorScheme.onSurface,
            )
            Spacer(Modifier.height(6.dp))
            Text(
                text = subtitle,
                style = MaterialTheme.typography.bodySmall,
                color = MaterialTheme.colorScheme.onSurfaceVariant,
            )
            if (actionLabel != null && onAction != null) {
                Spacer(Modifier.height(16.dp))
                Button(onClick = onAction) {
                    Text(actionLabel)
                }
            }
        }
    }
}

@Composable
fun LoadingPillars(
    modifier: Modifier = Modifier,
    pillarCount: Int = 5,
    pillarWidth: Dp = 4.dp,
    pillarHeight: Dp = 26.dp,
    spacing: Dp = 4.dp,
) {
    val transition = rememberInfiniteTransition(label = "loadingPillars")
    val brush = Brush.verticalGradient(
        colors = listOf(
            LaunchPadPalette.DarkGold200,
            LaunchPadPalette.DarkGold400,
            LaunchPadPalette.DarkGold600,
        ),
    )

    Row(
        modifier = modifier,
        horizontalArrangement = Arrangement.spacedBy(spacing),
        verticalAlignment = Alignment.CenterVertically,
    ) {
        repeat(pillarCount) { index ->
            val scaleY by transition.animateFloat(
                initialValue = 0.28f,
                targetValue = 1f,
                animationSpec = infiniteRepeatable(
                    animation = tween(
                        durationMillis = 480,
                        delayMillis = index * 95,
                        easing = FastOutSlowInEasing,
                    ),
                    repeatMode = RepeatMode.Reverse,
                ),
                label = "pillar_$index",
            )
            Box(
                modifier = Modifier
                    .width(pillarWidth)
                    .height(pillarHeight)
                    .graphicsLayer { this.scaleY = scaleY }
                    .clip(RoundedCornerShape(999.dp))
                    .background(brush),
            )
        }
    }
}

@Composable
fun LoadingInlineState(label: String, modifier: Modifier = Modifier) {
    Row(
        modifier = modifier
            .fillMaxWidth()
            .padding(vertical = 24.dp),
        horizontalArrangement = Arrangement.Center,
        verticalAlignment = Alignment.CenterVertically,
    ) {
        LoadingPillars(pillarCount = 5, pillarWidth = 3.5.dp, pillarHeight = 22.dp, spacing = 3.5.dp)
        Spacer(Modifier.width(12.dp))
        Text(
            text = label,
            style = MaterialTheme.typography.bodyMedium,
            color = MaterialTheme.colorScheme.onSurfaceVariant,
        )
    }
}

@Composable
fun ConfirmDestructiveDialog(
    title: String,
    body: String,
    confirmLabel: String,
    onConfirm: () -> Unit,
    onDismiss: () -> Unit,
) {
    AlertDialog(
        onDismissRequest = onDismiss,
        title = { Text(title, style = MaterialTheme.typography.titleLarge) },
        text = { Text(body, style = MaterialTheme.typography.bodyMedium) },
        confirmButton = {
            Button(
                onClick = onConfirm,
                colors = ButtonDefaults.buttonColors(
                    containerColor = MaterialTheme.colorScheme.error,
                    contentColor = MaterialTheme.colorScheme.onError,
                ),
            ) {
                Text(confirmLabel)
            }
        },
        dismissButton = {
            TextButton(onClick = onDismiss) {
                Text("Cancel")
            }
        },
    )
}
