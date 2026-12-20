package com.stellora.mobile.ui.screens

import androidx.compose.foundation.Canvas
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.outlined.AutoAwesome
import androidx.compose.material.icons.outlined.Bolt
import androidx.compose.material.icons.outlined.Lightbulb
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.stellora.mobile.R
import com.stellora.mobile.data.model.ConstellationItem
import com.stellora.mobile.ui.theme.*

private data class StarPoint(
    val xFraction: Float,
    val yFraction: Float,
    val isMajor: Boolean = false
)

private data class ConstellationPattern(
    val stars: List<StarPoint>,
    val edges: List<Pair<Int, Int>>
)

private val HEALTH_PATTERN = ConstellationPattern(
    stars = listOf(
        StarPoint(0.500f, 0.380f, isMajor = true),
        StarPoint(0.392f, 0.244f),
        StarPoint(0.242f, 0.265f),
        StarPoint(0.151f, 0.402f, isMajor = true),
        StarPoint(0.195f, 0.626f),
        StarPoint(0.328f, 0.775f),
        StarPoint(0.500f, 0.915f, isMajor = true),
        StarPoint(0.672f, 0.775f),
        StarPoint(0.805f, 0.626f),
        StarPoint(0.845f, 0.402f, isMajor = true),
        StarPoint(0.758f, 0.265f),
        StarPoint(0.608f, 0.244f),
        StarPoint(0.015f, 0.580f),
        StarPoint(0.275f, 0.580f),
        StarPoint(0.325f, 0.522f),
        StarPoint(0.368f, 0.662f),
        StarPoint(0.427f, 0.392f, isMajor = true),
        StarPoint(0.488f, 0.730f),
        StarPoint(0.541f, 0.499f),
        StarPoint(0.585f, 0.580f),
        StarPoint(1f, 0.580f),
        StarPoint(0.515f, 0.262f),
        StarPoint(0.385f, 0.222f),
        StarPoint(0.548f, 0.125f, isMajor = true),
        StarPoint(0.678f, 0.175f),
        StarPoint(0.875f, 0.142f, isMajor = true),
        StarPoint(0.875f, 0.245f),
        StarPoint(0.100f, 0.191f, isMajor = true),
        StarPoint(0.945f, 0.797f, isMajor = true),
        StarPoint(0.067f, 0.858f, isMajor = true)
    ),
    edges = listOf(
        0 to 1, 1 to 2, 2 to 3, 3 to 4, 4 to 5, 5 to 6,
        6 to 7, 7 to 8, 8 to 9, 9 to 10, 10 to 11, 11 to 0,
        12 to 13, 13 to 14, 14 to 15, 15 to 16, 16 to 17, 17 to 18, 18 to 19, 19 to 20,
        0 to 21, 21 to 22, 21 to 23, 23 to 24, 24 to 25, 25 to 26,
        2 to 27, 8 to 28, 12 to 29
    )
)

private val LEARNING_PATTERN = ConstellationPattern(
    stars = listOf(
        StarPoint(0.505f, 0.11f, isMajor = true),
        StarPoint(0.385f, 0.142f),
        StarPoint(0.615f, 0.142f),
        StarPoint(0.505f, 0.174f),
        StarPoint(0.613f, 0.262f),
        StarPoint(0.462f, 0.290f, isMajor = true),
        StarPoint(0.552f, 0.290f, isMajor = true),
        StarPoint(0.505f, 0.358f),
        StarPoint(0.39f, 0.367f),
        StarPoint(0.352f, 0.538f),
        StarPoint(0.384f, 0.665f),
        StarPoint(0.505f, 0.727f, isMajor = true),
        StarPoint(0.622f, 0.665f),
        StarPoint(0.667f, 0.538f),
        StarPoint(0.620f, 0.367f),
        StarPoint(0.505f, 0.521f),
        StarPoint(0.505f, 0.758f, isMajor = true),
        StarPoint(0.282f, 0.728f),
        StarPoint(0.112f, 0.745f),
        StarPoint(0.099f, 0.885f),
        StarPoint(0.282f, 0.873f),
        StarPoint(0.505f, 0.898f, isMajor = true),
        StarPoint(0.718f, 0.728f),
        StarPoint(0.902f, 0.745f),
        StarPoint(0.905f, 0.885f),
        StarPoint(0.718f, 0.873f),
        StarPoint(0.505f, 0.985f, isMajor = true),
        StarPoint(0.178f, 0.216f, isMajor = true),
        StarPoint(0.835f, 0.235f),
        StarPoint(0.745f, 0.03f)
    ),
    edges = listOf(
        0 to 1, 1 to 3, 3 to 2, 2 to 0, 2 to 4,
        3 to 5, 3 to 6, 5 to 7, 6 to 7,
        5 to 8, 8 to 9, 9 to 10, 10 to 11, 11 to 12, 12 to 13, 13 to 14, 14 to 6,
        7 to 15, 15 to 11,
        11 to 16, 16 to 17, 17 to 18, 18 to 19, 19 to 20, 20 to 21, 21 to 16,
        16 to 22, 22 to 23, 23 to 24, 24 to 25, 25 to 21, 21 to 26,
        1 to 27, 4 to 28, 0 to 29
    )
)

private val WORK_PATTERN = ConstellationPattern(
    stars = listOf(
        StarPoint(0.518f, 0.065f, isMajor = true),
        StarPoint(0.445f, 0.2f),
        StarPoint(0.591f, 0.2f),
        StarPoint(0.421f, 0.418f),
        StarPoint(0.615f, 0.418f),
        StarPoint(0.455f, 0.625f),
        StarPoint(0.580f, 0.625f),
        StarPoint(0.352f, 0.745f, isMajor = true),
        StarPoint(0.684f, 0.745f, isMajor = true),
        StarPoint(0.468f, 0.685f),
        StarPoint(0.568f, 0.685f),
        StarPoint(0.518f, 0.365f, isMajor = true),
        StarPoint(0.48f, 0.798f),
        StarPoint(0.556f, 0.798f),
        StarPoint(0.518f, 0.887f, isMajor = true),
        StarPoint(0.260f, 0.900f),
        StarPoint(0.362f, 0.895f),
        StarPoint(0.518f, 0.98f, isMajor = true),
        StarPoint(0.674f, 0.895f),
        StarPoint(0.776f, 0.900f),
        StarPoint(0.138f, 0.235f),
        StarPoint(0.198f, 0.155f, isMajor = true),
        StarPoint(0.263f, 0.235f),
        StarPoint(0.198f, 0.300f),
        StarPoint(0.768f, 0.021f),
        StarPoint(0.862f, 0.145f, isMajor = true),
        StarPoint(0.950f, 0.37f),
        StarPoint(0.059f, 0.555f),
        StarPoint(0.973f, 0.642f),
        StarPoint(0.845f, 0.565f)
    ),
    edges = listOf(
        0 to 1, 0 to 2, 1 to 3, 2 to 4, 3 to 5, 4 to 6,
        5 to 6, 5 to 7, 7 to 9, 6 to 8, 8 to 10, 9 to 10,
        0 to 11, 1 to 11, 2 to 11,
        9 to 12, 10 to 13, 12 to 14, 13 to 14,
        15 to 16, 16 to 17, 17 to 18, 18 to 19,
        20 to 21, 21 to 22, 22 to 23, 23 to 20, 22 to 1,
        0 to 24, 24 to 25, 25 to 26, 26 to 29, 29 to 4, 3 to 27, 8 to 28
    )
)

private val SELFDEV_PATTERN = ConstellationPattern(
    stars = listOf(
        StarPoint(0.500f, 0.025f, isMajor = true),
        StarPoint(0.455f, 0.085f),
        StarPoint(0.545f, 0.085f),
        StarPoint(0.500f, 0.160f, isMajor = true),
        StarPoint(0.600f, 0.198f),
        StarPoint(0.500f, 0.285f, isMajor = true),
        StarPoint(0.500f, 0.405f),
        StarPoint(0.500f, 0.525f),
        StarPoint(0.500f, 0.640f, isMajor = true),
        StarPoint(0.395f, 0.315f),
        StarPoint(0.265f, 0.230f),
        StarPoint(0.108f, 0.148f),
        StarPoint(0.025f, 0.282f, isMajor = true),
        StarPoint(0.195f, 0.405f),
        StarPoint(0.049f, 0.450f),
        StarPoint(0.255f, 0.480f),
        StarPoint(0.160f, 0.577f),
        StarPoint(0.355f, 0.515f),
        StarPoint(0.605f, 0.320f),
        StarPoint(0.735f, 0.230f),
        StarPoint(0.892f, 0.148f),
        StarPoint(0.980f, 0.285f, isMajor = true),
        StarPoint(0.805f, 0.405f),
        StarPoint(0.951f, 0.450f),
        StarPoint(0.745f, 0.480f),
        StarPoint(0.840f, 0.577f),
        StarPoint(0.645f, 0.515f),
        StarPoint(0.425f, 0.795f),
        StarPoint(0.575f, 0.795f),
        StarPoint(0.500f, 0.975f, isMajor = true)
    ),
    edges = listOf(
        0 to 1, 0 to 2, 1 to 3, 2 to 3, 3 to 4, 3 to 5,
        5 to 6, 6 to 7, 7 to 8,
        5 to 9, 9 to 10, 10 to 11, 11 to 12, 12 to 13, 13 to 14, 14 to 15, 15 to 16, 16 to 17, 17 to 7, 9 to 17,
        5 to 18, 18 to 19, 19 to 20, 20 to 21, 21 to 22, 22 to 23, 23 to 24, 24 to 25, 25 to 26, 26 to 7, 18 to 26,
        8 to 27, 8 to 28, 8 to 29, 27 to 29, 28 to 29
    )
)

private val RELATIONSHIPS_PATTERN = ConstellationPattern(
    stars = listOf(
        StarPoint(0.500f, 0.340f, isMajor = true),
        StarPoint(0.460f, 0.275f),
        StarPoint(0.405f, 0.235f, isMajor = true),
        StarPoint(0.250f, 0.332f),
        StarPoint(0.235f, 0.492f, isMajor = true),
        StarPoint(0.290f, 0.635f),
        StarPoint(0.395f, 0.730f),
        StarPoint(0.500f, 0.810f, isMajor = true),
        StarPoint(0.440f, 0.849f),
        StarPoint(0.135f, 0.857f),
        StarPoint(0.032f, 0.715f, isMajor = true),
        StarPoint(0.190f, 0.735f),
        StarPoint(0.260f, 0.650f),
        StarPoint(0.378f, 0.640f),
        StarPoint(0.330f, 0.545f),
        StarPoint(0.370f, 0.326f),
        StarPoint(0.540f, 0.275f),
        StarPoint(0.595f, 0.235f, isMajor = true),
        StarPoint(0.750f, 0.332f),
        StarPoint(0.765f, 0.492f, isMajor = true),
        StarPoint(0.710f, 0.635f),
        StarPoint(0.605f, 0.730f),
        StarPoint(0.560f, 0.849f),
        StarPoint(0.865f, 0.857f),
        StarPoint(0.968f, 0.715f, isMajor = true),
        StarPoint(0.810f, 0.735f),
        StarPoint(0.740f, 0.650f),
        StarPoint(0.622f, 0.640f),
        StarPoint(0.670f, 0.545f),
        StarPoint(0.630f, 0.326f)
    ),
    edges = listOf(
        0 to 1, 1 to 2, 2 to 3, 3 to 4, 4 to 5, 5 to 6, 6 to 7, 7 to 8, 8 to 9, 9 to 10, 10 to 11, 11 to 12, 12 to 13, 13 to 6, 6 to 14, 14 to 15, 15 to 0, 0 to 16, 16 to 17, 17 to 18, 18 to 19, 19 to 20, 20 to 21, 21 to 7, 7 to 22,22 to 23, 23 to 24, 24 to 25, 25 to 26, 26 to 27, 27 to 21, 21 to 28, 28 to 29, 29 to 0
    )
)

private val FINANCE_PATTERN = ConstellationPattern(
    stars = listOf(
        StarPoint(0.495f, 0.115f, isMajor = true),
        StarPoint(0.660f, 0.150f),
        StarPoint(0.782f, 0.235f),
        StarPoint(0.858f, 0.365f),
        StarPoint(0.878f, 0.515f, isMajor = true),
        StarPoint(0.858f, 0.625f),
        StarPoint(0.782f, 0.760f),
        StarPoint(0.660f, 0.850f),
        StarPoint(0.495f, 0.890f, isMajor = true),
        StarPoint(0.335f, 0.850f),
        StarPoint(0.212f, 0.760f),
        StarPoint(0.137f, 0.625f),
        StarPoint(0.122f, 0.515f, isMajor = true),
        StarPoint(0.142f, 0.365f),
        StarPoint(0.217f, 0.235f),
        StarPoint(0.335f, 0.150f),
        StarPoint(0.620f, 0.348f, isMajor = true),
        StarPoint(0.508f, 0.305f),
        StarPoint(0.427f, 0.380f),
        StarPoint(0.508f, 0.490f, isMajor = true),
        StarPoint(0.605f, 0.620f),
        StarPoint(0.495f, 0.680f),
        StarPoint(0.385f, 0.630f, isMajor = true),
        StarPoint(0.330f, 0.485f),
        StarPoint(0.675f, 0.485f),
        StarPoint(0.330f, 0.543f),
        StarPoint(0.675f, 0.543f),
        StarPoint(0.495f, 0.225f),
        StarPoint(0.098f, 0.044f, isMajor = true),
        StarPoint(0.937f, 0.965f)
    ),
    edges = listOf(
        0 to 1, 1 to 2, 2 to 3, 3 to 4, 4 to 5, 5 to 6, 6 to 7, 7 to 8,
        8 to 9, 9 to 10, 10 to 11, 11 to 12, 12 to 13, 13 to 14, 14 to 15, 15 to 0,
        16 to 17, 17 to 18, 18 to 19, 19 to 20, 20 to 21, 21 to 22,
        23 to 24, 25 to 26, 27 to 16, 12 to 28, 6 to 29
    )
)

private val HOME_PATTERN = ConstellationPattern(
    stars = listOf(
        StarPoint(0.500f, 0.305f, isMajor = true),
        StarPoint(0.205f, 0.565f),
        StarPoint(0.795f, 0.565f),
        StarPoint(0.255f, 0.565f),
        StarPoint(0.255f, 0.915f, isMajor = true),
        StarPoint(0.755f, 0.915f, isMajor = true),
        StarPoint(0.755f, 0.565f),
        StarPoint(0.500f, 0.507f, isMajor = true),
        StarPoint(0.500f, 0.715f, isMajor = true),
        StarPoint(0.362f, 0.703f),
        StarPoint(0.642f, 0.703f),
        StarPoint(0.458f, 0.915f),
        StarPoint(0.557f, 0.915f),
        StarPoint(0.655f, 0.345f),
        StarPoint(0.675f, 0.228f),
        StarPoint(0.625f, 0.130f),
        StarPoint(0.675f, 0.085f, isMajor = true),
        StarPoint(0.103f, 0.603f, isMajor = true),
        StarPoint(0.015f, 0.685f),
        StarPoint(0.203f, 0.685f),
        StarPoint(0.103f, 0.770f),
        StarPoint(0.103f, 0.915f),
        StarPoint(0.790f, 0.862f),
        StarPoint(0.830f, 0.810f),
        StarPoint(0.908f, 0.810f),
        StarPoint(0.974f, 0.810f),
        StarPoint(0.387f, 0.820f),
        StarPoint(0.089f, 0.110f, isMajor = true),
        StarPoint(0.215f, 0.030f),
        StarPoint(0.335f, 0.160f)
    ),
    edges = listOf(
        0 to 1, 0 to 2, 1 to 2, 3 to 4, 4 to 5, 5 to 6,
        0 to 7, 7 to 9, 7 to 10, 9 to 8, 10 to 8, 8 to 11, 8 to 12,
        0 to 13, 13 to 14, 14 to 15, 16 to 15,
        17 to 18, 17 to 19, 18 to 20, 19 to 20, 20 to 21, 21 to 4,
        5 to 22, 22 to 23, 23 to 24, 24 to 25, 27 to 28, 28 to 29, 29 to 0, 4 to 26, 11 to 26
    )
)

private val HOBBY_PATTERN = ConstellationPattern(
    stars = listOf(
        StarPoint(0.495f, 0.203f, isMajor = true),
        StarPoint(0.698f, 0.252f),
        StarPoint(0.870f, 0.385f),
        StarPoint(0.915f, 0.515f, isMajor = true),
        StarPoint(0.820f, 0.665f),
        StarPoint(0.635f, 0.770f),
        StarPoint(0.450f, 0.880f, isMajor = true),
        StarPoint(0.215f, 0.745f),
        StarPoint(0.093f, 0.515f, isMajor = true),
        StarPoint(0.220f, 0.305f),
        StarPoint(0.265f, 0.442f),
        StarPoint(0.380f, 0.348f),
        StarPoint(0.515f, 0.312f),
        StarPoint(0.653f, 0.358f),
        StarPoint(0.748f, 0.465f),
        StarPoint(0.410f, 0.743f),
        StarPoint(0.632f, 0.862f, isMajor = true),
        StarPoint(0.715f, 0.712f),
        StarPoint(0.900f, 0.315f, isMajor = true),
        StarPoint(0.858f, 0.060f, isMajor = true),
        StarPoint(0.732f, 0.093f),
        StarPoint(0.988f, 0.093f),
        StarPoint(0.815f, 0.220f),
        StarPoint(0.901f, 0.220f),
        StarPoint(0.052f, 0.050f, isMajor = true),
        StarPoint(0.160f, 0.012f),
        StarPoint(0.036f, 0.172f),
        StarPoint(0.145f, 0.205f),
        StarPoint(0.042f, 0.910f),
        StarPoint(0.267f, 0.822f, isMajor = true)
    ),
    edges = listOf(
        0 to 1, 1 to 2, 2 to 3, 3 to 4, 4 to 5, 5 to 6, 6 to 7, 7 to 8, 8 to 9, 9 to 0,
        10 to 11, 11 to 12, 12 to 13, 13 to 14, 8 to 10, 14 to 3, 15 to 5, 15 to 6, 15 to 7, 16 to 17, 17 to 18, 19 to 20, 19 to 21, 19 to 22, 22 to 20, 23 to 19, 23 to 22, 23 to 21, 24 to 25, 26 to 24, 27 to 26, 27 to 25,28 to 29, 29 to 7
    )
)

private val HARMONY_PATTERN = ConstellationPattern(
    stars = listOf(
        StarPoint(0.600f, 0.068f, isMajor = true),
        StarPoint(0.360f, 0.124f),
        StarPoint(0.235f, 0.258f, isMajor = true),
        StarPoint(0.235f, 0.620f),
        StarPoint(0.360f, 0.735f),
        StarPoint(0.575f, 0.785f, isMajor = true),
        StarPoint(0.395f, 0.655f),
        StarPoint(0.335f, 0.435f, isMajor = true),
        StarPoint(0.395f, 0.230f),
        StarPoint(0.557f, 0.802f),
        StarPoint(0.690f, 0.770f, isMajor = true),
        StarPoint(0.795f, 0.810f),
        StarPoint(0.858f, 0.875f),
        StarPoint(0.850f, 0.927f, isMajor = true),
        StarPoint(0.645f, 0.927f),
        StarPoint(0.470f, 0.910f),
        StarPoint(0.466f, 0.849f),
        StarPoint(0.070f, 0.670f),
        StarPoint(0.130f, 0.628f),
        StarPoint(0.230f, 0.620f, isMajor = true),
        StarPoint(0.289f, 0.662f),
        StarPoint(0.740f, 0.235f),
        StarPoint(0.795f, 0.185f),
        StarPoint(0.875f, 0.192f),
        StarPoint(0.931f, 0.229f),
        StarPoint(0.842f, 0.300f, isMajor = true),
        StarPoint(0.975f, 0.456f, isMajor = true),
        StarPoint(0.842f, 0.605f, isMajor = true),
        StarPoint(0.695f, 0.456f, isMajor = true),
        StarPoint(0.055f, 0.410f)
    ),
    edges = listOf(
        0 to 1, 1 to 2, 2 to 3, 3 to 4, 4 to 5, 5 to 6, 6 to 7, 7 to 8, 8 to 0,
        9 to 10, 10 to 11, 11 to 12, 12 to 13, 13 to 14, 14 to 15, 15 to 16, 16 to 9, 5 to 9,
        17 to 18, 18 to 19, 19 to 20, 3 to 20,
        21 to 22, 22 to 23, 23 to 24, 0 to 25,
        25 to 26, 26 to 27, 27 to 28, 28 to 25, 8 to 28, 2 to 29, 11 to 27
    )
)

@Composable
fun ConstellationDetailScreen(
    constellation: ConstellationItem,
    onBackClick: () -> Unit,
    onProfileClick: () -> Unit,
    onHomeClick: () -> Unit,
    onJournalClick: () -> Unit,
    onCheckClick: () -> Unit,
    onSpaceClick: () -> Unit,
    onPlannerClick: () -> Unit,
    onGoalClick: () -> Unit,
    onStatsClick: () -> Unit
) {
    var isPopupMenuVisible by remember { mutableStateOf(false) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(StelloraBackground)
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .statusBarsPadding()
                .verticalScroll(rememberScrollState())
                .padding(horizontal = 16.dp, vertical = 12.dp)
                .padding(bottom = 110.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp)
        ) {
            ConstellationDetailTopHeader(onProfileClick = onProfileClick)

            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier
                    .clip(RoundedCornerShape(8.dp))
                    .clickable { onBackClick() }
                    .padding(vertical = 4.dp)
            ) {
                Icon(
                    imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                    contentDescription = "Назад",
                    tint = Color(0xFFB79CFF),
                    modifier = Modifier.size(18.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(text = "Мій космос", fontSize = 15.sp, color = Color(0xFFB79CFF))
                Text(text = "  /  ", fontSize = 15.sp, color = Color(0xFF6B6290))
                Text(text = constellation.title, fontSize = 15.sp, fontWeight = FontWeight.Bold, color = Color.White)
            }

            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                Text(
                    text = "Сузір’я ${constellation.title}",
                    fontSize = 27.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color.White
                )

                val isDone = constellation.isCompleted
                val badgeBg = if (isDone) Color(0xFF22D38A).copy(alpha = 0.18f) else Color(0xFF4A2C0F)
                val badgeBorder = if (isDone) Color(0xFF22D38A).copy(alpha = 0.45f) else Color(0xFFA8670F)
                val badgeColor = if (isDone) Color(0xFF4ADE80) else Color(0xFFF5A31A)

                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier
                        .border(1.dp, badgeBorder, RoundedCornerShape(30.dp))
                        .background(badgeBg, RoundedCornerShape(30.dp))
                        .padding(horizontal = 12.dp, vertical = 5.dp)
                ) {
                    Icon(
                        imageVector = if (isDone) Icons.Default.Check else Icons.Outlined.AutoAwesome,
                        contentDescription = null,
                        tint = badgeColor,
                        modifier = Modifier.size(15.dp)
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        text = if (isDone) "Завершено" else "У процесі",
                        fontSize = 13.sp,
                        fontWeight = FontWeight.Bold,
                        color = badgeColor
                    )
                }
            }

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .aspectRatio(1.02f)
                    .border(1.4.dp, Color(0xFF5B3FB0), RoundedCornerShape(20.dp))
                    .clip(RoundedCornerShape(20.dp))
                    .background(Color(0xFF0E0A26)),
                contentAlignment = Alignment.Center
            ) {
                Image(
                    painter = painterResource(id = R.drawable.constellation_bg),
                    contentDescription = null,
                    modifier = Modifier
                        .fillMaxSize()
                        .alpha(0.35f),
                    contentScale = ContentScale.Crop
                )

                Image(
                    painter = painterResource(id = constellation.baseImageRes),
                    contentDescription = constellation.title,
                    modifier = Modifier.fillMaxSize(0.84f),
                    contentScale = ContentScale.Fit
                )

                val pattern = remember(constellation.id) {
                    when (constellation.id) {
                        "health" -> HEALTH_PATTERN
                        "learning" -> LEARNING_PATTERN
                        "work" -> WORK_PATTERN
                        "selfdev" -> SELFDEV_PATTERN
                        "relationships" -> RELATIONSHIPS_PATTERN
                        "finance" -> FINANCE_PATTERN
                        "home" -> HOME_PATTERN
                        "hobby" -> HOBBY_PATTERN
                        "harmony" -> HARMONY_PATTERN
                        else -> HEALTH_PATTERN
                    }
                }

                ProgressiveConstellationOverlay(
                    pattern = pattern,
                    litCount = constellation.litStars,
                    accentColor = constellation.accentColor,
                    modifier = Modifier.fillMaxSize(0.84f)
                )
            }

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .border(1.3.dp, Color(0xFF2E2552), RoundedCornerShape(20.dp))
                    .background(Color(0xFF17112F), RoundedCornerShape(20.dp))
                    .padding(18.dp)
            ) {
                Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.SpaceBetween,
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Text(text = "Прогрес сузір’я", fontSize = 17.sp, fontWeight = FontWeight.Bold, color = Color.White)
                        Text(text = "${constellation.progressPercent}%", fontSize = 25.sp, fontWeight = FontWeight.Bold, color = Color.White)
                    }

                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(10.dp)
                            .clip(RoundedCornerShape(5.dp))
                            .background(Color(0xFF252044))
                    ) {
                        Box(
                            modifier = Modifier
                                .fillMaxWidth(constellation.progressFraction)
                                .fillMaxHeight()
                                .background(
                                    color = if (constellation.isCompleted) Color(0xFF4ADE80) else constellation.accentColor,
                                    shape = RoundedCornerShape(5.dp)
                                )
                        )
                    }

                    Text(
                        text = "${constellation.litStars} / ${constellation.totalStars} зірок запалено",
                        fontSize = 15.sp,
                        color = Color(0xFFCFC8E3)
                    )
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .border(1.3.dp, Color(0xFF2E2552), RoundedCornerShape(20.dp))
                        .background(Color(0xFF17112F), RoundedCornerShape(20.dp))
                        .padding(16.dp)
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Box(
                            modifier = Modifier
                                .size(36.dp)
                                .background(Color(0xFFE6D86A).copy(alpha = 0.14f), RoundedCornerShape(10.dp)),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(imageVector = Icons.Outlined.Bolt, contentDescription = null, tint = Color(0xFFE6D86A), modifier = Modifier.size(20.dp))
                        }
                        Text(text = "Накопичено балів", fontSize = 13.5.sp, color = Color(0xFFB7AEDB))
                        Text(text = "${constellation.pointsEarned}", fontSize = 24.sp, fontWeight = FontWeight.Bold, color = Color.White)
                    }
                }

                Box(
                    modifier = Modifier
                        .weight(1f)
                        .border(1.3.dp, Color(0xFF2E2552), RoundedCornerShape(20.dp))
                        .background(Color(0xFF17112F), RoundedCornerShape(20.dp))
                        .padding(16.dp)
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Box(
                            modifier = Modifier
                                .size(36.dp)
                                .background(Color(0xFF22D38A).copy(alpha = 0.16f), RoundedCornerShape(10.dp)),
                            contentAlignment = Alignment.Center
                        ) {
                            Icon(imageVector = Icons.Default.Check, contentDescription = null, tint = Color(0xFF4ADE80), modifier = Modifier.size(20.dp))
                        }
                        Text(text = "Наступна зірка", fontSize = 13.5.sp, color = Color(0xFFB7AEDB))
                        Text(
                            text = constellation.pointsToNextStar?.let { "+$it балів" } ?: "—",
                            fontSize = 24.sp,
                            fontWeight = FontWeight.Bold,
                            color = if (constellation.pointsToNextStar != null) Color.White else Color(0xFF8F86B0)
                        )
                    }
                }
            }

            if (constellation.isCompleted) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.3.dp, Color(0xFF1F6B4A), RoundedCornerShape(20.dp))
                        .background(Color(0xFF17112F), RoundedCornerShape(20.dp))
                        .padding(18.dp)
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(
                                modifier = Modifier
                                    .size(38.dp)
                                    .background(Color(0xFF22D38A).copy(alpha = 0.16f), RoundedCornerShape(12.dp)),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(imageVector = Icons.Outlined.AutoAwesome, contentDescription = null, tint = Color(0xFF4ADE80), modifier = Modifier.size(20.dp))
                            }
                            Spacer(modifier = Modifier.width(12.dp))
                            Text(text = "Сузір’я завершено!", fontSize = 18.sp, fontWeight = FontWeight.Bold, color = Color.White)
                        }
                        Text(
                            text = "Усі ${constellation.totalStars} зірок запалено. Твої досягнення стали частиною персонального космосу.",
                            fontSize = 14.5.sp,
                            lineHeight = 20.sp,
                            color = Color(0xFFCFC8E3)
                        )
                    }
                }
            } else {
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.3.dp, Color(0xFF2E2552), RoundedCornerShape(20.dp))
                        .background(Color(0xFF17112F), RoundedCornerShape(20.dp))
                        .padding(18.dp)
                ) {
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        Row(verticalAlignment = Alignment.CenterVertically) {
                            Box(
                                modifier = Modifier
                                    .size(38.dp)
                                    .background(Color(0xFFB06CF5).copy(alpha = 0.16f), RoundedCornerShape(12.dp)),
                                contentAlignment = Alignment.Center
                            ) {
                                Icon(
                                    imageVector = Icons.Outlined.Lightbulb,
                                    contentDescription = null,
                                    tint = Color(0xFFC084FC),
                                    modifier = Modifier.size(20.dp)
                                )
                            }
                            Spacer(modifier = Modifier.width(12.dp))
                            Text(
                                text = "Як розвивати сузір’я?",
                                fontSize = 18.sp,
                                fontWeight = FontWeight.Bold,
                                color = Color.White
                            )
                        }
                        Text(
                            text = "Виконуй завдання, звички та цілі категорії «${constellation.title}».",
                            fontSize = 14.5.sp,
                            lineHeight = 20.sp,
                            color = Color(0xFFCFC8E3)
                        )
                    }
                }
            }
        }

        SpaceBottomNavigation(
            isPopupMenuVisible = isPopupMenuVisible,
            onTogglePopup = { isPopupMenuVisible = !isPopupMenuVisible },
            onDismissPopup = { isPopupMenuVisible = false },
            onHomeClick = onHomeClick,
            onJournalClick = onJournalClick,
            onCheckClick = onCheckClick,
            onSpaceClick = onSpaceClick,
            onPlannerClick = onPlannerClick,
            onGoalClick = onGoalClick,
            onStatsClick = onStatsClick,
            onProfileClick = onProfileClick
        )
    }
}

@Composable
private fun ProgressiveConstellationOverlay(
    pattern: ConstellationPattern,
    litCount: Int,
    accentColor: Color,
    modifier: Modifier = Modifier
) {
    Canvas(modifier = modifier) {
        val stars = pattern.stars

        pattern.edges.forEach { (fromIdx, toIdx) ->
            if (fromIdx < litCount && toIdx < litCount && fromIdx in stars.indices && toIdx in stars.indices) {
                val start = Offset(size.width * stars[fromIdx].xFraction, size.height * stars[fromIdx].yFraction)
                val end = Offset(size.width * stars[toIdx].xFraction, size.height * stars[toIdx].yFraction)

                drawLine(
                    color = accentColor.copy(alpha = 0.45f),
                    start = start,
                    end = end,
                    strokeWidth = 3.2.dp.toPx(),
                    cap = StrokeCap.Round
                )
                drawLine(
                    color = Color.White.copy(alpha = 0.85f),
                    start = start,
                    end = end,
                    strokeWidth = 1.1.dp.toPx(),
                    cap = StrokeCap.Round
                )
            }
        }

        stars.forEachIndexed { index, star ->
            if (index < litCount) {
                val center = Offset(size.width * star.xFraction, size.height * star.yFraction)
                val glowRadius = if (star.isMajor) 14.dp.toPx() else 9.dp.toPx()
                val coreRadius = if (star.isMajor) 3.2.dp.toPx() else 2.2.dp.toPx()

                drawCircle(
                    brush = Brush.radialGradient(
                        colors = listOf(
                            accentColor.copy(alpha = 0.8f),
                            accentColor.copy(alpha = 0.25f),
                            Color.Transparent
                        ),
                        center = center,
                        radius = glowRadius
                    ),
                    radius = glowRadius,
                    center = center
                )

                if (star.isMajor) {
                    val rayLen = 8.dp.toPx()
                    val rayWidth = 1.6.dp.toPx()
                    val diamondPath = Path().apply {
                        moveTo(center.x, center.y - rayLen)
                        lineTo(center.x + rayWidth, center.y)
                        lineTo(center.x, center.y + rayLen)
                        lineTo(center.x - rayWidth, center.y)
                        close()
                        moveTo(center.x - rayLen, center.y)
                        lineTo(center.x, center.y + rayWidth)
                        lineTo(center.x + rayLen, center.y)
                        lineTo(center.x, center.y - rayWidth)
                        close()
                    }
                    drawPath(path = diamondPath, color = Color.White.copy(alpha = 0.95f))
                }

                drawCircle(
                    color = Color.White,
                    radius = coreRadius,
                    center = center
                )
            }
        }
    }
}

@Composable
private fun ConstellationDetailTopHeader(onProfileClick: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .padding(top = 12.dp)
            .height(52.dp)
            .background(StelloraHeaderBg, RoundedCornerShape(10.dp))
            .border(1.dp, StelloraBorderPurple, RoundedCornerShape(10.dp))
            .padding(horizontal = 16.dp),
        verticalAlignment = Alignment.CenterVertically,
        horizontalArrangement = Arrangement.SpaceBetween
    ) {
        Box(contentAlignment = Alignment.CenterStart) {
            Text(
                text = "Stellora",
                fontSize = 18.sp,
                fontWeight = FontWeight.Medium,
                color = StelloraSubtextPurple
            )
            Image(
                painter = painterResource(id = R.drawable.star_icon),
                contentDescription = null,
                modifier = Modifier
                    .size(50.dp)
                    .offset(x = 35.dp, y = (-9).dp)
            )
        }

        Box(
            modifier = Modifier
                .size(36.dp)
                .border(1.dp, StelloraDeepPurple, CircleShape)
                .background(StelloraDeepPurple, CircleShape)
                .clickable { onProfileClick() },
            contentAlignment = Alignment.Center
        ) {
            Image(
                painter = painterResource(id = R.drawable.ic_profile_user),
                contentDescription = null,
                modifier = Modifier.size(20.dp)
            )
        }
    }
}