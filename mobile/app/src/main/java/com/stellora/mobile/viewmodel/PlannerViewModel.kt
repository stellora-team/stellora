package com.stellora.mobile.viewmodel

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.stellora.mobile.data.TokenManager
import com.stellora.mobile.data.model.HabitRequest
import com.stellora.mobile.data.remote.RetrofitClient
import kotlinx.coroutines.launch
import java.util.Calendar
import com.stellora.mobile.data.model.CategoryResponse
import android.util.Log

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
        val tokenManager = TokenManager(context)
        val token = tokenManager.getToken()
        Log.d("PlannerViewModel", "Token retrieved: ${if (token.isNullOrBlank()) "ПУСТИЙ АБО NULL" else "Є ТОКЕН (довжина: ${token.length})"}")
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
                Log.d("PlannerViewModel", "Починаємо завантаження категорій...")
                val authHeader = getAuthToken(context) ?: return@launch

                val response = apiService.getCategories(authHeader)
                Log.d("PlannerViewModel", "Відповідь категорій: код ${response.code()}, успішно: ${response.isSuccessful}")

                if (response.isSuccessful && response.body() != null) {
                    categories = response.body()!!
                    if (categories.isNotEmpty() && !categories.any { it.id == selectedCategoryId }) {
                        selectedCategoryId = categories.first().id
                    }
                } else {
                    Log.e("PlannerViewModel", "Помилка сервера при завантаженні категорій: ${response.code()}")
                }
            } catch (e: Exception) {
                Log.e("PlannerViewModel", "Виняток при завантаженні категорій: ${e.localizedMessage}", e)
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
        viewModelScope.launch {
            isLoading = true
            errorMessage = null
            try {
                val authHeader = getAuthToken(context) ?: return@launch

                val tempCal = Calendar.getInstance().apply { set(currentYear, currentMonth, 1) }
                val maxDays = tempCal.getActualMaximum(Calendar.DAY_OF_MONTH)

                val formattedMonth = String.format("%02d", currentMonth + 1)
                val fromDate = "$currentYear-$formattedMonth-01"
                val toDate = "$currentYear-$formattedMonth-$maxDays"

                val response = apiService.getCalendar(authHeader, fromDate, toDate)
                if (response.isSuccessful && response.body() != null) {
                    val calendarResponse = response.body()!!
                    val loadedTasks = mutableListOf<TaskItem>()

                    calendarResponse.days.forEach { dayData ->
                        val dateParts = dayData.date.split('-')
                        val year = dateParts.getOrNull(0)?.toIntOrNull() ?: currentYear
                        val month = (dateParts.getOrNull(1)?.toIntOrNull() ?: 1) - 1
                        val day = dateParts.getOrNull(2)?.toIntOrNull() ?: 1

                        dayData.habits.forEach { habit ->
                            val timeStr = taskTimeCache[habit.id] ?: "12:00"

                            val catName = categories.find { it.id == habit.categoryId }?.name ?: "Загальна"

                            loadedTasks.add(
                                TaskItem(
                                    id = habit.id,
                                    title = habit.title,
                                    category = catName,
                                    time = timeStr,
                                    isDone = habit.isCompleted,
                                    year = year,
                                    month = month,
                                    day = day
                                )
                            )
                        }
                    }
                    allTasks = loadedTasks
                    Log.d("PlannerViewModel", "Календар успішно завантажено. Завдань: ${allTasks.size}")
                } else {
                    errorMessage = "Помилка завантаження: ${response.code()}"
                }
            } catch (e: Exception) {
                Log.e("PlannerViewModel", "Помилка мережі у loadCalendarData: ${e.localizedMessage}", e)
                errorMessage = "Помилка мережі: ${e.localizedMessage}"
            } finally {
                isLoading = false
            }
        }
    }

    fun getCalendarDays(): List<CalendarDay> {
        val daysList = mutableListOf<CalendarDay>()

        val tempCal = Calendar.getInstance().apply {
            set(currentYear, currentMonth, 1)
        }

        val firstDayOfWeek = tempCal.get(Calendar.DAY_OF_WEEK)
        val startOffset = (firstDayOfWeek + 5) % 7

        val prevMonthCal = Calendar.getInstance().apply {
            set(currentYear, currentMonth, 1)
            add(Calendar.MONTH, -1)
        }
        val daysInPrevMonth = prevMonthCal.getActualMaximum(Calendar.DAY_OF_MONTH)
        for (i in startOffset - 1 downTo 0) {
            daysList.add(CalendarDay(daysInPrevMonth - i, prevMonthCal.get(Calendar.MONTH), prevMonthCal.get(Calendar.YEAR), false))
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
        val targetDay = selectedDay
        val targetMonth = selectedMonth

        val task = allTasks.find {
            it.id == taskId &&
                    (targetDay == null || it.day == targetDay) &&
                    it.month == targetMonth
        } ?: allTasks.find { it.id == taskId } ?: return

        val newDoneState = !task.isDone

        allTasks = allTasks.map { t ->
            if (t.id == taskId && t.day == task.day && t.month == task.month && t.year == task.year) {
                t.copy(isDone = newDoneState)
            } else {
                t
            }
        }

        viewModelScope.launch {
            try {
                val authHeader = getAuthToken(context) ?: return@launch
                if (newDoneState) {
                    apiService.completeHabitToday(authHeader, taskId)
                } else {
                    apiService.uncompleteHabitToday(authHeader, taskId)
                }
            } catch (e: Exception) {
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
        loadCalendarData(context)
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
        loadCalendarData(context)
    }

    fun hasTasksOnDay(day: Int, month: Int): Boolean {
        return allTasks.any { it.day == day && it.month == month && it.year == currentYear }
    }

    fun addTask(context: Context, title: String, categoryId: Int, time: String, day: Int, month: Int, year: Int) {
        viewModelScope.launch {
            try {
                val cal = Calendar.getInstance().apply {
                    set(year, month, day)
                }
                val javaDayOfWeek = cal.get(Calendar.DAY_OF_WEEK)
                val backendDayOfWeek = if (javaDayOfWeek == Calendar.SUNDAY) 7 else javaDayOfWeek - 1

                val authHeader = getAuthToken(context) ?: return@launch

                val request = HabitRequest(
                    title = title,
                    description = "Час: $time",
                    categoryId = categoryId,
                    scheduledDays = listOf(backendDayOfWeek)
                )

                val response = apiService.createHabit(authHeader, request)

                if (response.isSuccessful && response.body() != null) {
                    val created = response.body()!!
                    taskTimeCache[created.id] = time

                    Log.d("PlannerViewModel", "Таску успішно створено! ID: ${created.id}, Час: $time")
                    loadCalendarData(context)
                } else {
                    val errorBody = response.errorBody()?.string()
                    Log.e("PlannerViewModel", "Помилка створення: ${response.code()}, Текст: $errorBody")
                }
            } catch (e: Exception) {
                Log.e("PlannerViewModel", "Виняток при додаванні справи: ${e.localizedMessage}", e)
            }
        }
    }

    fun updateTask(context: Context, taskId: String, newTitle: String, newTime: String, categoryId: Int, day: Int, month: Int, year: Int) {
        viewModelScope.launch {
            try {
                val authHeader = getAuthToken(context) ?: return@launch

                val cal = Calendar.getInstance().apply {
                    set(year, month, day)
                }
                val javaDayOfWeek = cal.get(Calendar.DAY_OF_WEEK)
                val backendDayOfWeek = if (javaDayOfWeek == Calendar.SUNDAY) 7 else javaDayOfWeek - 1

                val request = HabitRequest(
                    title = newTitle,
                    description = "Час: $newTime",
                    categoryId = categoryId,
                    scheduledDays = listOf(backendDayOfWeek)
                )

                val response = apiService.updateHabit(authHeader, taskId, request)

                if (response.isSuccessful) {
                    taskTimeCache[taskId] = newTime
                    loadCalendarData(context)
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
                val response = apiService.deleteHabit(authHeader, taskId)

                if (response.isSuccessful) {
                    loadCalendarData(context)
                }
            } catch (e: Exception) {
                errorMessage = "Не вдалося видалити: ${e.localizedMessage}"
            }
        }
    }
}