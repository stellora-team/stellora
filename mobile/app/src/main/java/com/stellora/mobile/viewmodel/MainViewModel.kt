package com.stellora.mobile.viewmodel

import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.stellora.mobile.data.remote.RetrofitClient
import kotlinx.coroutines.launch
import kotlinx.coroutines.delay
import java.util.Locale
import android.content.Context
import android.util.Log
import com.stellora.mobile.data.TokenManager
import com.stellora.mobile.data.model.MoodRequest
import java.text.SimpleDateFormat
import java.util.Calendar
import java.util.Date
import java.util.TimeZone

class MainViewModel : ViewModel() {
    var username by mutableStateOf("username")
    var currentDate by mutableStateOf("")
    var currentTime by mutableStateOf("")

    var selectedMood by mutableStateOf<String?>(null)

    init {
        updateCurrentDateTime()
        startClockTimer()
    }

    private fun startClockTimer() {
        viewModelScope.launch {
            while (true) {
                updateCurrentDateTime()
                delay(1000)
            }
        }
    }

    fun updateCurrentDateTime() {
        val localeUa = Locale("uk", "UA")

        val dateFormatter = java.text.SimpleDateFormat("d MMMM yyyy", localeUa)
        currentDate = dateFormatter.format(java.util.Date())

        val timeFormatter = java.text.SimpleDateFormat("HH:mm", localeUa).apply {
            timeZone = java.util.TimeZone.getDefault()
        }
        currentTime = timeFormatter.format(java.util.Date())
    }

    fun setUserName(name: String) {
        if (name.isNotBlank()) {
            username = name
        }
    }

    private fun moodToScore(mood: String): Int? = when (mood) {
        "Чудово" -> 5
        "Добре" -> 4
        "Нейтрально" -> 3
        "Втомлено" -> 2
        "Сумно" -> 1
        else -> null
    }

    private fun scoreToMood(score: Int): String? = when (score) {
        5 -> "Чудово"
        4 -> "Добре"
        3 -> "Нейтрально"
        2 -> "Втомлено"
        1 -> "Сумно"
        else -> null
    }

    fun loadTodayMood(context: Context) {
        viewModelScope.launch {
            try {
                val token = TokenManager(context).getToken()
                if (token.isNullOrBlank()) return@launch

                val sdf = SimpleDateFormat("yyyy-MM-dd", Locale.US)
                val todayStr = sdf.format(Date())
                val cal = Calendar.getInstance()
                val toDate = sdf.format(cal.time)
                cal.add(Calendar.DAY_OF_YEAR, -7)
                val fromDate = sdf.format(cal.time)

                val response = RetrofitClient.apiService.getMoods(
                    token = "Bearer $token",
                    from = fromDate,
                    to = toDate,
                    page = 1,
                    pageSize = 30
                )
                if (response.isSuccessful && response.body() != null) {
                    val todayMood = response.body()!!.find { it.recordedOn.startsWith(todayStr) }
                    if (todayMood != null) {
                        selectedMood = scoreToMood(todayMood.score)
                    }
                }
            } catch (e: Exception) {
                Log.e("MainViewModel", "Помилка loadTodayMood: ${e.localizedMessage}")
            }
        }
    }

    fun onMoodSelected(context: Context, mood: String) {
        val score = moodToScore(mood) ?: return
        val previousMood = selectedMood
        selectedMood = mood

        viewModelScope.launch {
            try {
                val token = TokenManager(context).getToken()
                if (token.isNullOrBlank()) return@launch

                val response = RetrofitClient.apiService.updateMoodToday(
                    token = "Bearer $token",
                    request = MoodRequest(score = score)
                )
                if (!response.isSuccessful) {
                    Log.e("MainViewModel", "Помилка updateMoodToday: ${response.code()}")
                    selectedMood = previousMood
                }
            } catch (e: Exception) {
                Log.e("MainViewModel", "Помилка мережі updateMoodToday: ${e.localizedMessage}")
                selectedMood = previousMood
            }
        }
    }

    fun logoutUser(context: android.content.Context, onLogoutComplete: () -> Unit) {
        viewModelScope.launch {
            try {
                RetrofitClient.apiService.logout()
            } catch (e: Exception) {
            } finally {
                val tokenManager = com.stellora.mobile.data.TokenManager(context)
                tokenManager.clearSession()
                onLogoutComplete()
            }
        }
    }

    fun loadUserProfile(context: android.content.Context) {
        viewModelScope.launch {
            try {
                val tokenManager = com.stellora.mobile.data.TokenManager(context)
                val token = tokenManager.getToken()

                if (!token.isNullOrBlank()) {
                    val response = com.stellora.mobile.data.remote.RetrofitClient.apiService.getUserProfile("Bearer $token")

                    if (response.isSuccessful && response.body() != null) {
                        val profile = response.body()!!
                        username = profile.displayName
                    }
                }
            } catch (e: Exception) {
            }
        }
    }

    fun onNewTaskClick() {

    }

    fun onNewGoalClick() {

    }

    fun onNewHabitClick() {

    }

    fun onPlannerClick() {

    }

    fun onSpaceBannerClick() {

    }

    fun onProfileClick() {

    }
}