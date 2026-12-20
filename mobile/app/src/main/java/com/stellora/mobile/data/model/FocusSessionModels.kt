package com.stellora.mobile.data.model

import com.google.gson.annotations.SerializedName

data class StartFocusSessionRequest(
    @SerializedName("taskId") val taskId: String? = null,
    @SerializedName("goalId") val goalId: String? = null
)

data class FocusSessionDto(
    @SerializedName("id") val id: String = "",
    @SerializedName("sessionId") val sessionId: String? = null,
    @SerializedName("taskId") val taskId: String? = null,
    @SerializedName("goalId") val goalId: String? = null,
    @SerializedName("status") val status: String? = null,
    @SerializedName("durationMinutes") val durationMinutes: Int? = null,
    @SerializedName("plannedMinutes") val plannedMinutes: Int? = null,
    @SerializedName("elapsedSeconds") val elapsedSeconds: Int? = null,
    @SerializedName("startedAtUtc") val startedAtUtc: String? = null,
    @SerializedName("finishedAtUtc") val finishedAtUtc: String? = null,
    @SerializedName("createdAtUtc") val createdAtUtc: String? = null
) {
    val resolvedId: String
        get() = id.ifBlank { sessionId.orEmpty() }
}

data class FocusSessionsPageResponse(
    @SerializedName("items") val items: List<FocusSessionDto> = emptyList(),
    @SerializedName("page") val page: Int = 1,
    @SerializedName("pageSize") val pageSize: Int = 20,
    @SerializedName("totalCount") val totalCount: Int = 0
)