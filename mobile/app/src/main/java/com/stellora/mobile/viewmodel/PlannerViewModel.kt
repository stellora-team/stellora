package com.stellora.mobile.viewmodel

import android.content.Context
import android.util.Log
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.stellora.mobile.data.TokenManager
import com.stellora.mobile.data.model.CategoryResponse
import com.stellora.mobile.data.model.CreateTaskRequest
import com.stellora.mobile.data.model.TaskApiDto
import com.stellora.mobile.data.model.UpdateTaskRequest
import com.stellora.mobile.data.model.UpdateTaskStatusRequest
import com.stellora.mobile.data.remote.RetrofitClient
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Locale
import java.util.TimeZone

data class TaskItem(
    val id: String,
    val title: String,
    val category: String,
    val time: String,
    val isDone: Boolean,
    val year: Int,
    val month: Int,
    val day: Int
)

data class CalendarDay(
    val dayNum: Int,
    val month: Int,
    val year: Int,
    val isCurrentMonth: Boolean
)

class PlannerViewModel : ViewModel() {

    var categories by mutableStateOf<List<CategoryResponse>>(emptyList())
        private set

    var selectedCategoryId by mutableStateOf(1)
        private set

    private val apiService = RetrofitClient.apiService
    private val taskTimeCache = mutableMapOf<String, String>()

    private fun getAuthToken(context: Context): String? {
        val token = TokenManager(context).getToken()
        Log.d(
            "PlannerViewModel",
            "Token retrieved: ${if (token.isNullOrBlank()) "ПУСТИЙ АБО NULL" else "Є ТОКЕН (довжина: ${token.length})"}"
        )
        return if (!token.isNullOrBlank()) "Bearer $token" else null
    }

    private val todayCalendar = Calendar.getInstance()
    private var currentYear = todayCalendar.get(Calendar.YEAR)
    private var currentMonth = todayCalendar.get(Calendar.MONTH)

    var currentMonthYear by mutableStateOf("")
        private set

    var selectedDay by mutableStateOf<Int?>(todayCalendar.get(Calendar.DAY_OF_MONTH))
        private set

    var selectedMonth by mutableStateOf<Int?>(todayCalendar.get(Calendar.MONTH))
        private set

    var selectedTab by mutableStateOf("Усі")
        private set

    var isLoading by mutableStateOf(false)
        private set

    var errorMessage by mutableStateOf<String?>(null)
        private set

    var allTasks by mutableStateOf(listOf<TaskItem>())
        private set

    init {
        updateMonthYearString()
    }

    fun loadCategories(context: Context) {
        viewModelScope.launch {
            try {
                val authHeader = getAuthToken(context) ?: return@launch
                val response = apiService.getCategories(authHeader)
                if (response.isSuccessful && response.body() != null) {
                    categories = response.body()!!
                    if (categories.isNotEmpty() && !categories.any { it.id == selectedCategoryId }) {
                        selectedCategoryId = categories.first().id
                    }
                    allTasks = allTasks.map { task ->
                        val catId = categories.find { it.name == task.category }?.id
                        val resolvedName = if (catId != null) task.category else categories.firstOrNull()?.name ?: task.category
                        task.copy(category = resolvedName)
                    }
                } else {
                    Log.e("PlannerViewModel", "Помилка категорій: ${response.code()}")
                }
            } catch (e: Exception) {
                Log.e("PlannerViewModel", "Виняток категорій: ${e.localizedMessage}", e)
            }
        }
    }

    fun selectCategory(categoryId: Int) {
        selectedCategoryId = categoryId
    }

    private fun updateMonthYearString() {
        val monthsNames = arrayOf(
            "Січень", "Лютий", "Березень", "Квітень", "Травень", "Червень",
            "Липень", "Серпень", "Вересень", "Жовтень", "Листопад", "Грудень"
        )
        currentMonthYear = "${monthsNames[currentMonth]} $currentYear"
    }

    fun loadCalendarData(context: Context) {
        loadTasks(context)
    }

    fun loadTasks(context: Context) {
        viewModelScope.launch {
            isLoading = true
            errorMessage = null
            try {
                val authHeader = getAuthToken(context) ?: return@launch
                val response = apiService.getTasks(
                    token = authHeader,
                    page = 1,
                    pageSize = 100
                )
                if (response.isSuccessful && response.body() != null) {
                    val items = response.body()!!.items
                    allTasks = items.map { dto -> dto.toTaskItem() }
                    Log.d("PlannerViewModel", "Завантажено задач: ${allTasks.size}")
                } else {
                    errorMessage = "Помилка завантаження задач: ${response.code()}"
                }
            } catch (e: Exception) {
                Log.e("PlannerViewModel", "Помилка мережі у loadTasks: ${e.localizedMessage}", e)
                errorMessage = "Помилка мережі: ${e.localizedMessage}"
            } finally {
                isLoading = false
            }
        }
    }

    private fun TaskApiDto.toTaskItem(): TaskItem {
        val cal = parseIsoToLocalCalendar(deadlineUtc ?: createdAtUtc)
        val year = cal.get(Calendar.YEAR)
        val month = cal.get(Calendar.MONTH)
        val day = cal.get(Calendar.DAY_OF_MONTH)

        val cachedTime = taskTimeCache[id]
        val parsedTime = String.format(
            "%02d:%02d",
            cal.get(Calendar.HOUR_OF_DAY),
            cal.get(Calendar.MINUTE)
        )
        val time = cachedTime ?: extractTimeFromDescription(description) ?: parsedTime

        val catName = categories.find { it.id == categoryId }?.name ?: "Загальна"
        val isDone = status.equals("Completed", ignoreCase = true) ||
                status.equals("Done", ignoreCase = true) ||
                status.equals("Виконано", ignoreCase = true) ||
                progress >= 100

        return TaskItem(
            id = id,
            title = title,
            category = catName,
            time = time,
            isDone = isDone,
            year = year,
            month = month,
            day = day
        )
    }

    private fun extractTimeFromDescription(description: String?): String? {
        if (description.isNullOrBlank()) return null
        val match = Regex("""\b([01]\d|2[0-3]):[0-5]\d\b""").find(description)
        return match?.value
    }

    private fun parseIsoToLocalCalendar(iso: String?): Calendar {
        val cal = Calendar.getInstance()
        if (iso.isNullOrBlank()) return cal

        val patterns = listOf(
            "yyyy-MM-dd'T'HH:mm:ss.SSSSSSS'Z'",
            "yyyy-MM-dd'T'HH:mm:ss.SSS'Z'",
            "yyyy-MM-dd'T'HH:mm:ss'Z'",
            "yyyy-MM-dd'T'HH:mm:ssXXX"
        )
        for (pattern in patterns) {
            try {
                val sdf = SimpleDateFormat(pattern, Locale.US).apply {
                    timeZone = TimeZone.getTimeZone("UTC")
                }
                val date = sdf.parse(iso)
                if (date != null) {
                    cal.time = date
                    return cal
                }
            } catch (_: Exception) { }
        }
        return cal
    }

    private fun toDeadlineUtc(day: Int, month: Int, year: Int, time: String): String {
        val parts = time.split(':')
        val hour = parts.getOrNull(0)?.toIntOrNull() ?: 12
        val minute = parts.getOrNull(1)?.toIntOrNull() ?: 0

        val localCal = Calendar.getInstance().apply {
            set(Calendar.YEAR, year)
            set(Calendar.MONTH, month)
            set(Calendar.DAY_OF_MONTH, day)
            set(Calendar.HOUR_OF_DAY, hour)
            set(Calendar.MINUTE, minute)
            set(Calendar.SECOND, 0)
            set(Calendar.MILLISECOND, 0)
        }
        val sdf = SimpleDateFormat("yyyy-MM-dd'T'HH:mm:ss'Z'", Locale.US).apply {
            timeZone = TimeZone.getTimeZone("UTC")
        }
        return sdf.format(localCal.time)
    }

    fun getCalendarDays(): List<CalendarDay> {
        val daysList = mutableListOf<CalendarDay>()
        val tempCal = Calendar.getInstance().apply { set(currentYear, currentMonth, 1) }

        val firstDayOfWeek = tempCal.get(Calendar.DAY_OF_WEEK)
        val startOffset = (firstDayOfWeek + 5) % 7

        val prevMonthCal = Calendar.getInstance().apply {
            set(currentYear, currentMonth, 1)
            add(Calendar.MONTH, -1)
        }
        val daysInPrevMonth = prevMonthCal.getActualMaximum(Calendar.DAY_OF_MONTH)
        for (i in startOffset - 1 downTo 0) {
            daysList.add(
                CalendarDay(
                    daysInPrevMonth - i,
                    prevMonthCal.get(Calendar.MONTH),
                    prevMonthCal.get(Calendar.YEAR),
                    false
                )
            )
        }

        val daysInCurrentMonth = tempCal.getActualMaximum(Calendar.DAY_OF_MONTH)
        for (i in 1..daysInCurrentMonth) {
            daysList.add(CalendarDay(i, currentMonth, currentYear, true))
        }

        val remainingDays = 7 - (daysList.size % 7)
        if (remainingDays < 7) {
            val nextMonthVal = if (currentMonth == 11) 0 else currentMonth + 1
            val nextYearVal = if (currentMonth == 11) currentYear + 1 else currentYear
            for (i in 1..remainingDays) {
                daysList.add(CalendarDay(i, nextMonthVal, nextYearVal, false))
            }
        }
        return daysList
    }

    val tasksForSelectedDate: List<TaskItem>
        get() {
            val day = selectedDay ?: return emptyList()
            val month = selectedMonth ?: return emptyList()
            return allTasks.filter { it.day == day && it.month == month && it.year == currentYear }
        }

    val filteredTasks: List<TaskItem>
        get() = when (selectedTab) {
            "Активні" -> tasksForSelectedDate.filter { !it.isDone }
            "Виконані" -> tasksForSelectedDate.filter { it.isDone }
            else -> tasksForSelectedDate
        }

    fun onDaySelected(day: Int, month: Int, isCurrentMonth: Boolean) {
        if (!isCurrentMonth) return
        if (selectedDay == day && selectedMonth == month) {
            selectedDay = null
            selectedMonth = null
        } else {
            selectedDay = day
            selectedMonth = month
        }
    }

    fun onTabSelected(tab: String) {
        selectedTab = tab
    }

    fun toggleTaskCompletion(context: Context, taskId: String) {
        val task = allTasks.find { it.id == taskId } ?: return
        val newDoneState = !task.isDone

        allTasks = allTasks.map { t ->
            if (t.id == taskId) t.copy(isDone = newDoneState) else t
        }

        viewModelScope.launch {
            try {
                val authHeader = getAuthToken(context) ?: return@launch
                val statusStr = if (newDoneState) "Completed" else "Pending"
                val response = apiService.updateTaskStatus(
                    token = authHeader,
                    id = taskId,
                    request = UpdateTaskStatusRequest(status = statusStr)
                )
                if (!response.isSuccessful) {
                    Log.e("PlannerViewModel", "Помилка статусу задачі: ${response.code()}")
                    loadTasks(context)
                }
            } catch (e: Exception) {
                Log.e("PlannerViewModel", "Виняток статусу задачі", e)
            }
        }
    }

    fun previousMonth(context: Context) {
        if (currentMonth == 0) {
            currentMonth = 11
            currentYear--
        } else {
            currentMonth--
        }
        updateMonthYearString()
        selectedDay = null
        selectedMonth = null
        loadTasks(context)
    }

    fun nextMonth(context: Context) {
        if (currentMonth == 11) {
            currentMonth = 0
            currentYear++
        } else {
            currentMonth++
        }
        updateMonthYearString()
        selectedDay = null
        selectedMonth = null
        loadTasks(context)
    }

    fun hasTasksOnDay(day: Int, month: Int): Boolean {
        return allTasks.any { it.day == day && it.month == month && it.year == currentYear }
    }

    fun addTask(
        context: Context,
        title: String,
        categoryId: Int,
        time: String,
        day: Int,
        month: Int,
        year: Int
    ) {
        viewModelScope.launch {
            try {
                val authHeader = getAuthToken(context) ?: return@launch
                val request = CreateTaskRequest(
                    title = title,
                    description = "Час: $time",
                    categoryId = categoryId,
                    goalId = null,
                    deadlineUtc = toDeadlineUtc(day, month, year, time)
                )
                val response = apiService.createTask(authHeader, request)
                if (response.isSuccessful && response.body() != null) {
                    val created = response.body()!!
                    taskTimeCache[created.id] = time
                    loadTasks(context)
                } else {
                    Log.e("PlannerViewModel", "Помилка створення задачі: ${response.code()} ${response.errorBody()?.string()}")
                }
            } catch (e: Exception) {
                Log.e("PlannerViewModel", "Виняток створення задачі", e)
            }
        }
    }

    fun updateTask(
        context: Context,
        taskId: String,
        newTitle: String,
        newTime: String,
        categoryId: Int,
        day: Int,
        month: Int,
        year: Int
    ) {
        viewModelScope.launch {
            try {
                val authHeader = getAuthToken(context) ?: return@launch
                val request = UpdateTaskRequest(
                    title = newTitle,
                    description = "Час: $newTime",
                    categoryId = categoryId,
                    goalId = null,
                    deadlineUtc = toDeadlineUtc(day, month, year, newTime)
                )
                val response = apiService.updateTask(authHeader, taskId, request)
                if (response.isSuccessful) {
                    taskTimeCache[taskId] = newTime
                    loadTasks(context)
                } else {
                    errorMessage = "Помилка оновлення: ${response.code()}"
                }
            } catch (e: Exception) {
                errorMessage = "Не вдалося оновити: ${e.localizedMessage}"
            }
        }
    }

    fun deleteTask(context: Context, taskId: String) {
        allTasks = allTasks.filter { it.id != taskId }
        taskTimeCache.remove(taskId)

        viewModelScope.launch {
            try {
                val authHeader = getAuthToken(context) ?: return@launch
                val response = apiService.deleteTask(authHeader, taskId)
                if (response.isSuccessful) {
                    loadTasks(context)
                }
            } catch (e: Exception) {
                errorMessage = "Не вдалося видалити: ${e.localizedMessage}"
            }
        }
    }
}