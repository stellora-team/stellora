package com.stellora.mobile.data.model

import androidx.annotation.DrawableRes
import androidx.compose.ui.graphics.Color
import com.google.gson.annotations.SerializedName

data class ConstellationItem(
    val id: String,
    val title: String,
    val accentColor: Color,
    @DrawableRes val inactiveImageRes: Int,
    @DrawableRes val activeImageRes: Int,
    @DrawableRes val baseImageRes: Int,
    val pointsEarned: Int,
    val maxPoints: Int = 150,
    val totalStars: Int = 30,
    val apiId: Int? = null,
    val code: String? = null,
    val apiStatus: String? = null,
    val apiUnlockedStars: Int? = null,
    val apiProgressValue: Double? = null
) {
    val pointsPerStar: Int get() = if (totalStars > 0) maxPoints / totalStars else 5

    val litStars: Int
        get() = (apiUnlockedStars ?: (pointsEarned / pointsPerStar)).coerceIn(0, totalStars)

    val isCompleted: Boolean
        get() = litStars >= totalStars || apiStatus.equals("Completed", ignoreCase = true)

    val currentImageRes: Int
        get() = if (isCompleted) activeImageRes else inactiveImageRes

    val progressFraction: Float
        get() = if (totalStars > 0) (litStars.toFloat() / totalStars.toFloat()).coerceIn(0f, 1f) else 0f

    val progressPercent: Int
        get() = (progressFraction * 100).toInt()

    val pointsToNextStar: Int?
        get() = if (isCompleted) null else pointsPerStar - (pointsEarned % pointsPerStar)
}

data class CosmosResponse(
    @SerializedName("id") val id: String? = null,
    @SerializedName("totalPoints") val totalPoints: Int = 0,
    @SerializedName("totalConstellations") val totalConstellations: Int = 0,
    @SerializedName("completedConstellations") val completedConstellations: Int = 0,
    @SerializedName("unlockedStars") val unlockedStars: Int = 0,
    @SerializedName("categories") val categories: List<CosmosCategoryDto> = emptyList()
)

data class CosmosCategoryDto(
    @SerializedName("categoryId") val categoryId: Int = 0,
    @SerializedName("code") val code: String? = null,
    @SerializedName("name") val name: String? = null,
    @SerializedName("points") val points: Int = 0,
    @SerializedName("constellations") val constellations: List<CosmosConstellationDto> = emptyList()
)

data class CosmosConstellationDto(
    @SerializedName("id") val id: Int = 0,
    @SerializedName("code") val code: String? = null,
    @SerializedName("name") val name: String? = null,
    @SerializedName("sortOrder") val sortOrder: Int = 0,
    @SerializedName("starCount") val starCount: Int = 30,
    @SerializedName("unlockedStars") val unlockedStars: Int = 0,
    @SerializedName("requiredPoints") val requiredPoints: Int = 150,
    @SerializedName("progressValue") val progressValue: Double = 0.0,
    @SerializedName("status") val status: String? = null,
    @SerializedName("starCoordinates") val starCoordinates: String? = null,
    @SerializedName("starLines") val starLines: String? = null
)