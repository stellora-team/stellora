package com.stellora.mobile.data.model

import com.google.gson.annotations.SerializedName

data class TasksPageResponse(
    @SerializedName("items") val items: List<TaskApiDto> = emptyList(),
    @SerializedName("page") val page: Int = 1,
    @SerializedName("pageSize") val pageSize: Int = 20,
    @SerializedName("totalCount") val totalCount: Int = 0
)

data class TaskApiDto(
    @SerializedName("id") val id: String,
    @SerializedName("title") val title: String,
    @SerializedName("description") val description: String? = null,
    @SerializedName("categoryId") val categoryId: Int = 1,
    @SerializedName("goalId") val goalId: String? = null,
    @SerializedName("deadlineUtc") val deadlineUtc: String? = null,
    @SerializedName("status") val status: String? = null,
    @SerializedName("progress") val progress: Int = 0,
    @SerializedName("createdAtUtc") val createdAtUtc: String? = null,
    @SerializedName("updatedAtUtc") val updatedAtUtc: String? = null,
    @SerializedName("completedAtUtc") val completedAtUtc: String? = null
) {
    fun toGoalTaskItem(): GoalTaskItem {
        val done = status.equals("Completed", ignoreCase = true) ||
                status.equals("Done", ignoreCase = true) ||
                status.equals("Виконано", ignoreCase = true) ||
                progress >= 100

        return GoalTaskItem(
            id = id,
            title = title,
            description = description.orEmpty(),
            date = deadlineUtc.orEmpty(),
            time = "",
            goalId = goalId,
            categoryId = categoryId,
            deadlineUtc = deadlineUtc,
            status = status,
            isCompleted = done
        )
    }
}

data class CreateTaskRequest(
    @SerializedName("title") val title: String,
    @SerializedName("description") val description: String,
    @SerializedName("categoryId") val categoryId: Int,
    @SerializedName("goalId") val goalId: String?,
    @SerializedName("deadlineUtc") val deadlineUtc: String?
)

data class UpdateTaskRequest(
    @SerializedName("title") val title: String,
    @SerializedName("description") val description: String,
    @SerializedName("categoryId") val categoryId: Int,
    @SerializedName("goalId") val goalId: String?,
    @SerializedName("deadlineUtc") val deadlineUtc: String?
)

data class UpdateTaskStatusRequest(
    @SerializedName("status") val status: String
)