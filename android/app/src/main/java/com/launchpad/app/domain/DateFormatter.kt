package com.launchpad.app.domain

import java.time.Duration
import java.time.Instant
import java.time.LocalDate
import java.time.LocalDateTime
import java.time.ZoneId
import java.time.format.DateTimeFormatter
import java.util.Locale

object DateFormatter {
    private val shortDateFormatter = DateTimeFormatter.ofPattern("MMM d, yyyy", Locale.US)
    private val dateTimeFormatter = DateTimeFormatter.ofPattern("MMM d, h:mm a", Locale.US)
    private val timeOnlyFormatter = DateTimeFormatter.ofPattern("h:mm a", Locale.US)
    private val monthYearFormatter = DateTimeFormatter.ofPattern("MMMM yyyy", Locale.US)

    fun parseInstant(iso: String?): Instant? {
        if (iso.isNullOrBlank()) return null
        return runCatching { Instant.parse(iso) }.getOrElse {
            runCatching { LocalDate.parse(iso.take(10)).atStartOfDay(ZoneId.systemDefault()).toInstant() }.getOrNull()
        }
    }

    fun parseLocalDate(iso: String?): LocalDate? {
        if (iso.isNullOrBlank()) return null
        return parseInstant(iso)?.atZone(ZoneId.systemDefault())?.toLocalDate()
            ?: runCatching { LocalDate.parse(iso.take(10)) }.getOrNull()
    }

    fun formatShortDate(iso: String?): String {
        val date = parseLocalDate(iso) ?: return "No date"
        return date.format(shortDateFormatter)
    }

    fun formatDateTime(iso: String?): String {
        val instant = parseInstant(iso) ?: return ""
        return instant.atZone(ZoneId.systemDefault()).format(dateTimeFormatter)
    }

    fun formatEventTimeRange(startsAt: String, endsAt: String, allDay: Boolean): String {
        if (allDay) {
            return "${formatShortDate(startsAt)} · All day"
        }
        val start = parseInstant(startsAt)?.atZone(ZoneId.systemDefault()) ?: return startsAt
        val end = parseInstant(endsAt)?.atZone(ZoneId.systemDefault())
        return if (end != null && start.toLocalDate() == end.toLocalDate()) {
            "${start.format(shortDateFormatter)} · ${start.format(timeOnlyFormatter)} – ${end.format(timeOnlyFormatter)}"
        } else if (end != null) {
            "${start.format(dateTimeFormatter)} – ${end.format(dateTimeFormatter)}"
        } else {
            start.format(dateTimeFormatter)
        }
    }

    fun formatRelativeTime(iso: String?): String {
        val instant = parseInstant(iso) ?: return ""
        val now = Instant.now()
        val duration = Duration.between(instant, now)
        val minutes = duration.toMinutes()
        return when {
            minutes < 1 -> "Just now"
            minutes < 60 -> "${minutes}m ago"
            duration.toHours() < 24 -> "${duration.toHours()}h ago"
            duration.toDays() < 7 -> "${duration.toDays()}d ago"
            else -> formatShortDate(iso)
        }
    }

    fun formatMonthYear(year: Int, month: Int): String =
        LocalDate.of(year, month, 1).format(monthYearFormatter)

    fun localDateToIso(dateString: String): String? {
        val trimmed = dateString.trim()
        if (trimmed.isEmpty()) return null
        return runCatching {
            val localDate = LocalDate.parse(trimmed)
            localDate.atTime(12, 0).atZone(ZoneId.systemDefault()).toInstant().toString()
        }.getOrNull()
    }

    fun localDateTimeToIso(dateString: String, timeString: String): String? {
        val trimmedDate = dateString.trim()
        if (trimmedDate.isEmpty()) return null
        val trimmedTime = timeString.trim().ifEmpty { "09:00" }
        return runCatching {
            val dateTime = LocalDateTime.parse("${trimmedDate}T${trimmedTime}:00")
            dateTime.atZone(ZoneId.systemDefault()).toInstant().toString()
        }.getOrNull()
    }

    fun toDateInput(iso: String?): String =
        parseLocalDate(iso)?.toString().orEmpty()
}
