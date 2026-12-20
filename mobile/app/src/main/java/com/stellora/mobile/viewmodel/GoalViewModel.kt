package com.stellora.mobile.viewmodel

import android.content.Context
import android.util.Log
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.stellora.mobile.data.TokenManager
import com.stellora.mobile.data.model.CreateGoalRequest
import com.stellora.mobile.data.model.CreateTaskRequest
import com.stellora.mobile.data.model.GoalItem
import com.stellora.mobile.data.model.GoalTaskItem
import com.stellora.mobile.data.model.TaskApiDto
import com.stellora.mobile.data.model.UpdateGoalRequest
import com.stellora.mobile.data.model.UpdateTaskRequest
import com.stellora.mobile.data.model.UpdateTaskStatusRequest
import com.stellora.mobile.data.remote.RetrofitClient
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Locale
import java.util.TimeZone

class GoalViewModel : ViewModel() {

    val goals = mutableStateListOf<GoalItem>()

    var selectedGoalId by mutableStateOf<String?>(null)
    var isLoading by mutableStateOf(false)
    var errorMessage by mutableStateOf<String?>(null)

    private val categoriesMap = mutableMapOf<Int, String>()

    val currentGoal: GoalItem?
        get() = goals.find { it.id == selectedGoalId } ?: goals.firstOrNull()

    fun selectGoal(goalId: String) {
        selectedGoalId = goalId
    }

    private fun getBearerToken(context: Context): String? {
        val token = TokenManager(context).getToken()
        return if (!token.isNullOrBlank()) "Bearer $token" else null
    }

    private fun mapStatusToUkrainian(rawStatus: String?): String {
        return when (rawStatus?.trim()?.lowercase()) {
            "completed", "done", "2" -> "Виконано"
            "cancelled", "canceled", "3" -> "Скасовано"
            else -> "У процесі"
        }
    }

    private fun mapStatusToApiInt(uiStatus: String): Int {
        return when (uiStatus) {
            "Виконано" -> 2
            "Скасовано" -> 3
            else -> 1
        }
    }

    private fun formatDeadlineForUi(rawIso: String?): String {
        if (rawIso.isNullOrBlank()) return "Без дедлайну"
        return try {
            val clean = rawIso.substringBefore("T")
            val parts = clean.split("-")
            if (parts.size == 3) "${parts[2]}.${parts[1]}.${parts[0]}" else rawIso
        } catch (_: Exception) {
            rawIso
        }
    }

    private fun formatTaskDateTimeForApi(dateStr: String, timeStr: String, fallbackIso: String?): String? {
        val trimmedDate = dateStr.trim()
        if (trimmedDate.isBlank()) return fallbackIso
        if (trimmedDate.contains("T")) return trimmedDate

        return try {
            val parts = trimmedDate.split(".")
            if (parts.size == 3) {
                val day = parts[0].padStart(2, '0')
                val month = parts[1].padStart(2, '0')
                val year = parts[2]
                val cleanTime = if (timeStr.contains(":")) timeStr.trim() else "18:00"
                val formattedTime = if (cleanTime.length == 5) "$cleanTime:00" else cleanTime

                val inputFormat = SimpleDateFormat("dd.MM.yyyy HH:mm:ss", Locale.getDefault())
                val parsedDate = inputFormat.parse("$day.$month.$year $formattedTime")

                val minFutureTime = System.currentTimeMillis() + 5 * 60 * 1000L
                val targetMillis = if (parsedDate != null && parsedDate.time > minFutureTime) {
                    parsedDate.time
                } else {
                    System.currentTimeMillis() + 60 * 60 * 1000L
                }

                val isoFormat = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US).apply {
                    timeZone = TimeZone.getTimeZone("UTC")
                }
                isoFormat.format(java.util.Date(targetMillis))
            } else {
                fallbackIso
            }
        } catch (_: Exception) {
            fallbackIso
        }
    }

    private fun formatDeadlineForApi(input: String?, fallbackIso: String?): String? {
        val trimmed = input?.trim().orEmpty()
        if (trimmed.isBlank() || trimmed == "Без дедлайну") return fallbackIso
        if (trimmed.contains("T")) return trimmed

        return try {
            val parts = trimmed.split(".")
            if (parts.size == 3) {
                val day = parts[0].padStart(2, '0')
                val month = parts[1].padStart(2, '0')
                val year = parts[2]
                "$year-$month-${day}T18:00:00.000Z"
            } else {
                val parser = SimpleDateFormat("dd.MM.yyyy", Locale.getDefault())
                val date = parser.parse(trimmed)
                if (date != null) {
                    val out = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss.SSS'Z'", Locale.US).apply {
                        timeZone = TimeZone.getTimeZone("UTC")
                    }
                    out.format(date)
                } else fallbackIso
            }
        } catch (_: Exception) {
            fallbackIso
        }
    }

    private fun TaskApiDto.toGoalTaskItem(): GoalTaskItem {
        val uiDate = formatDeadlineForUi(deadlineUtc)
        val uiTime = try {
            deadlineUtc?.substringAfter("T")?.take(5) ?: "12:00"
        } catch (_: Exception) {
            "12:00"
        }
        val completed = status.equals("Completed", ignoreCase = true) ||
                status.equals("Done", ignoreCase = true) ||
                status == "2"

        return GoalTaskItem(
            id = id,
            title = title,
            description = description.orEmpty(),
            date = if (uiDate == "Без дедлайну") "" else uiDate,
            time = uiTime,
            isCompleted = completed
        )
    }

    fun loadGoals(context: Context, page: Int = 1, pageSize: Int = 20) {
        val bearer = getBearerToken(context)
        if (bearer == null) {
            errorMessage = "Не знайдено токен авторизації. Увійдіть в акаунт повторно."
            return
        }

        isLoading = true
        errorMessage = null

        viewModelScope.launch {
            try {
                if (categoriesMap.isEmpty()) {
                    val catResponse = RetrofitClient.apiService.getCategories(bearer)
                    if (catResponse.isSuccessful) {
                        catResponse.body()?.forEach { cat ->
                            categoriesMap[cat.id] = cat.name
                        }
                    }
                }

                val response = RetrofitClient.apiService.getGoals(
                    token = bearer,
                    page = page,
                    pageSize = pageSize
                )

                if (response.isSuccessful && response.body() != null) {
                    val mappedGoals = mutableListOf<GoalItem>()

                    for (dto in response.body()!!.items) {
                        val catName = categoriesMap[dto.categoryId] ?: "Категорія #${dto.categoryId}"

                        val tasksForGoal = try {
                            val tasksResp = RetrofitClient.apiService.getTasks(
                                token = bearer,
                                goalId = dto.id,
                                page = 1,
                                pageSize = 50
                            )
                            if (tasksResp.isSuccessful && tasksResp.body() != null) {
                                tasksResp.body()!!.items.map { it.toGoalTaskItem() }
                            } else {
                                emptyList()
                            }
                        } catch (_: Exception) {
                            emptyList()
                        }

                        val computedStatus = when {
                            tasksForGoal.isNotEmpty() && tasksForGoal.all { it.isCompleted } -> "Виконано"
                            else -> mapStatusToUkrainian(dto.status)
                        }

                        mappedGoals.add(
                            dto.toGoalItem(categoryName = catName).copy(
                                status = computedStatus,
                                deadline = formatDeadlineForUi(dto.deadlineUtc),
                                tasks = tasksForGoal
                            )
                        )
                    }

                    goals.clear()
                    goals.addAll(mappedGoals)
                    if (selectedGoalId == null && goals.isNotEmpty()) {
                        selectedGoalId = goals.first().id
                    }
                } else {
                    errorMessage = "Не вдалося завантажити цілі (код ${response.code()})"
                }
            } catch (e: Exception) {
                errorMessage = "Помилка мережі: ${e.localizedMessage ?: "невідома помилка"}"
            } finally {
                isLoading = false
            }
        }
    }

    fun createGoal(
        context: Context,
        title: String,
        description: String,
        categoryId: Int,
        deadlineUtc: String?,
        onSuccess: () -> Unit = {}
    ) {
        if (title.isBlank()) {
            errorMessage = "Введіть назву цілі"
            return
        }
        val bearer = getBearerToken(context)
        if (bearer == null) {
            errorMessage = "Не знайдено токен авторизації"
            return
        }

        val apiDeadline = formatDeadlineForApi(deadlineUtc, null)
        isLoading = true
        viewModelScope.launch {
            try {
                val request = CreateGoalRequest(
                    title = title.trim(),
                    description = description.trim(),
                    categoryId = categoryId,
                    deadlineUtc = apiDeadline
                )
                val response = RetrofitClient.apiService.createGoal(bearer, request)
                isLoading = false

                if (response.isSuccessful && response.body() != null) {
                    val dto = response.body()!!
                    val catName = categoriesMap[dto.categoryId] ?: "Категорія #${dto.categoryId}"
                    val created = dto.toGoalItem(categoryName = catName).copy(
                        status = mapStatusToUkrainian(dto.status),
                        deadline = formatDeadlineForUi(dto.deadlineUtc)
                    )
                    goals.add(0, created)
                    selectedGoalId = created.id
                    onSuccess()
                } else {
                    val errBody = response.errorBody()?.string()
                    Log.e("GoalViewModel", "createGoal failed ${response.code()}: $errBody")
                    errorMessage = "Не вдалося створити ціль (код ${response.code()})"
                }
            } catch (e: Exception) {
                isLoading = false
                errorMessage = "Помилка мережі: ${e.localizedMessage ?: "невідома помилка"}"
            }
        }
    }

    fun updateGoal(
        goalId: String,
        title: String,
        description: String,
        deadline: String,
        context: Context? = null
    ) {
        if (title.isBlank()) {
            errorMessage = "Назва цілі має бути заповнена"
            return
        }
        val goalIndex = goals.indexOfFirst { it.id == goalId }
        if (goalIndex == -1) return

        val goal = goals[goalIndex]
        val apiDeadline = formatDeadlineForApi(deadline, goal.deadlineUtc)
        val uiDeadline = formatDeadlineForUi(apiDeadline)

        val updatedLocal = goal.copy(
            title = title.trim(),
            description = description.trim(),
            deadline = uiDeadline,
            deadlineUtc = apiDeadline
        )
        goals[goalIndex] = updatedLocal

        val bearer = context?.let { getBearerToken(it) } ?: return

        viewModelScope.launch {
            try {
                val hasLinkedTasks = goal.tasks.isNotEmpty()
                val request = UpdateGoalRequest(
                    title = updatedLocal.title,
                    description = updatedLocal.description,
                    categoryId = updatedLocal.categoryId,
                    deadlineUtc = updatedLocal.deadlineUtc,
                    status = if (hasLinkedTasks) null else mapStatusToApiInt(goal.status),
                    progress = if (hasLinkedTasks) null else goal.progressPercent
                )
                val response = RetrofitClient.apiService.updateGoal(bearer, goalId, request)
                if (!response.isSuccessful) {
                    val errBody = response.errorBody()?.string()
                    Log.e("GoalViewModel", "updateGoal failed ${response.code()}: $errBody")
                    errorMessage = "Не вдалося оновити ціль на сервері (код ${response.code()})"
                } else {
                    loadGoals(context)
                }
            } catch (e: Exception) {
                errorMessage = "Помилка мережі: ${e.localizedMessage ?: "невідома помилка"}"
            }
        }
    }

    fun deleteGoal(goalId: String, context: Context? = null) {
        goals.removeAll { it.id == goalId }
        if (selectedGoalId == goalId) {
            selectedGoalId = goals.firstOrNull()?.id
        }

        val bearer = context?.let { getBearerToken(it) } ?: return
        viewModelScope.launch {
            try {
                val response = RetrofitClient.apiService.deleteGoal(bearer, goalId)
                if (!response.isSuccessful) {
                    errorMessage = "Не вдалося видалити ціль (код ${response.code()})"
                }
            } catch (e: Exception) {
                errorMessage = "Помилка мережі: ${e.localizedMessage ?: "невідома помилка"}"
            }
        }
    }

    fun toggleTaskCompletion(goalId: String, taskId: String, context: Context? = null) {
        val goalIndex = goals.indexOfFirst { it.id == goalId }
        if (goalIndex == -1) return

        val goal = goals[goalIndex]
        val targetTask = goal.tasks.find { it.id == taskId } ?: return
        val nextCompleted = !targetTask.isCompleted

        val updatedTasks = goal.tasks.map { task ->
            if (task.id == taskId) task.copy(isCompleted = nextCompleted) else task
        }
        val newStatus = if (updatedTasks.isNotEmpty() && updatedTasks.all { it.isCompleted }) {
            "Виконано"
        } else {
            "У процесі"
        }
        val updatedGoal = goal.copy(tasks = updatedTasks, status = newStatus)
        goals[goalIndex] = updatedGoal
        syncGoalProgress(updatedGoal, context)

        val bearer = context?.let { getBearerToken(it) } ?: return
        viewModelScope.launch {
            try {
                val statusStr = if (nextCompleted) "Completed" else "Scheduled"
                val response = RetrofitClient.apiService.updateTaskStatus(
                    token = bearer,
                    id = taskId,
                    request = UpdateTaskStatusRequest(status = statusStr)
                )
                if (!response.isSuccessful) {
                    val errBody = response.errorBody()?.string()
                    Log.e("GoalViewModel", "updateTaskStatus failed ${response.code()}: $errBody")
                    errorMessage = "Не вдалося оновити статус завдання (код ${response.code()})"
                }
            } catch (e: Exception) {
                errorMessage = "Помилка мережі: ${e.localizedMessage ?: "невідома помилка"}"
            }
        }
    }

    fun addTaskToGoal(
        goalId: String,
        title: String,
        description: String,
        date: String,
        time: String,
        isCompleted: Boolean = false,
        context: Context? = null
    ) {
        if (title.isBlank()) {
            errorMessage = "Не вдалося створити чи відредагувати завдання"
            return
        }
        val goalIndex = goals.indexOfFirst { it.id == goalId }
        if (goalIndex == -1) return

        val goal = goals[goalIndex]
        val bearer = context?.let { getBearerToken(it) }
        if (bearer == null) {
            errorMessage = "Не знайдено токен авторизації"
            return
        }

        viewModelScope.launch {
            try {
                val apiDeadline = formatTaskDateTimeForApi(date, time, goal.deadlineUtc)
                val response = RetrofitClient.apiService.createTask(
                    token = bearer,
                    request = CreateTaskRequest(
                        title = title.trim(),
                        description = description.trim(),
                        categoryId = goal.categoryId,
                        goalId = goalId,
                        deadlineUtc = apiDeadline
                    )
                )

                if (response.isSuccessful && response.body() != null) {
                    val createdDto = response.body()!!
                    if (isCompleted) {
                        RetrofitClient.apiService.updateTaskStatus(
                            token = bearer,
                            id = createdDto.id,
                            request = UpdateTaskStatusRequest(status = "Completed")
                        )
                    }

                    val currentIndex = goals.indexOfFirst { it.id == goalId }
                    if (currentIndex != -1) {
                        val currentGoal = goals[currentIndex]
                        val createdItem = createdDto.toGoalTaskItem().copy(isCompleted = isCompleted)
                        val updatedTasks = currentGoal.tasks + createdItem
                        val newStatus = if (updatedTasks.isNotEmpty() && updatedTasks.all { it.isCompleted }) {
                            "Виконано"
                        } else {
                            "У процесі"
                        }
                        val updatedGoal = currentGoal.copy(tasks = updatedTasks, status = newStatus)
                        goals[currentIndex] = updatedGoal
                        syncGoalProgress(updatedGoal, context)
                    }
                } else {
                    val errBody = response.errorBody()?.string()
                    Log.e("GoalViewModel", "createTask failed ${response.code()}: $errBody")
                    errorMessage = "Не вдалося створити завдання (код ${response.code()})"
                }
            } catch (e: Exception) {
                errorMessage = "Помилка мережі: ${e.localizedMessage ?: "невідома помилка"}"
            }
        }
    }

    fun updateGoalTask(
        goalId: String,
        taskId: String,
        title: String,
        description: String,
        date: String,
        time: String,
        isCompleted: Boolean? = null,
        context: Context? = null
    ) {
        if (title.isBlank()) {
            errorMessage = "Не вдалося створити чи відредагувати завдання"
            return
        }
        val goalIndex = goals.indexOfFirst { it.id == goalId }
        if (goalIndex == -1) return

        val goal = goals[goalIndex]
        val existingTask = goal.tasks.find { it.id == taskId }
        val finalCompleted = isCompleted ?: existingTask?.isCompleted ?: false

        val updatedTasksLocal = goal.tasks.map { task ->
            if (task.id == taskId) {
                task.copy(
                    title = title.trim(),
                    description = description.trim(),
                    date = date,
                    time = time,
                    isCompleted = finalCompleted
                )
            } else task
        }
        val newStatusLocal = if (updatedTasksLocal.isNotEmpty() && updatedTasksLocal.all { it.isCompleted }) {
            "Виконано"
        } else {
            "У процесі"
        }
        val updatedGoalLocal = goal.copy(tasks = updatedTasksLocal, status = newStatusLocal)
        goals[goalIndex] = updatedGoalLocal
        syncGoalProgress(updatedGoalLocal, context)

        val bearer = context?.let { getBearerToken(it) } ?: return
        viewModelScope.launch {
            try {
                val apiDeadline = formatTaskDateTimeForApi(date, time, goal.deadlineUtc)
                val response = RetrofitClient.apiService.updateTask(
                    token = bearer,
                    id = taskId,
                    request = UpdateTaskRequest(
                        title = title.trim(),
                        description = description.trim(),
                        categoryId = goal.categoryId,
                        goalId = goalId,
                        deadlineUtc = apiDeadline
                    )
                )

                if (response.isSuccessful) {
                    val statusStr = if (finalCompleted) "Completed" else "Scheduled"
                    RetrofitClient.apiService.updateTaskStatus(
                        token = bearer,
                        id = taskId,
                        request = UpdateTaskStatusRequest(status = statusStr)
                    )
                } else {
                    val errBody = response.errorBody()?.string()
                    Log.e("GoalViewModel", "updateTask failed ${response.code()}: $errBody")
                    errorMessage = "Не вдалося оновити завдання (код ${response.code()})"
                }
            } catch (e: Exception) {
                errorMessage = "Помилка мережі: ${e.localizedMessage ?: "невідома помилка"}"
            }
        }
    }

    fun deleteGoalTask(goalId: String, taskId: String, context: Context? = null) {
        val goalIndex = goals.indexOfFirst { it.id == goalId }
        if (goalIndex == -1) return

        val goal = goals[goalIndex]
        val updatedTasks = goal.tasks.filterNot { it.id == taskId }
        val newStatus = if (updatedTasks.isNotEmpty() && updatedTasks.all { it.isCompleted }) {
            "Виконано"
        } else {
            "У процесі"
        }
        val updatedGoal = goal.copy(tasks = updatedTasks, status = newStatus)
        goals[goalIndex] = updatedGoal
        syncGoalProgress(updatedGoal, context)

        val bearer = context?.let { getBearerToken(it) } ?: return
        viewModelScope.launch {
            try {
                val response = RetrofitClient.apiService.deleteTask(bearer, taskId)
                if (!response.isSuccessful) {
                    val errBody = response.errorBody()?.string()
                    Log.e("GoalViewModel", "deleteTask failed ${response.code()}: $errBody")
                    errorMessage = "Не вдалося видалити завдання (код ${response.code()})"
                }
            } catch (e: Exception) {
                errorMessage = "Помилка мережі: ${e.localizedMessage ?: "невідома помилка"}"
            }
        }
    }

    private fun syncGoalProgress(goal: GoalItem, context: Context?) {

    }
}