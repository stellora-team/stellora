package com.stellora.mobile.data.model

import com.google.gson.annotations.SerializedName

data class StatDayCountDto(
    @SerializedName("date") val date: String = "",
    @SerializedName("completedCount") val completedCount: Int = 0
)

data class StatCategoryCountDto(
    @SerializedName("categoryId") val categoryId: Int = 0,
    @SerializedName("completedCount") val completedCount: Int = 0
)

data class TaskStatusDistributionDto(
    @SerializedName("notStarted") val notStarted: Int = 0,
    @SerializedName("inProgress") val inProgress: Int = 0,
    @SerializedName("completed") val completed: Int = 0
)

data class TaskStatisticsResponse(
    @SerializedName("from") val from: String = "",
    @SerializedName("to") val to: String = "",
    @SerializedName("timeZone") val timeZone: String? = null,
    @SerializedName("categoryId") val categoryId: Int? = null,
    @SerializedName("totalCompletions") val totalCompletions: Int = 0,
    @SerializedName("days") val days: List<StatDayCountDto> = emptyList(),
    @SerializedName("categories") val categories: List<StatCategoryCountDto> = emptyList(),
    @SerializedName("statusDistribution") val statusDistribution: TaskStatusDistributionDto? = null
)

data class GoalStatisticsResponse(
    @SerializedName("from") val from: String = "",
    @SerializedName("to") val to: String = "",
    @SerializedName("timeZone") val timeZone: String? = null,
    @SerializedName("categoryId") val categoryId: Int? = null,
    @SerializedName("totalCompletions") val totalCompletions: Int = 0,
    @SerializedName("days") val days: List<StatDayCountDto> = emptyList(),
    @SerializedName("categories") val categories: List<StatCategoryCountDto> = emptyList()
)

data class FocusStatDayDto(
    @SerializedName("date") val date: String = "",
    @SerializedName("completedSessions") val completedSessions: Int = 0,
    @SerializedName("totalSeconds") val totalSeconds: Int = 0,
    @SerializedName("points") val points: Int = 0
)

data class FocusStatisticsResponse(
    @SerializedName("from") val from: String = "",
    @SerializedName("to") val to: String = "",
    @SerializedName("timeZone") val timeZone: String? = null,
    @SerializedName("categoryId") val categoryId: Int? = null,
    @SerializedName("completedSessions") val completedSessions: Int = 0,
    @SerializedName("totalSeconds") val totalSeconds: Int = 0,
    @SerializedName("points") val points: Int = 0,
    @SerializedName("days") val days: List<FocusStatDayDto> = emptyList()
)