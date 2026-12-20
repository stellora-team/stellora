package com.stellora.mobile.viewmodel

import android.content.Context
import android.util.Log
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.stellora.mobile.data.TokenManager
import com.stellora.mobile.data.model.CategoryResponse
import com.stellora.mobile.data.model.FocusSessionDto
import com.stellora.mobile.data.model.StartFocusSessionRequest
import com.stellora.mobile.data.remote.RetrofitClient
import kotlinx.coroutines.Job
import kotlinx.coroutines.async
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.flow.update
import kotlinx.coroutines.launch

enum class FocusTab { TIMER, HISTORY }

enum class SessionStatus { COMPLETED, EARLY_FINISHED }

data class FocusTaskItem(
    val id: String,
    val title: String,
    val category: String,
    val accentHex: Long,
    val isGoal: Boolean = false,
    val categoryId: Int = 1
)

data class FocusHistoryRecord(
    val id: String,
    val timestampLabel: String,
    val title: String,
    val subtitle: String,
    val durationMinutes: Int,
    val xpEarned: Int,
    val status: SessionStatus,
    val accentHex: Long,
    val isUnlinked: Boolean = false
)

data class FocusUiState(
    val selectedTab: FocusTab = FocusTab.TIMER,
    val tasks: List<FocusTaskItem> = emptyList(),
    val selectedTaskId: String? = null,
    val isTaskDropdownOpen: Boolean = false,
    val durationsMinutes: List<Int> = listOf(25, 45, 60),
    val selectedDurationMinutes: Int = 25,
    val remainingSeconds: Int = 25 * 60,
    val isRunning: Boolean = false,
    val isPaused: Boolean = false,
    val showEarlyFinishDialog: Boolean = false,
    val activeSessionId: String? = null,
    val isLoading: Boolean = false,
    val errorMessage: String? = null,
    val history: List<FocusHistoryRecord> = emptyList()
) {
    val selectedTask: FocusTaskItem?
        get() = tasks.firstOrNull { it.id == selectedTaskId }

    val elapsedSeconds: Int
        get() = (selectedDurationMinutes * 60 - remainingSeconds).coerceAtLeast(0)

    val progressFraction: Float
        get() {
            val total = (selectedDurationMinutes * 60).coerceAtLeast(1)
            return (elapsedSeconds.toFloat() / total.toFloat()).coerceIn(0f, 1f)
        }
}

class FocusViewModel : ViewModel() {

    private val _uiState = MutableStateFlow(FocusUiState())
    val uiState: StateFlow<FocusUiState> = _uiState.asStateFlow()

    private var timerJob: Job? = null
    private var authHeader: String? = null
    private var categoriesMap: Map<Int, String> = emptyMap()
    private var historyLookupItems: List<FocusTaskItem> = emptyList()

    private val earlyFinishedIds = mutableSetOf<String>()
    private var appContext: Context? = null

    private fun loadEarlyFinishedIds(context: Context) {
        val prefs = context.getSharedPreferences("focus_prefs", Context.MODE_PRIVATE)
        earlyFinishedIds.clear()
        earlyFinishedIds.addAll(prefs.getStringSet("early_finished_ids", emptySet()).orEmpty())
    }

    private fun markSessionEarlyFinished(sessionId: String) {
        if (sessionId.isBlank()) return
        earlyFinishedIds.add(sessionId)
        appContext?.getSharedPreferences("focus_prefs", Context.MODE_PRIVATE)
            ?.edit()
            ?.putStringSet("early_finished_ids", earlyFinishedIds.toSet())
            ?.apply()
    }

    /**
     * Викликати один раз у FocusScreen через LaunchedEffect(Unit)
     */
    fun initSession(context: Context) {
        val rawToken = TokenManager(context).getToken()
        if (rawToken.isNullOrBlank()) {
            _uiState.update { it.copy(errorMessage = "Не знайдено токен авторизації") }
            return
        }
        appContext = context.applicationContext
        loadEarlyFinishedIds(context)
        authHeader = if (rawToken.startsWith("Bearer ")) rawToken else "Bearer $rawToken"
        loadTasksAndGoals()
    }

    fun selectTab(tab: FocusTab) {
        _uiState.update { it.copy(selectedTab = tab, isTaskDropdownOpen = false) }
        if (tab == FocusTab.HISTORY) {
            loadHistory()
        }
    }

    fun toggleTaskDropdown() {
        if (_uiState.value.isRunning) return
        _uiState.update { it.copy(isTaskDropdownOpen = !it.isTaskDropdownOpen) }
    }

    fun selectTask(taskId: String?) {
        if (_uiState.value.isRunning) return
        _uiState.update {
            it.copy(
                selectedTaskId = taskId,
                isTaskDropdownOpen = false,
                errorMessage = null
            )
        }
    }

    fun selectDuration(minutes: Int) {
        if (_uiState.value.isRunning) return
        _uiState.update {
            it.copy(
                selectedDurationMinutes = minutes,
                remainingSeconds = minutes * 60,
                isPaused = false
            )
        }
    }

    fun loadTasksAndGoals() {
        val token = authHeader ?: return
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null) }
            try {
                val categoriesDeferred = async {
                    runCatching { RetrofitClient.apiService.getCategories(token) }.getOrNull()
                }
                val tasksDeferred = async {
                    runCatching {
                        RetrofitClient.apiService.getTasks(
                            token = token,
                            page = 1,
                            pageSize = 50
                        )
                    }.getOrNull()
                }
                val goalsDeferred = async {
                    runCatching {
                        RetrofitClient.apiService.getGoals(
                            token = token,
                            page = 1,
                            pageSize = 50
                        )
                    }.getOrNull()
                }

                val categoriesResp = categoriesDeferred.await()
                if (categoriesResp?.isSuccessful == true && categoriesResp.body() != null) {
                    categoriesMap = categoriesResp.body()!!.associate { it.id to it.name }
                }

                val activeItems = mutableListOf<FocusTaskItem>()
                val allLookupItems = mutableListOf<FocusTaskItem>()

                val tasksResp = tasksDeferred.await()
                if (tasksResp?.isSuccessful == true && tasksResp.body() != null) {
                    tasksResp.body()!!.items.forEach { task ->
                        val mapped = FocusTaskItem(
                            id = task.id,
                            title = task.title,
                            category = categoriesMap[task.categoryId] ?: "Завдання",
                            accentHex = accentForCategory(task.categoryId, isGoal = false),
                            isGoal = false,
                            categoryId = task.categoryId
                        )
                        allLookupItems += mapped

                        val isDone = isCompletedStatus(
                            status = task.status,
                            progress = task.progress,
                            completedAtUtc = task.completedAtUtc
                        )
                        if (!isDone) {
                            activeItems += mapped
                        }
                    }
                } else if (tasksResp != null) {
                    Log.e("FOCUS_API", "getTasks error: ${tasksResp.code()} ${tasksResp.errorBody()?.string()}")
                }

                val goalsResp = goalsDeferred.await()
                if (goalsResp?.isSuccessful == true && goalsResp.body() != null) {
                    goalsResp.body()!!.items.forEach { goal ->
                        val mapped = FocusTaskItem(
                            id = goal.id,
                            title = goal.title,
                            category = categoriesMap[goal.categoryId] ?: "Ціль",
                            accentHex = accentForCategory(goal.categoryId, isGoal = true),
                            isGoal = true,
                            categoryId = goal.categoryId
                        )
                        allLookupItems += mapped

                        val isDone = isCompletedStatus(
                            status = goal.status,
                            progress = goal.progress,
                            completedAtUtc = goal.completedAtUtc
                        )
                        if (!isDone) {
                            activeItems += mapped
                        }
                    }
                } else if (goalsResp != null) {
                    Log.e("FOCUS_API", "getGoals error: ${goalsResp.code()} ${goalsResp.errorBody()?.string()}")
                }

                historyLookupItems = allLookupItems

                _uiState.update { state ->
                    val currentValid = state.selectedTaskId != null && activeItems.any { it.id == state.selectedTaskId }
                    state.copy(
                        tasks = activeItems,
                        selectedTaskId = if (currentValid) state.selectedTaskId else null
                    )
                }
            } catch (e: Exception) {
                Log.e("FOCUS_API", "loadTasksAndGoals exception", e)
            } finally {
                loadHistory()
            }
        }
    }

    private fun accentForCategory(categoryId: Int, isGoal: Boolean): Long = when {
        isGoal && categoryId % 3 == 0 -> 0xFFE38A78
        isGoal -> 0xFFB06CF5
        categoryId % 3 == 1 -> 0xFFE0675A
        categoryId % 3 == 2 -> 0xFF669DFF
        else -> 0xFF9FD67A
    }

    fun loadHistory(page: Int = 1, pageSize: Int = 20) {
        val token = authHeader ?: return
        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null) }
            try {
                val response = RetrofitClient.apiService.getFocusSessions(
                    token = token,
                    page = page,
                    pageSize = pageSize
                )
                if (response.isSuccessful && response.body() != null) {
                    val lookup = historyLookupItems.ifEmpty { _uiState.value.tasks }
                    val mapped = response.body()!!.items.map { it.toHistoryRecord(lookup) }
                    _uiState.update {
                        it.copy(
                            isLoading = false,
                            history = mapped
                        )
                    }
                } else {
                    Log.e("FOCUS_API", "loadHistory error: ${response.code()} ${response.errorBody()?.string()}")
                    _uiState.update {
                        it.copy(isLoading = false, errorMessage = "Не вдалося завантажити історію (${response.code()})")
                    }
                }
            } catch (e: Exception) {
                Log.e("FOCUS_API", "loadHistory exception", e)
                _uiState.update {
                    it.copy(isLoading = false, errorMessage = "Помилка мережі: ${e.localizedMessage}")
                }
            }
        }
    }

    fun startOrResume() {
        val current = _uiState.value
        if (current.isRunning && !current.isPaused) return

        val token = authHeader
        if (token == null) {
            _uiState.update { it.copy(errorMessage = "Спочатку увійдіть в акаунт") }
            return
        }

        if (current.isPaused && current.activeSessionId != null) {
            viewModelScope.launch {
                try {
                    val response = RetrofitClient.apiService.resumeFocusSession(
                        token = token,
                        id = current.activeSessionId
                    )
                    if (response.isSuccessful) {
                        _uiState.update {
                            it.copy(
                                isRunning = true,
                                isPaused = false,
                                isTaskDropdownOpen = false,
                                showEarlyFinishDialog = false,
                                errorMessage = null
                            )
                        }
                        startLocalTicker()
                    } else {
                        Log.e("FOCUS_API", "resume error: ${response.code()}")
                        _uiState.update { it.copy(errorMessage = "Не вдалося відновити сесію") }
                    }
                } catch (e: Exception) {
                    _uiState.update { it.copy(errorMessage = "Помилка мережі: ${e.localizedMessage}") }
                }
            }
            return
        }

        val selected = current.selectedTask

        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true, errorMessage = null) }
            try {
                val response = if (selected == null) {
                    RetrofitClient.apiService.startStandaloneFocusSession(token = token)
                } else {
                    val request = if (selected.isGoal) {
                        StartFocusSessionRequest(taskId = null, goalId = selected.id)
                    } else {
                        StartFocusSessionRequest(taskId = selected.id, goalId = null)
                    }
                    RetrofitClient.apiService.startFocusSession(token = token, request = request)
                }

                if (response.isSuccessful && response.body() != null) {
                    val sessionId = response.body()!!.resolvedId
                    Log.d("FOCUS_API", "Started session: $sessionId")
                    _uiState.update {
                        it.copy(
                            isLoading = false,
                            activeSessionId = sessionId.ifBlank { null },
                            isRunning = true,
                            isPaused = false,
                            isTaskDropdownOpen = false,
                            showEarlyFinishDialog = false
                        )
                    }
                    startLocalTicker()
                } else {
                    Log.e("FOCUS_API", "start error: ${response.code()} ${response.errorBody()?.string()}")
                    _uiState.update {
                        it.copy(isLoading = false, errorMessage = "Не вдалося почати сесію (${response.code()})")
                    }
                }
            } catch (e: Exception) {
                Log.e("FOCUS_API", "start exception", e)
                _uiState.update {
                    it.copy(isLoading = false, errorMessage = "Помилка мережі: ${e.localizedMessage}")
                }
            }
        }
    }

    private fun startLocalTicker() {
        timerJob?.cancel()
        timerJob = viewModelScope.launch {
            while (_uiState.value.remainingSeconds > 0 &&
                _uiState.value.isRunning &&
                !_uiState.value.isPaused
            ) {
                delay(1_000L)
                _uiState.update { state ->
                    val next = (state.remainingSeconds - 1).coerceAtLeast(0)
                    state.copy(remainingSeconds = next)
                }
            }

            if (_uiState.value.remainingSeconds == 0 && _uiState.value.isRunning) {
                finishSessionOnServer()
            }
        }
    }

    fun pause() {
        timerJob?.cancel()
        val state = _uiState.value
        val token = authHeader
        val sessionId = state.activeSessionId

        _uiState.update { it.copy(isRunning = true, isPaused = true) }

        if (token != null && !sessionId.isNullOrBlank()) {
            viewModelScope.launch {
                try {
                    val response = RetrofitClient.apiService.pauseFocusSession(token = token, id = sessionId)
                    if (!response.isSuccessful) {
                        Log.e("FOCUS_API", "pause error: ${response.code()}")
                    }
                } catch (e: Exception) {
                    Log.e("FOCUS_API", "pause exception", e)
                }
            }
        }
    }

    fun requestEarlyFinish() {
        pause()
        _uiState.update { it.copy(showEarlyFinishDialog = true) }
    }

    fun dismissEarlyFinishDialog() {
        _uiState.update { it.copy(showEarlyFinishDialog = false) }
    }

    fun confirmEarlyFinish() {
        val sessionId = _uiState.value.activeSessionId
        if (!sessionId.isNullOrBlank()) {
            markSessionEarlyFinished(sessionId)
        }
        finishSessionOnServer(isEarlyFinish = true)
    }

    private fun finishSessionOnServer(isEarlyFinish: Boolean = false) {
        timerJob?.cancel()
        val state = _uiState.value
        val token = authHeader
        val sessionId = state.activeSessionId

        if (token.isNullOrBlank() || sessionId.isNullOrBlank()) {
            _uiState.update {
                it.copy(
                    isRunning = false,
                    isPaused = false,
                    showEarlyFinishDialog = false,
                    remainingSeconds = it.selectedDurationMinutes * 60,
                    activeSessionId = null
                )
            }
            return
        }

        viewModelScope.launch {
            _uiState.update { it.copy(isLoading = true) }
            try {
                val response = RetrofitClient.apiService.finishFocusSession(token = token, id = sessionId)
                if (response.isSuccessful) {
                    Log.d("FOCUS_API", "Finished session: $sessionId")
                } else {
                    Log.e("FOCUS_API", "finish error: ${response.code()} ${response.errorBody()?.string()}")
                }
            } catch (e: Exception) {
                Log.e("FOCUS_API", "finish exception", e)
            } finally {
                _uiState.update {
                    it.copy(
                        isLoading = false,
                        isRunning = false,
                        isPaused = false,
                        showEarlyFinishDialog = false,
                        remainingSeconds = it.selectedDurationMinutes * 60,
                        activeSessionId = null
                    )
                }
                loadHistory()
            }
        }
    }

    private fun FocusSessionDto.toHistoryRecord(tasks: List<FocusTaskItem>): FocusHistoryRecord {
        val linked = tasks.firstOrNull {
            (!taskId.isNullOrBlank() && !it.isGoal && it.id == taskId) ||
                    (!goalId.isNullOrBlank() && it.isGoal && it.id == goalId)
        }
        val isUnlinked = taskId.isNullOrBlank() && goalId.isNullOrBlank()
        val duration = durationMinutes
            ?: plannedMinutes
            ?: ((elapsedSeconds ?: 0) / 60).coerceAtLeast(1)

        val rawDate = startedAtUtc ?: finishedAtUtc ?: createdAtUtc ?: ""
        val formattedDate = if (rawDate.length >= 16) {
            rawDate.take(10) + " · " + rawDate.substring(11, 16)
        } else {
            rawDate.ifBlank { "Нещодавно" }
        }

        val isMarkedEarly = earlyFinishedIds.contains(resolvedId)
        val apiCompleted = status.equals("Completed", ignoreCase = true) ||
                status.equals("Finished", ignoreCase = true)

        val finalStatus = if (apiCompleted && !isMarkedEarly) {
            SessionStatus.COMPLETED
        } else {
            SessionStatus.EARLY_FINISHED
        }
        val finalXp = if (finalStatus == SessionStatus.COMPLETED && !isUnlinked) 1 else 0

        return FocusHistoryRecord(
            id = resolvedId.ifBlank { "srv_${System.currentTimeMillis()}" },
            timestampLabel = formattedDate,
            title = linked?.title ?: if (isUnlinked) "Без прив’язки" else "Фокус-сесія",
            subtitle = when {
                linked != null && linked.isGoal -> "Ціль · ${linked.category}"
                linked != null -> "Завдання · ${linked.category}"
                else -> "Самостійна сесія"
            },
            durationMinutes = duration,
            xpEarned = finalXp,
            status = finalStatus,
            accentHex = linked?.accentHex ?: 0xFF6F679A,
            isUnlinked = isUnlinked
        )
    }

    private fun isCompletedStatus(
        status: String?,
        progress: Int,
        completedAtUtc: String?
    ): Boolean {
        val normalized = status?.trim()?.lowercase().orEmpty()
        return normalized in setOf(
            "completed",
            "done",
            "finished",
            "cancelled",
            "canceled",
            "archived",
            "виконано",
            "завершено",
            "2",
            "3"
        ) || progress >= 100 || !completedAtUtc.isNullOrBlank()
    }
}