package com.stellora.mobile.viewmodel

import android.content.Context
import android.util.Log
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.stellora.mobile.data.TokenManager
import com.stellora.mobile.data.model.*
import com.stellora.mobile.data.remote.RetrofitClient
import kotlinx.coroutines.async
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.*

data class StatBarPoint(
    val label: String,
    val value: Int
)

data class StatGoalProgressUi(
    val id: String,
    val title: String,
    val progressFraction: Float,
    val percentText: String
)

class StatViewModel : ViewModel() {
    private val apiService = RetrofitClient.apiService

    var categories by mutableStateOf<List<CategoryResponse>>(emptyList())
        private set

    var selectedCategory by mutableStateOf<CategoryResponse?>(null)
        private set

    var selectedPeriod by mutableStateOf("7 днів")
        private set

    var statisticsData by mutableStateOf<StatisticsResponse?>(null)
        private set

    var taskStats by mutableStateOf<TaskStatisticsResponse?>(null)
        private set

    var goalStats by mutableStateOf<GoalStatisticsResponse?>(null)
        private set

    var focusStats by mutableStateOf<FocusStatisticsResponse?>(null)
        private set

    var goalProgressItems by mutableStateOf<List<StatGoalProgressUi>>(emptyList())
        private set

    var habitBars by mutableStateOf<List<StatBarPoint>>(emptyList())
        private set

    var focusBars by mutableStateOf<List<StatBarPoint>>(emptyList())
        private set

    var isLoading by mutableStateOf(false)
        private set

    var localCreatedCount by mutableStateOf(0)
        private set

    private fun getAuthToken(context: Context): String? {
        val token = TokenManager(context).getToken()
        return if (!token.isNullOrBlank()) "Bearer $token" else null
    }

    fun loadCategories(context: Context) {
        viewModelScope.launch {
            try {
                val auth = getAuthToken(context) ?: return@launch
                val response = apiService.getCategories(auth)
                if (response.isSuccessful && response.body() != null) {
                    categories = response.body()!!
                }
            } catch (e: Exception) {
                Log.e("StatViewModel", "Error loading categories: ${e.message}")
            }
        }
    }

    fun loadStatistics(context: Context) {
        viewModelScope.launch {
            isLoading = true
            try {
                val auth = getAuthToken(context) ?: return@launch

                val calendar = Calendar.getInstance()
                val dateFormat = SimpleDateFormat("yyyy-MM-dd", Locale.getDefault())
                val toDate = dateFormat.format(calendar.time)

                when (selectedPeriod) {
                    "7 днів" -> calendar.add(Calendar.DAY_OF_YEAR, -7)
                    "30 днів" -> calendar.add(Calendar.DAY_OF_YEAR, -30)
                    else -> calendar.add(Calendar.YEAR, -1)
                }
                val fromDate = dateFormat.format(calendar.time)
                val catId = selectedCategory?.id

                val habitsDeferred = async {
                    runCatching { apiService.getHabitStatistics(auth, fromDate, toDate, catId) }.getOrNull()
                }
                val tasksDeferred = async {
                    runCatching { apiService.getTaskStatistics(auth, fromDate, toDate, catId) }.getOrNull()
                }
                val goalsStatDeferred = async {
                    runCatching { apiService.getGoalStatistics(auth, fromDate, toDate, catId) }.getOrNull()
                }
                val focusDeferred = async {
                    runCatching { apiService.getFocusStatistics(auth, fromDate, toDate, catId) }.getOrNull()
                }
                val goalsListDeferred = async {
                    runCatching { apiService.getGoals(auth, page = 1, pageSize = 50, categoryId = catId) }.getOrNull()
                }

                val habitsResp = habitsDeferred.await()
                if (habitsResp?.isSuccessful == true && habitsResp.body() != null) {
                    val body = habitsResp.body()!!
                    statisticsData = body
                    habitBars = mapDaysToBars(body.days.map { it.date to it.completedCount }, dateFormat)
                }

                val tasksResp = tasksDeferred.await()
                if (tasksResp?.isSuccessful == true && tasksResp.body() != null) {
                    taskStats = tasksResp.body()
                }

                val goalsStatResp = goalsStatDeferred.await()
                if (goalsStatResp?.isSuccessful == true && goalsStatResp.body() != null) {
                    goalStats = goalsStatResp.body()
                }

                val focusResp = focusDeferred.await()
                if (focusResp?.isSuccessful == true && focusResp.body() != null) {
                    val body = focusResp.body()!!
                    focusStats = body
                    focusBars = mapDaysToBars(
                        body.days.map { it.date to (it.totalSeconds / 60) },
                        dateFormat
                    )
                }

                val goalsListResp = goalsListDeferred.await()
                if (goalsListResp?.isSuccessful == true && goalsListResp.body() != null) {
                    goalProgressItems = goalsListResp.body()!!.items.map { goal ->
                        val pct = goal.progress.coerceIn(0, 100)
                        StatGoalProgressUi(
                            id = goal.id,
                            title = goal.title,
                            progressFraction = pct / 100f,
                            percentText = "$pct%"
                        )
                    }
                }
            } catch (e: Exception) {
                Log.e("StatViewModel", "Error loading statistics: ${e.message}")
            } finally {
                isLoading = false
            }
        }
    }

    private fun mapDaysToBars(
        entries: List<Pair<String, Int>>,
        parser: SimpleDateFormat
    ): List<StatBarPoint> {
        if (entries.isEmpty()) return emptyList()
        return when (selectedPeriod) {
            "7 днів" -> {
                val dayNames = SimpleDateFormat("EE", Locale("uk"))
                entries.takeLast(7).map { (dateStr, value) ->
                    val label = runCatching {
                        parser.parse(dateStr)?.let { dayNames.format(it).replaceFirstChar { c -> c.uppercase() } }
                    }.getOrNull() ?: dateStr.takeLast(5)
                    StatBarPoint(label = label, value = value.coerceAtLeast(0))
                }
            }
            "30 днів" -> {
                entries.chunked(6).map { chunk ->
                    val start = chunk.first().first.takeLast(2)
                    val end = chunk.last().first.takeLast(2)
                    val label = if (start == end) start else "$start–$end"
                    StatBarPoint(label = label, value = chunk.sumOf { it.second.coerceAtLeast(0) })
                }
            }
            else -> {
                val monthNames = SimpleDateFormat("LLL", Locale("uk"))
                entries.groupBy { it.first.take(7) }.map { (ym, list) ->
                    val label = runCatching {
                        SimpleDateFormat("yyyy-MM", Locale.US).parse(ym)?.let {
                            monthNames.format(it).replaceFirstChar { c -> c.uppercase() }
                        }
                    }.getOrNull() ?: ym
                    StatBarPoint(label = label, value = list.sumOf { it.second.coerceAtLeast(0) })
                }
            }
        }
    }

    fun setPeriod(context: Context, period: String) {
        selectedPeriod = period
        loadStatistics(context)
    }

    fun setCategory(context: Context, category: CategoryResponse?) {
        selectedCategory = category
        localCreatedCount = 0
        loadStatistics(context)
    }

    fun addTask(context: Context, title: String, dateStr: String, timeStr: String, categoryId: Int) {
        viewModelScope.launch {
            try {
                val auth = getAuthToken(context) ?: return@launch
                val cal = Calendar.getInstance()
                val parts = dateStr.split(".")
                if (parts.size == 3) {
                    val day = parts[0].toIntOrNull() ?: cal.get(Calendar.DAY_OF_MONTH)
                    val month = (parts[1].toIntOrNull() ?: (cal.get(Calendar.MONTH) + 1)) - 1
                    val year = parts[2].toIntOrNull() ?: cal.get(Calendar.YEAR)
                    cal.set(year, month, day)
                }
                val javaDayOfWeek = cal.get(Calendar.DAY_OF_WEEK)
                val backendDayOfWeek = if (javaDayOfWeek == Calendar.SUNDAY) 7 else javaDayOfWeek - 1

                val request = HabitRequest(
                    title = title,
                    description = "Час: $timeStr",
                    categoryId = categoryId,
                    scheduledDays = listOf(backendDayOfWeek)
                )

                val response = apiService.createHabit(auth, request)
                if (response.isSuccessful) {
                    localCreatedCount++
                    loadStatistics(context)
                }
            } catch (e: Exception) {
                Log.e("StatViewModel", "Error adding task: ${e.message}")
            }
        }
    }
}