package com.stellora.mobile.data.model

data class CalendarResponse(
    val from: String,
    val to: String,
    val timeZone: String,
    val days: List<CalendarDayData>
)

data class CalendarDayData(
    val date: String,
    val habits: List<CalendarHabit>
)

data class CalendarHabit(
    val id: String,
    val title: String,
    val categoryId: Int,
    val isScheduled: Boolean,
    val isCompleted: Boolean
)