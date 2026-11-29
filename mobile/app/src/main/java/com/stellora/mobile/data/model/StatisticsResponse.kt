package com.stellora.mobile.data.model

data class StatisticsResponse(
    val from: String,
    val to: String,
    val categoryId: Int?,
    val totalCompletions: Int,
    val habitsWithCompletions: Int,
    val days: List<DayStatResponse>,
    val habits: List<HabitStatResponse>
)

data class DayStatResponse(
    val date: String,
    val completedCount: Int
)

data class HabitStatResponse(
    val habitId: String,
    val title: String,
    val categoryId: Int,
    val completedCount: Int
)