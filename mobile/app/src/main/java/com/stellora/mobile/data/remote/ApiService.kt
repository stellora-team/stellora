package com.stellora.mobile.data.remote

import com.stellora.mobile.data.model.*
import retrofit2.Response
import retrofit2.http.Body
import retrofit2.http.POST
import retrofit2.http.GET
import retrofit2.http.PUT
import retrofit2.http.Header
import retrofit2.http.Query
import retrofit2.http.Path
import retrofit2.http.DELETE

interface ApiService {

    @POST("/api/auth/register")
    suspend fun register(
        @Body request: RegisterRequest
    ): Response<RegisterResponse>

    @POST("/api/auth/login")
    suspend fun login(
        @Body request: LoginRequest
    ): Response<LoginResponse>

    @GET("/api/users/me")
    suspend fun getUserProfile(
        @Header("Authorization") token: String
    ): Response<UserProfileResponse>

    @PUT("/api/users/me")
    suspend fun updateUserProfile(
        @Header("Authorization") token: String,
        @Body request: UpdateUserRequest
    ): Response<UserProfileResponse>

    @POST("/api/auth/logout")
    suspend fun logout(): Response<Unit>

    @PUT("/api/users/me/password")
    suspend fun updatePassword(
        @Header("Authorization") token: String,
        @Body request: UpdatePasswordRequest
    ): Response<Unit>

    @GET("/api/calendar")
    suspend fun getCalendar(
        @Header("Authorization") token: String,
        @Query("from") fromDate: String,
        @Query("to") toDate: String
    ): Response<CalendarResponse>

    @GET("/api/categories")
    suspend fun getCategories(
        @Header("Authorization") token: String
    ): Response<List<CategoryResponse>>

    @GET("/api/dashboard")
    suspend fun getDashboard(
        @Header("Authorization") token: String
    ): Response<DashboardResponse>

    @GET("/api/habits")
    suspend fun getHabits(
        @Header("Authorization") token: String
    ): Response<List<HabitResponse>>

    @POST("/api/habits")
    suspend fun createHabit(
        @Header("Authorization") token: String,
        @Body request: HabitRequest
    ): Response<HabitResponse>

    @GET("/api/habits/{id}")
    suspend fun getHabitById(
        @Header("Authorization") token: String,
        @Path("id") id: String
    ): Response<HabitResponse>

    @PUT("/api/habits/{id}")
    suspend fun updateHabit(
        @Header("Authorization") token: String,
        @Path("id") id: String,
        @Body request: HabitRequest
    ): Response<HabitResponse>

    @DELETE("/api/habits/{id}")
    suspend fun deleteHabit(
        @Header("Authorization") token: String,
        @Path("id") id: String
    ): Response<Unit>

    @PUT("/api/habits/{habitId}/completions/today")
    suspend fun completeHabitToday(
        @Header("Authorization") token: String,
        @Path("habitId") habitId: String
    ): Response<Unit>

    @DELETE("/api/habits/{habitId}/completions/today")
    suspend fun uncompleteHabitToday(
        @Header("Authorization") token: String,
        @Path("habitId") habitId: String
    ): Response<Unit>

    @PUT("/api/moods/today")
    suspend fun updateMoodToday(
        @Header("Authorization") token: String,
        @Body request: MoodRequest
    ): Response<Unit>

    @GET("/api/moods")
    suspend fun getMoods(
        @Header("Authorization") token: String,
        @Query("from") from: String?,
        @Query("to") to: String?,
        @Query("page") page: Int = 1,
        @Query("pageSize") pageSize: Int = 30
    ): Response<List<MoodResponse>>

    @GET("/api/notes")
    suspend fun getNotes(
        @Header("Authorization") token: String,
        @Query("page") page: Int = 1,
        @Query("pageSize") pageSize: Int = 20
    ): Response<NotesPageResponse>

    @POST("/api/notes")
    suspend fun createNote(
        @Header("Authorization") token: String,
        @Body request: NoteRequest
    ): Response<NoteResponse>

    @GET("/api/notes/{id}")
    suspend fun getNoteById(
        @Header("Authorization") token: String,
        @Path("id") id: String
    ): Response<NoteResponse>

    @PUT("/api/notes/{id}")
    suspend fun updateNote(
        @Header("Authorization") token: String,
        @Path("id") id: String,
        @Body request: NoteRequest
    ): Response<NoteResponse>

    @DELETE("/api/notes/{id}")
    suspend fun deleteNote(
        @Header("Authorization") token: String,
        @Path("id") id: String
    ): Response<Unit>

    @GET("/api/health")
    suspend fun checkHealth(): Response<Unit>

    @GET("/api/health/db")
    suspend fun checkDbHealth(): Response<Unit>

    @GET("/api/health/auth")
    suspend fun checkAuthHealth(): Response<Unit>

    @GET("/api/statistics/habits")
    suspend fun getHabitStatistics(
        @Header("Authorization") token: String,
        @Query("from") from: String,
        @Query("to") to: String,
        @Query("categoryId") categoryId: Int?
    ): Response<StatisticsResponse>

}