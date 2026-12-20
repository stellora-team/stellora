package com.stellora.mobile.viewmodel

import android.content.Context
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateListOf
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.setValue
import androidx.compose.ui.graphics.Color
import androidx.lifecycle.ViewModel
import androidx.lifecycle.viewModelScope
import com.stellora.mobile.R
import com.stellora.mobile.data.TokenManager
import com.stellora.mobile.data.model.ConstellationItem
import com.stellora.mobile.data.model.CosmosResponse
import com.stellora.mobile.data.remote.RetrofitClient
import kotlinx.coroutines.launch

class SpaceViewModel : ViewModel() {

    val constellations = mutableStateListOf(
        ConstellationItem(
            id = "health",
            title = "Здоров’я",
            accentColor = Color(0xFF9FD67A),
            inactiveImageRes = R.drawable.constellation_health_off,
            activeImageRes = R.drawable.constellation_health_on,
            baseImageRes = R.drawable.constellation_health_base,
            pointsEarned = 0,
            totalStars = 30
        ),
        ConstellationItem(
            id = "learning",
            title = "Навчання",
            accentColor = Color(0xFFB06CF5),
            inactiveImageRes = R.drawable.constellation_learning_off,
            activeImageRes = R.drawable.constellation_learning_on,
            baseImageRes = R.drawable.constellation_learning_base,
            pointsEarned = 0,
            totalStars = 30
        ),
        ConstellationItem(
            id = "work",
            title = "Робота",
            accentColor = Color(0xFFE0675A),
            inactiveImageRes = R.drawable.constellation_work_off,
            activeImageRes = R.drawable.constellation_work_on,
            baseImageRes = R.drawable.constellation_work_base,
            pointsEarned = 0,
            totalStars = 30
        ),
        ConstellationItem(
            id = "selfdev",
            title = "Саморозвиток",
            accentColor = Color(0xFFE6D86A),
            inactiveImageRes = R.drawable.constellation_selfdev_off,
            activeImageRes = R.drawable.constellation_selfdev_on,
            baseImageRes = R.drawable.constellation_selfdev_base,
            pointsEarned = 0,
            totalStars = 30
        ),
        ConstellationItem(
            id = "relationships",
            title = "Стосунки",
            accentColor = Color(0xFFD873D6),
            inactiveImageRes = R.drawable.constellation_relationships_off,
            activeImageRes = R.drawable.constellation_relationships_on,
            baseImageRes = R.drawable.constellation_relationships_base,
            pointsEarned = 0,
            totalStars = 30
        ),
        ConstellationItem(
            id = "finance",
            title = "Фінанси",
            accentColor = Color(0xFFE38A78),
            inactiveImageRes = R.drawable.constellation_finance_off,
            activeImageRes = R.drawable.constellation_finance_on,
            baseImageRes = R.drawable.constellation_finance_base,
            pointsEarned = 0,
            totalStars = 30
        ),
        ConstellationItem(
            id = "home",
            title = "Побут",
            accentColor = Color(0xFFB9DC8C),
            inactiveImageRes = R.drawable.constellation_home_off,
            activeImageRes = R.drawable.constellation_home_on,
            baseImageRes = R.drawable.constellation_home_base,
            pointsEarned = 0,
            totalStars = 30
        ),
        ConstellationItem(
            id = "hobby",
            title = "Хобі",
            accentColor = Color(0xFFA08CF2),
            inactiveImageRes = R.drawable.constellation_hobby_off,
            activeImageRes = R.drawable.constellation_hobby_on,
            baseImageRes = R.drawable.constellation_hobby_base,
            pointsEarned = 0,
            totalStars = 30
        ),
        ConstellationItem(
            id = "harmony",
            title = "Гармонія",
            accentColor = Color(0xFF6CC8F2),
            inactiveImageRes = R.drawable.constellation_harmony_off,
            activeImageRes = R.drawable.constellation_harmony_on,
            baseImageRes = R.drawable.constellation_harmony_base,
            pointsEarned = 0,
            totalStars = 30
        )
    )

    var selectedConstellationId by mutableStateOf("hobby")
    var isLoading by mutableStateOf(false)
    var errorMessage by mutableStateOf<String?>(null)

    private var serverTotalPoints by mutableStateOf<Int?>(null)
    private var serverUnlockedStars by mutableStateOf<Int?>(null)
    private var serverCompletedConstellations by mutableStateOf<Int?>(null)

    val selectedConstellation: ConstellationItem
        get() = constellations.find { it.id == selectedConstellationId } ?: constellations.first()

    val totalSpheresCount: Int get() = constellations.size
    val totalLitStarsCount: Int get() = serverUnlockedStars ?: constellations.sumOf { it.litStars }
    val completedConstellationsCount: Int get() = serverCompletedConstellations ?: constellations.count { it.isCompleted }
    val totalCosmosPoints: Int get() = serverTotalPoints ?: 0

    fun selectConstellation(id: String) {
        selectedConstellationId = id
    }

    private fun getBearerToken(context: Context): String? {
        val token = TokenManager(context).getToken()
        return if (!token.isNullOrBlank()) "Bearer $token" else null
    }

    fun loadCosmos(context: Context) {
        val bearer = getBearerToken(context) ?: return
        isLoading = true
        errorMessage = null
        serverTotalPoints = null
        serverUnlockedStars = null
        serverCompletedConstellations = null

        viewModelScope.launch {
            try {
                val response = RetrofitClient.apiService.getCosmos(bearer)
                isLoading = false
                if (response.isSuccessful && response.body() != null) {
                    applyCosmosResponse(response.body()!!)
                } else {
                    errorMessage = "Не вдалося завантажити космос (${response.code()})"
                }
            } catch (e: Exception) {
                isLoading = false
                errorMessage = "Помилка мережі: ${e.localizedMessage}"
            }
        }
    }

    fun syncCosmos(context: Context) {
        val bearer = getBearerToken(context) ?: return
        isLoading = true
        errorMessage = null
        serverTotalPoints = null
        serverUnlockedStars = null
        serverCompletedConstellations = null

        viewModelScope.launch {
            try {
                val response = RetrofitClient.apiService.syncCosmos(bearer)
                isLoading = false
                if (response.isSuccessful && response.body() != null) {
                    applyCosmosResponse(response.body()!!)
                } else {
                    errorMessage = "Не вдалося синхронізувати космос (${response.code()})"
                }
            } catch (e: Exception) {
                isLoading = false
                errorMessage = "Помилка мережі: ${e.localizedMessage}"
            }
        }
    }

    private fun applyCosmosResponse(cosmos: CosmosResponse) {
        serverTotalPoints = cosmos.totalPoints
        serverUnlockedStars = cosmos.unlockedStars
        serverCompletedConstellations = cosmos.completedConstellations

        if (cosmos.categories.isEmpty()) return

        cosmos.categories.forEach { category ->
            val localId = mapCategoryToLocalId(category.code, category.categoryId) ?: return@forEach
            val index = constellations.indexOfFirst { it.id == localId }
            if (index == -1) return@forEach

            val current = constellations[index]
            val apiConstellation = category.constellations.firstOrNull()

            constellations[index] = current.copy(
                title = category.name?.takeIf { it.isNotBlank() } ?: current.title,
                pointsEarned = category.points,
                maxPoints = apiConstellation?.requiredPoints?.takeIf { it > 0 } ?: current.maxPoints,
                totalStars = apiConstellation?.starCount?.takeIf { it > 0 } ?: current.totalStars,
                apiId = apiConstellation?.id,
                code = apiConstellation?.code ?: category.code,
                apiStatus = apiConstellation?.status,
                apiUnlockedStars = apiConstellation?.unlockedStars,
                apiProgressValue = apiConstellation?.progressValue
            )
        }
    }

    private fun mapCategoryToLocalId(code: String?, categoryId: Int): String? {
        val normalized = code?.trim()?.lowercase()
        return when {
            normalized == "health" || normalized == "здоров'я" || normalized == "здоров’я" -> "health"
            normalized == "learning" || normalized == "study" || normalized == "education" -> "learning"
            normalized == "work" || normalized == "career" -> "work"
            normalized == "selfdev" || normalized == "self_development" || normalized == "personal_growth" -> "selfdev"
            normalized == "relationships" || normalized == "relationship" -> "relationships"
            normalized == "finance" || normalized == "finances" -> "finance"
            normalized == "home" || normalized == "household" -> "home"
            normalized == "hobby" || normalized == "hobbies" -> "hobby"
            normalized == "harmony" -> "harmony"
            else -> when (categoryId) {
                1 -> "health"
                2 -> "learning"
                3 -> "work"
                4 -> "selfdev"
                5 -> "relationships"
                6 -> "finance"
                7 -> "home"
                8 -> "hobby"
                9 -> "harmony"
                else -> null
            }
        }
    }

    fun addPointsToConstellation(id: String, points: Int = 5) {
        val index = constellations.indexOfFirst { it.id == id }
        if (index == -1) return
        val item = constellations[index]
        val updatedPoints = (item.pointsEarned + points).coerceAtMost(item.maxPoints)
        constellations[index] = item.copy(
            pointsEarned = updatedPoints,
            apiUnlockedStars = null
        )
    }

    fun resetConstellation(id: String) {
        val index = constellations.indexOfFirst { it.id == id }
        if (index == -1) return
        constellations[index] = constellations[index].copy(
            pointsEarned = 0,
            apiUnlockedStars = null
        )
    }
}