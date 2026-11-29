package com.stellora.mobile.data.model

data class MoodRequest(
    val score: Int
)

data class MoodResponse(
    val id: String,
    val recordedOn: String,
    val score: Int,
    val createdAtUtc: String,
    val updatedAtUtc: String
)