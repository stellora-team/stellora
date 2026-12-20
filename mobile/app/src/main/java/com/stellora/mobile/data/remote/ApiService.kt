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

    @GET("/api/goals")
    suspend fun getGoals(
        @Header("Authorization") token: String,
        @Query("page") page: Int = 1,
        @Query("pageSize") pageSize: Int = 20,
        @Query("status") status: Int? = null,
        @Query("categoryId") categoryId: Int? = null
    ): Response<GoalsPageResponse>

    @GET("/api/goals/{id}")
    suspend fun getGoalById(
        @Header("Authorization") token: String,
        @Path("id") id: String
    ): Response<GoalApiDto>

    @POST("/api/goals")
    suspend fun createGoal(
        @Header("Authorization") token: String,
        @Body request: CreateGoalRequest
    ): Response<GoalApiDto>

    @PUT("/api/goals/{id}")
    suspend fun updateGoal(
        @Header("Authorization") token: String,
        @Path("id") id: String,
        @Body request: UpdateGoalRequest
    ): Response<GoalApiDto>

    @DELETE("/api/goals/{id}")
    suspend fun deleteGoal(
        @Header("Authorization") token: String,
        @Path("id") id: String
    ): Response<Unit>

    @GET("/api/cosmos")
    suspend fun getCosmos(
        @Header("Authorization") token: String
    ): Response<CosmosResponse>

    @POST("/api/cosmos/sync")
    suspend fun syncCosmos(
        @Header("Authorization") token: String
    ): Response<CosmosResponse>

    @GET("/api/tasks")
    suspend fun getTasks(
        @Header("Authorization") token: String,
        @Query("status") status: String? = null,
        @Query("categoryId") categoryId: Int? = null,
        @Query("page") page: Int = 1,
        @Query("pageSize") pageSize: Int = 20,
        @Query("goalId") goalId: String? = null
    ): Response<TasksPageResponse>

    @GET("/api/tasks/{id}")
    suspend fun getTaskById(
        @Header("Authorization") token: String,
        @Path("id") id: String
    ): Response<TaskApiDto>

    @POST("/api/tasks")
    suspend fun createTask(
        @Header("Authorization") token: String,
        @Body request: CreateTaskRequest
    ): Response<TaskApiDto>

    @PUT("/api/tasks/{id}")
    suspend fun updateTask(
        @Header("Authorization") token: String,
        @Path("id") id: String,
        @Body request: UpdateTaskRequest
    ): Response<TaskApiDto>

    @DELETE("/api/tasks/{id}")
    suspend fun deleteTask(
        @Header("Authorization") token: String,
        @Path("id") id: String
    ): Response<Unit>

    @PUT("/api/tasks/{id}/status")
    suspend fun updateTaskStatus(
        @Header("Authorization") token: String,
        @Path("id") id: String,
        @Body request: UpdateTaskStatusRequest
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

    @GET("/api/statistics/tasks")
    suspend fun getTaskStatistics(
        @Header("Authorization") token: String,
        @Query("from") from: String,
        @Query("to") to: String,
        @Query("categoryId") categoryId: Int? = null
    ): Response<TaskStatisticsResponse>

    @GET("/api/statistics/goals")
    suspend fun getGoalStatistics(
        @Header("Authorization") token: String,
        @Query("from") from: String,
        @Query("to") to: String,
        @Query("categoryId") categoryId: Int? = null
    ): Response<GoalStatisticsResponse>

    @GET("/api/statistics/focus")
    suspend fun getFocusStatistics(
        @Header("Authorization") token: String,
        @Query("from") from: String,
        @Query("to") to: String,
        @Query("categoryId") categoryId: Int? = null
    ): Response<FocusStatisticsResponse>

    @POST("api/focus-sessions/start")
    suspend fun startFocusSession(
        @Header("Authorization") token: String,
        @Body request: StartFocusSessionRequest
    ): Response<FocusSessionDto>

    @POST("api/focus-sessions/start-standalone")
    suspend fun startStandaloneFocusSession(
        @Header("Authorization") token: String
    ): Response<FocusSessionDto>

    @GET("api/focus-sessions/{id}")
    suspend fun getFocusSessionById(
        @Header("Authorization") token: String,
        @Path("id") id: String
    ): Response<FocusSessionDto>

    @GET("api/focus-sessions")
    suspend fun getFocusSessions(
        @Header("Authorization") token: String,
        @Query("page") page: Int = 1,
        @Query("pageSize") pageSize: Int = 20
    ): Response<FocusSessionsPageResponse>

    @POST("api/focus-sessions/{id}/pause")
    suspend fun pauseFocusSession(
        @Header("Authorization") token: String,
        @Path("id") id: String
    ): Response<FocusSessionDto>

    @POST("api/focus-sessions/{id}/resume")
    suspend fun resumeFocusSession(
        @Header("Authorization") token: String,
        @Path("id") id: String
    ): Response<FocusSessionDto>

    @POST("api/focus-sessions/{id}/finish")
    suspend fun finishFocusSession(
        @Header("Authorization") token: String,
        @Path("id") id: String
    ): Response<FocusSessionDto>
}