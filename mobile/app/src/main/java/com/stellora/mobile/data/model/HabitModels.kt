package com.stellora.mobile.data.model

data class HabitRequest(
    val title: String,
    val description: String? = "",
    val categoryId: Int,
    val scheduledDays: List<Int>
)

data class HabitResponse(
    val id: String,
    val title: String,
    val description: String?,
    val categoryId: Int,
    val createdAtUtc: String,
    val updatedAtUtc: String,
    val scheduledDays: List<Int>
)