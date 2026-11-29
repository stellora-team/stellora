package com.stellora.mobile.viewmodel

import android.content.Context
import android.util.Log
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.stellora.mobile.data.TokenManager
import com.stellora.mobile.data.model.NoteRequest
import com.stellora.mobile.data.model.NoteResponse
import com.stellora.mobile.data.remote.RetrofitClient
import kotlinx.coroutines.CoroutineExceptionHandler
import kotlinx.coroutines.launch
import com.stellora.mobile.data.model.MoodRequest
import com.stellora.mobile.data.model.MoodResponse
import kotlinx.coroutines.delay
import java.text.SimpleDateFormat
import java.util.*

enum class MoodBannerState {
    NONE, SUCCESS, ERROR
}

class NoteViewModel : ViewModel() {

    private val apiService = RetrofitClient.apiService

    var notes by mutableStateOf<List<NoteResponse>>(emptyList())
        private set

    var searchQuery by mutableStateOf("")

    var isLoading by mutableStateOf(false)
        private set

    var errorMessage by mutableStateOf<String?>(null)
        private set

    var moods by mutableStateOf<List<MoodResponse>>(emptyList())
        private set

    var selectedMoodScore by mutableStateOf<Int?>(null)

    var moodBannerState by mutableStateOf(MoodBannerState.NONE)
        private set

    var isSavingMood by mutableStateOf(false)
        private set

    private val errorHandler = CoroutineExceptionHandler { _, throwable ->
        Log.e("NoteViewModel", "❌ КРИТИЧНИЙ ВИНЯТОК У КОРУТИНІ: ${throwable.localizedMessage}", throwable)
        errorMessage = "Помилка: ${throwable.localizedMessage}"
        isLoading = false
        isSavingMood = false
    }

    private fun getAuthToken(context: Context): String? {
        val tokenManager = TokenManager(context)
        val token = tokenManager.getToken()
        Log.d("NoteViewModel", "🔑 Перевірка токена: ${if (token.isNullOrBlank()) "ВІДСУТНІЙ або ПУСТИЙ" else "Є (довжина: ${token.length})"}")
        return if (!token.isNullOrBlank()) "Bearer $token" else null
    }

    fun loadNotes(context: Context) {
        viewModelScope.launch(errorHandler) {
            isLoading = true
            errorMessage = null
            try {
                val authHeader = getAuthToken(context)
                if (authHeader == null) {
                    Log.e("NoteViewModel", "❌ Скасовано завантаження нотаток: відсутній токен авторизації")
                    isLoading = false
                    return@launch
                }

                Log.d("NoteViewModel", "🌐 Виконуємо запит GET /api/notes...")
                val response = apiService.getNotes(authHeader)

                Log.d("NoteViewModel", "📥 Відповідь GET /api/notes: код ${response.code()}, успішно: ${response.isSuccessful}")

                if (response.isSuccessful && response.body() != null) {
                    val body = response.body()!!
                    notes = body.items
                    Log.d("NoteViewModel", "✅ Успішно завантажено нотаток: ${notes.size}")
                } else {
                    val errorBody = response.errorBody()?.string()
                    Log.e("NoteViewModel", "❌ Помилка сервера GET /api/notes: код ${response.code()}, тіло: $errorBody")
                    errorMessage = "Помилка завантаження: ${response.code()}"
                }
            } catch (e: Exception) {
                Log.e("NoteViewModel", "💥 Виняток (Exception) у loadNotes: ${e.localizedMessage}", e)
                errorMessage = "Помилка мережі: ${e.localizedMessage}"
            } finally {
                isLoading = false
            }
        }
    }

    fun createNote(context: Context, title: String, content: String, onSuccess: () -> Unit) {
        viewModelScope.launch(errorHandler) {
            try {
                val authHeader = getAuthToken(context) ?: return@launch
                val request = NoteRequest(title = title, content = content)

                Log.d("NoteViewModel", "📤 Виконуємо POST /api/notes | Назва: '$title'")
                val response = apiService.createNote(authHeader, request)

                Log.d("NoteViewModel", "📥 Відповідь POST /api/notes: код ${response.code()}, успішно: ${response.isSuccessful}")

                if (response.isSuccessful && response.body() != null) {
                    Log.d("NoteViewModel", "✅ Нотатку успішно створено на сервері!")
                    loadNotes(context)
                    onSuccess()
                } else {
                    val errorBody = response.errorBody()?.string()
                    Log.e("NoteViewModel", "❌ Помилка створення: код ${response.code()}, тіло: $errorBody")
                    errorMessage = "Не вдалося створити: ${response.code()}"
                }
            } catch (e: Exception) {
                Log.e("NoteViewModel", "💥 Виняток у createNote: ${e.localizedMessage}", e)
                errorMessage = "Помилка: ${e.localizedMessage}"
            }
        }
    }

    fun updateNote(context: Context, id: String, title: String, content: String, onSuccess: () -> Unit) {
        viewModelScope.launch(errorHandler) {
            try {
                val authHeader = getAuthToken(context) ?: return@launch
                val request = NoteRequest(title = title, content = content)

                Log.d("NoteViewModel", "📤 Виконуємо PUT /api/notes/$id...")
                val response = apiService.updateNote(authHeader, id, request)

                Log.d("NoteViewModel", "📥 Відповідь PUT /api/notes/$id: код ${response.code()}, успішно: ${response.isSuccessful}")

                if (response.isSuccessful && response.body() != null) {
                    Log.d("NoteViewModel", "✅ Нотатку успішно оновлено!")
                    loadNotes(context)
                    onSuccess()
                } else {
                    val errorBody = response.errorBody()?.string()
                    Log.e("NoteViewModel", "❌ Помилка оновлення: код ${response.code()}, тіло: $errorBody")
                    errorMessage = "Не вдалося оновити: ${response.code()}"
                }
            } catch (e: Exception) {
                Log.e("NoteViewModel", "💥 Виняток у updateNote: ${e.localizedMessage}", e)
                errorMessage = "Помилка: ${e.localizedMessage}"
            }
        }
    }

    fun deleteNote(context: Context, id: String, onSuccess: () -> Unit) {
        viewModelScope.launch(errorHandler) {
            try {
                val authHeader = getAuthToken(context) ?: return@launch

                Log.d("NoteViewModel", "🗑️ Виконуємо DELETE /api/notes/$id...")
                val response = apiService.deleteNote(authHeader, id)

                Log.d("NoteViewModel", "📥 Відповідь DELETE /api/notes/$id: код ${response.code()}, успішно: ${response.isSuccessful}")

                if (response.isSuccessful) {
                    Log.d("NoteViewModel", "✅ Нотатку успішно видалено!")
                    notes = notes.filter { it.id != id }
                    onSuccess()
                } else {
                    val errorBody = response.errorBody()?.string()
                    Log.e("NoteViewModel", "❌ Помилка видалення: код ${response.code()}, тіло: $errorBody")
                    errorMessage = "Не вдалося видалити: ${response.code()}"
                }
            } catch (e: Exception) {
                Log.e("NoteViewModel", "💥 Виняток у deleteNote: ${e.localizedMessage}", e)
                errorMessage = "Помилка: ${e.localizedMessage}"
            }
        }
    }
    fun dismissMoodBanner() {
        moodBannerState = MoodBannerState.NONE
    }

    fun loadMoods(context: Context) {
        viewModelScope.launch(errorHandler) {
            try {
                val authHeader = getAuthToken(context) ?: return@launch

                val cal = Calendar.getInstance()
                val sdf = SimpleDateFormat("yyyy-MM-dd", Locale.getDefault())
                val toDate = sdf.format(cal.time)
                cal.add(Calendar.DAY_OF_YEAR, -30)
                val fromDate = sdf.format(cal.time)

                Log.d("NoteViewModel", "🌐 Виконуємо запит GET /api/moods...")
                val response = apiService.getMoods(authHeader, from = fromDate, to = toDate, page = 1, pageSize = 30)
                if (response.isSuccessful && response.body() != null) {
                    val sorted = response.body()!!.sortedByDescending { it.recordedOn }
                    moods = sorted

                    val todayStr = sdf.format(Date())
                    val todayMood = sorted.find { it.recordedOn.startsWith(todayStr) }
                    if (todayMood != null && todayMood.score in 1..5) {
                        selectedMoodScore = todayMood.score
                    }
                    Log.d("NoteViewModel", "✅ Завантажено записів настрою: ${moods.size}")
                }
            } catch (e: Exception) {
                Log.e("NoteViewModel", "💥 Помилка завантаження настрою: ${e.localizedMessage}", e)
            }
        }
    }

    fun saveMoodToday(context: Context) {
        val score = selectedMoodScore ?: return
        viewModelScope.launch(errorHandler) {
            isSavingMood = true
            moodBannerState = MoodBannerState.NONE
            try {
                val authHeader = getAuthToken(context)
                if (authHeader == null) {
                    moodBannerState = MoodBannerState.ERROR
                    isSavingMood = false
                    return@launch
                }

                Log.d("NoteViewModel", "📤 Виконуємо PUT /api/moods/today | Оцінка: $score")
                val response = apiService.updateMoodToday(authHeader, MoodRequest(score = score))
                if (response.isSuccessful) {
                    Log.d("NoteViewModel", "✅ Настрій успішно збережено!")
                    moodBannerState = MoodBannerState.SUCCESS
                    loadMoods(context)
                    delay(4000)
                    if (moodBannerState == MoodBannerState.SUCCESS) {
                        moodBannerState = MoodBannerState.NONE
                    }
                } else {
                    Log.e("NoteViewModel", "❌ Помилка збереження настрою: код ${response.code()}")
                    moodBannerState = MoodBannerState.ERROR
                }
            } catch (e: Exception) {
                Log.e("NoteViewModel", "💥 Виняток у saveMoodToday: ${e.localizedMessage}", e)
                moodBannerState = MoodBannerState.ERROR
            } finally {
                isSavingMood = false
            }
        }
    }
}