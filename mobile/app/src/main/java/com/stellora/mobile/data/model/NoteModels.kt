package com.stellora.mobile.data.model

data class NoteRequest(
    val title: String,
    val content: String
)

data class NoteResponse(
    val id: String,
    val title: String,
    val content: String,
    val createdAtUtc: String?,
    val updatedAtUtc: String?
)

data class NotesPageResponse(
    val items: List<NoteResponse>,
    val page: Int,
    val pageSize: Int,
    val totalCount: Int
)