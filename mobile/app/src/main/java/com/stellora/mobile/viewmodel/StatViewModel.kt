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
import com.stellora.mobile.data.model.HabitRequest
import com.stellora.mobile.data.model.StatisticsResponse
import com.stellora.mobile.data.remote.RetrofitClient
import kotlinx.coroutines.launch
import java.text.SimpleDateFormat
import java.util.*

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

    var isLoading by mutableStateOf(false)
        private set

    var localCreatedCount by mutableStateOf(0)
        private set

    private fun getAuthToken(context: Context): String? {
        val tokenManager = TokenManager(context)
        val token = tokenManager.getToken()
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

                val response = apiService.getHabitStatistics(auth, fromDate, toDate, catId)
                if (response.isSuccessful && response.body() != null) {
                    statisticsData = response.body()
                }
            } catch (e: Exception) {
                Log.e("StatViewModel", "Error loading statistics: ${e.message}")
            } finally {
                isLoading = false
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