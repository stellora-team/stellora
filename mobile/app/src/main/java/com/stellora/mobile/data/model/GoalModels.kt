package com.stellora.mobile.data.model

import com.google.gson.annotations.SerializedName

data class GoalItem(
    @SerializedName("id") val id: String,
    @SerializedName("title") val title: String,
    @SerializedName("description") val description: String = "",
    @SerializedName("categoryName") val categoryName: String = "",
    @SerializedName("categoryId") val categoryId: Int = 1,
    @SerializedName("deadline") val deadline: String = "",
    @SerializedName("deadlineUtc") val deadlineUtc: String? = null,
    @SerializedName("status") val status: String = "У процесі",
    @SerializedName("progress") val apiProgress: Int? = null,
    @SerializedName("tasks") val tasks: List<GoalTaskItem> = emptyList()
) {
    val progressPercent: Int
        get() = if (tasks.isNotEmpty()) {
            (tasks.count { it.isCompleted } * 100) / tasks.size
        } else {
            (apiProgress ?: 0).coerceIn(0, 100)
        }
}

data class GoalTaskItem(
    @SerializedName("id") val id: String,
    @SerializedName("title") val title: String,
    @SerializedName("description") val description: String = "",
    @SerializedName("date") val date: String = "",
    @SerializedName("time") val time: String = "",
    @SerializedName("goalId") val goalId: String? = null,
    @SerializedName("categoryId") val categoryId: Int? = null,
    @SerializedName("deadlineUtc") val deadlineUtc: String? = null,
    @SerializedName("status") val status: String? = null,
    @SerializedName("isCompleted") val isCompleted: Boolean = false
)

data class GoalsPageResponse(
    @SerializedName("items") val items: List<GoalApiDto> = emptyList(),
    @SerializedName("page") val page: Int = 1,
    @SerializedName("pageSize") val pageSize: Int = 20,
    @SerializedName("totalCount") val totalCount: Int = 0
)

data class GoalApiDto(
    @SerializedName("id") val id: String,
    @SerializedName("categoryId") val categoryId: Int = 1,
    @SerializedName("title") val title: String,
    @SerializedName("description") val description: String? = null,
    @SerializedName("deadlineUtc") val deadlineUtc: String? = null,
    @SerializedName("status") val status: String? = null,
    @SerializedName("progress") val progress: Int = 0,
    @SerializedName("completedAtUtc") val completedAtUtc: String? = null,
    @SerializedName("createdAtUtc") val createdAtUtc: String? = null,
    @SerializedName("updatedAtUtc") val updatedAtUtc: String? = null
) {
    fun toGoalItem(categoryName: String = ""): GoalItem = GoalItem(
        id = id,
        title = title,
        description = description.orEmpty(),
        categoryName = categoryName,
        categoryId = categoryId,
        deadline = deadlineUtc.orEmpty(),
        deadlineUtc = deadlineUtc,
        status = status.orEmpty().ifBlank { "У процесі" },
        apiProgress = progress
    )
}

data class CreateGoalRequest(
    @SerializedName("title") val title: String,
    @SerializedName("description") val description: String,
    @SerializedName("categoryId") val categoryId: Int,
    @SerializedName("deadlineUtc") val deadlineUtc: String?
)

data class UpdateGoalRequest(
    @SerializedName("title") val title: String,
    @SerializedName("description") val description: String,
    @SerializedName("categoryId") val categoryId: Int,
    @SerializedName("deadlineUtc") val deadlineUtc: String?,
    @SerializedName("status") val status: Int? = null,
    @SerializedName("progress") val progress: Int? = null
)