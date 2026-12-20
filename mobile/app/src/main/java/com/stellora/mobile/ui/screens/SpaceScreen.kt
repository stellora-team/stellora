package com.stellora.mobile.ui.screens

import androidx.annotation.DrawableRes
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.outlined.TouchApp
import androidx.compose.material3.Icon
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.stellora.mobile.R
import com.stellora.mobile.data.model.ConstellationItem
import com.stellora.mobile.ui.theme.*
import com.stellora.mobile.viewmodel.SpaceViewModel
import kotlin.math.PI
import kotlin.math.cos
import kotlin.math.sin
import androidx.compose.ui.zIndex
import androidx.compose.ui.platform.LocalContext

@Composable
fun SpaceScreen(
    onProfileClick: () -> Unit = {},
    onHomeClick: () -> Unit = {},
    onJournalClick: () -> Unit = {},
    onCheckClick: () -> Unit = {},
    onPlannerClick: () -> Unit = {},
    onGoalClick: () -> Unit = {},
    onStatsClick: () -> Unit = {},
    onConstellationOpen: (String) -> Unit = {},
    spaceViewModel: SpaceViewModel = viewModel()
) {
    var isPopupMenuVisible by remember { mutableStateOf(false) }

    val context = LocalContext.current
    LaunchedEffect(Unit) {
        spaceViewModel.loadCosmos(context)
        spaceViewModel.syncCosmos(context)
    }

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
            SpaceTopHeader(onProfileClick = onProfileClick)

            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Text(
                        text = "Мій космос",
                        fontSize = 28.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color.White
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                    Image(
                        painter = painterResource(id = R.drawable.star_icon),
                        contentDescription = null,
                        modifier = Modifier.size(24.dp)
                    )
                }
                Text(
                    text = "Карта сузір’їв",
                    fontSize = 15.sp,
                    color = Color(0xFFB7AEDB)
                )
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                SpaceStatMiniCard(
                    value = spaceViewModel.totalSpheresCount.toString(),
                    label = "Сфер\nжиття",
                    iconRes = R.drawable.ic_space_spheres,
                    modifier = Modifier.weight(1f)
                )
                SpaceStatMiniCard(
                    value = spaceViewModel.totalLitStarsCount.toString(),
                    label = "Запалених\nзірок",
                    iconRes = R.drawable.ic_space_stars,
                    modifier = Modifier.weight(1f)
                )
                SpaceStatMiniCard(
                    value = spaceViewModel.completedConstellationsCount.toString(),
                    label = "Завершених\nсузір’їв",
                    iconRes = R.drawable.ic_space_completed,
                    modifier = Modifier.weight(1f)
                )
            }

            ConstellationSkyDisc(
                constellations = spaceViewModel.constellations,
                onConstellationClick = { item ->
                    spaceViewModel.selectConstellation(item.id)
                    onConstellationOpen(item.id)
                }
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.Center,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Icon(
                    imageVector = Icons.Outlined.TouchApp,
                    contentDescription = null,
                    tint = Color(0xFF8F86B0),
                    modifier = Modifier.size(16.dp)
                )
                Spacer(modifier = Modifier.width(6.dp))
                Text(
                    text = "Натисни на сузір’я, щоб відкрити деталі",
                    fontSize = 13.sp,
                    color = Color(0xFF8F86B0)
                )
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(
                    text = "Сфери життя",
                    fontSize = 21.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color.White
                )
                Text(
                    text = "${spaceViewModel.totalSpheresCount} сузір’їв",
                    fontSize = 14.sp,
                    color = Color(0xFFB7AEDB)
                )
            }

            val rows = spaceViewModel.constellations.chunked(3)
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                rows.forEach { rowItems ->
                    Row(
                        modifier = Modifier.fillMaxWidth(),
                        horizontalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        rowItems.forEach { item ->
                            ConstellationGridTile(
                                item = item,
                                modifier = Modifier.weight(1f),
                                onClick = {
                                    spaceViewModel.selectConstellation(item.id)
                                    onConstellationOpen(item.id)
                                }
                            )
                        }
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
            onSpaceClick = {},
            onPlannerClick = onPlannerClick,
            onGoalClick = onGoalClick,
            onStatsClick = onStatsClick,
            onProfileClick = onProfileClick
        )
    }
}

@Composable
private fun SpaceStatMiniCard(
    value: String,
    label: String,
    @DrawableRes iconRes: Int,
    modifier: Modifier = Modifier
) {
    Box(
        modifier = modifier
            .border(1.2.dp, Color(0xFF3A2D6A), RoundedCornerShape(16.dp))
            .background(Color(0xFF17112F), RoundedCornerShape(16.dp))
            .padding(12.dp)
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                Image(
                    painter = painterResource(id = iconRes),
                    contentDescription = null,
                    modifier = Modifier.size(32.dp)
                )
                Text(
                    text = value,
                    fontSize = 22.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color.White
                )
            }
            Text(
                text = label,
                fontSize = 12.sp,
                lineHeight = 15.sp,
                color = Color(0xFFB7AEDB)
            )
        }
    }
}

@Composable
private fun ConstellationSkyDisc(
    constellations: List<ConstellationItem>,
    onConstellationClick: (ConstellationItem) -> Unit
) {
    val centerItem = constellations.find { it.id == "harmony" }
    val ringOrder = listOf("health", "learning", "work", "selfdev", "relationships", "finance", "home", "hobby")
    val ringItems = ringOrder.mapNotNull { id -> constellations.find { it.id == id } }

    BoxWithConstraints(
        modifier = Modifier
            .fillMaxWidth()
            .aspectRatio(1f)
            .clip(RoundedCornerShape(22.dp)),
        contentAlignment = Alignment.Center
    ) {
        val boxSize = maxWidth
        val orbitRadiusDp = boxSize * 0.295f
        val itemSizeDp = boxSize * 0.22f

        Image(
            painter = painterResource(id = R.drawable.cosmos_map_bg),
            contentDescription = null,
            modifier = Modifier
                .fillMaxSize()
                .zIndex(0f),
            contentScale = ContentScale.FillBounds
        )

        ringItems.forEachIndexed { index, item ->
            val angleDeg = -90.0 + index * (360.0 / ringItems.size)
            val angleRad = angleDeg * PI / 180.0
            val offsetX = (orbitRadiusDp.value * cos(angleRad)).dp
            val offsetY = (orbitRadiusDp.value * sin(angleRad)).dp

            Box(
                modifier = Modifier
                    .zIndex(1f)
                    .offset(x = offsetX, y = offsetY)
                    .size(itemSizeDp)
                    .clickable(
                        indication = null,
                        interactionSource = remember { MutableInteractionSource() }
                    ) { onConstellationClick(item) },
                contentAlignment = Alignment.Center
            ) {
                Image(
                    painter = painterResource(id = item.currentImageRes),
                    contentDescription = item.title,
                    modifier = Modifier.fillMaxSize(),
                    contentScale = ContentScale.Fit
                )
            }
        }

        if (centerItem != null) {
            Box(
                modifier = Modifier
                    .zIndex(1f)
                    .size(itemSizeDp * 1.18f)
                    .clickable(
                        indication = null,
                        interactionSource = remember { MutableInteractionSource() }
                    ) { onConstellationClick(centerItem) },
                contentAlignment = Alignment.Center
            ) {
                Image(
                    painter = painterResource(id = centerItem.currentImageRes),
                    contentDescription = centerItem.title,
                    modifier = Modifier.fillMaxSize(),
                    contentScale = ContentScale.Fit
                )
            }
        }
    }
}

@Composable
private fun ConstellationGridTile(
    item: ConstellationItem,
    modifier: Modifier = Modifier,
    onClick: () -> Unit
) {
    Box(
        modifier = modifier
            .border(1.2.dp, Color(0xFF2E2552), RoundedCornerShape(16.dp))
            .background(Color(0xFF17112F), RoundedCornerShape(16.dp))
            .clip(RoundedCornerShape(16.dp))
            .clickable { onClick() }
            .padding(8.dp)
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .aspectRatio(1f)
                    .clip(RoundedCornerShape(12.dp))
                    .background(Color(0xFF0B0720)),
                contentAlignment = Alignment.Center
            ) {
                Image(
                    painter = painterResource(id = item.currentImageRes),
                    contentDescription = item.title,
                    modifier = Modifier.fillMaxSize(0.84f),
                    contentScale = ContentScale.Fit
                )

                if (item.isCompleted) {
                    Image(
                        painter = painterResource(id = R.drawable.ic_constellation_done),
                        contentDescription = "Завершено",
                        modifier = Modifier
                            .align(Alignment.TopEnd)
                            .padding(6.dp)
                            .size(18.dp)
                    )
                } else {
                    Box(
                        modifier = Modifier
                            .align(Alignment.TopEnd)
                            .padding(7.dp)
                            .size(12.dp)
                            .border(1.2.dp, Color(0xFF4A3D85), CircleShape)
                    )
                }
            }

            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.padding(horizontal = 2.dp)
            ) {
                Box(
                    modifier = Modifier
                        .size(7.dp)
                        .background(item.accentColor, CircleShape)
                )
                Spacer(modifier = Modifier.width(5.dp))
                Text(
                    text = item.title,
                    fontSize = 12.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color.White,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 2.dp),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = if (item.isCompleted) "Завершено" else "У процесі",
                    fontSize = 10.5.sp,
                    fontWeight = FontWeight.Bold,
                    color = item.accentColor
                )
                Text(
                    text = "${item.litStars}/${item.totalStars}",
                    fontSize = 10.5.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color(0xFFE9E5F7)
                )
            }

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(4.dp)
                    .clip(RoundedCornerShape(2.dp))
                    .background(Color(0xFF252044))
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth(item.progressFraction)
                        .fillMaxHeight()
                        .background(item.accentColor, RoundedCornerShape(2.dp))
                )
            }
        }
    }
}

@Composable
private fun SpaceTopHeader(onProfileClick: () -> Unit) {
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

@Composable
fun BoxScope.SpaceBottomNavigation(
    isPopupMenuVisible: Boolean,
    onTogglePopup: () -> Unit,
    onDismissPopup: () -> Unit,
    onHomeClick: () -> Unit,
    onJournalClick: () -> Unit,
    onCheckClick: () -> Unit,
    onSpaceClick: () -> Unit,
    onPlannerClick: () -> Unit,
    onGoalClick: () -> Unit,
    onStatsClick: () -> Unit,
    onProfileClick: () -> Unit
) {
    if (isPopupMenuVisible) {
        Box(
            modifier = Modifier
                .fillMaxSize()
                .clickable(
                    indication = null,
                    interactionSource = remember { MutableInteractionSource() }
                ) { onDismissPopup() }
        ) {
            Box(
                modifier = Modifier
                    .align(Alignment.BottomEnd)
                    .padding(bottom = 85.dp, end = 16.dp)
                    .width(70.dp)
                    .background(StelloraCardDark, RoundedCornerShape(16.dp))
                    .border(1.dp, StelloraBorderPurple, RoundedCornerShape(16.dp))
                    .padding(vertical = 12.dp)
            ) {
                Column(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.spacedBy(16.dp)
                ) {
                    Box(modifier = Modifier.size(40.dp).clip(CircleShape).clickable { onDismissPopup(); onPlannerClick() }, contentAlignment = Alignment.Center) {
                        Image(painter = painterResource(id = R.drawable.ic_popup_planner), contentDescription = "Планувальник", modifier = Modifier.size(24.dp))
                    }
                    Box(modifier = Modifier.size(40.dp).clip(CircleShape).clickable { onDismissPopup(); onGoalClick() }, contentAlignment = Alignment.Center) {
                        Image(painter = painterResource(id = R.drawable.ic_popup_goal), contentDescription = "Ціль", modifier = Modifier.size(24.dp))
                    }
                    Box(modifier = Modifier.size(40.dp).clip(CircleShape).clickable { onDismissPopup(); onStatsClick() }, contentAlignment = Alignment.Center) {
                        Image(painter = painterResource(id = R.drawable.ic_popup_stats), contentDescription = "Статистика", modifier = Modifier.size(24.dp))
                    }
                    Box(modifier = Modifier.size(40.dp).clip(CircleShape).clickable { onDismissPopup(); onProfileClick() }, contentAlignment = Alignment.Center) {
                        Image(painter = painterResource(id = R.drawable.ic_popup_profile), contentDescription = "Профіль", modifier = Modifier.size(24.dp))
                    }
                }
            }
        }
    }

    Box(
        modifier = Modifier
            .align(Alignment.BottomCenter)
            .fillMaxWidth()
            .padding(horizontal = 16.dp, vertical = 16.dp)
            .height(65.dp)
            .background(StelloraCardDark, RoundedCornerShape(32.dp))
            .border(1.4.dp, StelloraBorderPurple, RoundedCornerShape(32.dp))
            .padding(horizontal = 12.dp),
        contentAlignment = Alignment.Center
    ) {
        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceAround,
            verticalAlignment = Alignment.CenterVertically
        ) {
            NavItem(iconRes = R.drawable.ic_nav_home, isSelected = false, onClick = { onDismissPopup(); onHomeClick() })
            NavItem(iconRes = R.drawable.ic_nav_journal, isSelected = false, onClick = { onDismissPopup(); onJournalClick() })
            NavItem(iconRes = R.drawable.ic_nav_check, isSelected = false, onClick = { onDismissPopup(); onCheckClick() })
            NavItem(iconRes = R.drawable.ic_nav_star, isSelected = !isPopupMenuVisible, onClick = { onDismissPopup(); onSpaceClick() })

            Box(
                modifier = Modifier
                    .size(width = if (isPopupMenuVisible) 54.dp else 40.dp, height = 44.dp)
                    .clip(RoundedCornerShape(22.dp))
                    .then(
                        if (isPopupMenuVisible) {
                            Modifier
                                .background(StelloraPrimaryPurple.copy(alpha = 0.5f), RoundedCornerShape(22.dp))
                                .border(1.dp, StelloraBorderPurple, RoundedCornerShape(22.dp))
                        } else Modifier
                    )
                    .clickable { onTogglePopup() },
                contentAlignment = Alignment.Center
            ) {
                Image(painter = painterResource(id = R.drawable.ic_nav_menu), contentDescription = null, modifier = Modifier.size(20.dp))
            }
        }
    }
}