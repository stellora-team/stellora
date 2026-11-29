package com.stellora.mobile.data.model

data class DashboardResponse(
    val displayName: String,
    val timeZone: String,
    val today: String,
    val localNow: String,
    val habits: DashboardHabitsSection
)

data class DashboardHabitsSection(
    val totalCount: Int,
    val completedTodayCount: Int,
    val scheduledTodayCount: Int,
    val completedScheduledTodayCount: Int,
    val items: List<DashboardHabitItem>
)

data class DashboardHabitItem(
    val id: String,
    val title: String,
    val categoryId: Int,
    val isCompletedToday: Boolean
)