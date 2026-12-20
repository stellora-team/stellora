package com.stellora.mobile.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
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
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import com.stellora.mobile.R
import com.stellora.mobile.ui.theme.*
import com.stellora.mobile.viewmodel.FocusHistoryRecord
import com.stellora.mobile.viewmodel.FocusTab
import com.stellora.mobile.viewmodel.FocusTaskItem
import com.stellora.mobile.viewmodel.FocusUiState
import com.stellora.mobile.viewmodel.FocusViewModel
import com.stellora.mobile.viewmodel.SessionStatus
import kotlin.math.cos
import kotlin.math.sin
import androidx.compose.ui.platform.LocalContext

private val BgDeep = Color(0xFF0E0A26)
private val CardBg = Color(0xFF17112F)
private val CardBorder = Color(0xFF2E2552)
private val AccentPurple = Color(0xFF9B3DF5)
private val AccentPink = Color(0xFFC84CF2)
private val TextSecondary = Color(0xFFB7AEDB)
private val GreenOk = Color(0xFF4ADE80)
private val AmberWarn = Color(0xFFFBBF24)
private val RedCancel = Color(0xFFFF7A92)

@Composable
fun FocusScreen(
    focusViewModel: FocusViewModel,
    onOpenHistory: () -> Unit = {},
    onProfileClick: () -> Unit = {},
    onHomeClick: () -> Unit = {},
    onJournalClick: () -> Unit = {},
    onCheckClick: () -> Unit = {},
    onSpaceClick: () -> Unit = {},
    onPlannerClick: () -> Unit = {},
    onStatsClick: () -> Unit = {},
    modifier: Modifier = Modifier
) {
    val state by focusViewModel.uiState.collectAsState()
    val scrollState = rememberScrollState()
    var isPopupMenuVisible by remember { mutableStateOf(false) }
    val context = LocalContext.current

    LaunchedEffect(Unit) {
        focusViewModel.initSession(context)
    }

    Box(
        modifier = modifier
            .fillMaxSize()
            .background(BgDeep)
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(scrollState)
                .statusBarsPadding()
                .padding(horizontal = 16.dp, vertical = 12.dp)
                .padding(bottom = 112.dp)
        ) {
            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(top = 8.dp)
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

            Spacer(modifier = Modifier.height(12.dp))

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(97.dp)
                    .clip(RoundedCornerShape(12.dp))
                    .border(0.8.dp, Color(0xFF65418E), RoundedCornerShape(12.dp))
            ) {
                Image(
                    painter = painterResource(id = R.drawable.back_space_banner),
                    contentDescription = null,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.fillMaxSize()
                )
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(BgDeep.copy(alpha = 0.42f))
                )
                Row(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(horizontal = 21.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Text(
                        text = "Фокус-сесія",
                        color = Color.White,
                        fontWeight = FontWeight.Bold,
                        fontSize = 28.sp
                    )
                    Image(
                        painter = painterResource(id = R.drawable.ic_focus_sparkle_star),
                        contentDescription = null,
                        modifier = Modifier.size(20.dp)
                    )
                }
            }

            Spacer(modifier = Modifier.height(14.dp))

            FocusSegmentedTabs(
                selectedTab = state.selectedTab,
                onSelect = { tab -> focusViewModel.selectTab(tab) }
            )

            Spacer(modifier = Modifier.height(16.dp))

            when (state.selectedTab) {
                FocusTab.TIMER -> FocusTimerContent(
                    state = state,
                    onToggleDropdown = focusViewModel::toggleTaskDropdown,
                    onSelectTask = focusViewModel::selectTask,
                    onSelectDuration = focusViewModel::selectDuration,
                    onStartOrResume = focusViewModel::startOrResume,
                    onPause = focusViewModel::pause,
                    onRequestFinish = focusViewModel::requestEarlyFinish
                )

                FocusTab.HISTORY -> FocusHistoryContent(
                    records = state.history,
                    onGoToTimer = { focusViewModel.selectTab(FocusTab.TIMER) }
                )
            }
        }

        if (isPopupMenuVisible) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .clickable(
                        indication = null,
                        interactionSource = remember { MutableInteractionSource() }
                    ) { isPopupMenuVisible = false }
            ) {
                Box(
                    modifier = Modifier
                        .align(Alignment.BottomEnd)
                        .padding(bottom = 92.dp, end = 16.dp)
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
                        Box(
                            modifier = Modifier.size(40.dp).clip(CircleShape)
                                .clickable { isPopupMenuVisible = false; onPlannerClick() },
                            contentAlignment = Alignment.Center
                        ) {
                            Image(painter = painterResource(id = R.drawable.ic_popup_planner), contentDescription = "Планувальник", modifier = Modifier.size(24.dp))
                        }
                        Box(
                            modifier = Modifier.size(40.dp).clip(CircleShape)
                                .clickable { isPopupMenuVisible = false; focusViewModel.selectTab(FocusTab.TIMER) },
                            contentAlignment = Alignment.Center
                        ) {
                            Image(painter = painterResource(id = R.drawable.ic_popup_goal), contentDescription = "Фокус", modifier = Modifier.size(24.dp))
                        }
                        Box(
                            modifier = Modifier.size(40.dp).clip(CircleShape)
                                .clickable { isPopupMenuVisible = false; onStatsClick() },
                            contentAlignment = Alignment.Center
                        ) {
                            Image(painter = painterResource(id = R.drawable.ic_popup_stats), contentDescription = "Статистика", modifier = Modifier.size(24.dp))
                        }
                        Box(
                            modifier = Modifier.size(40.dp).clip(CircleShape)
                                .clickable { isPopupMenuVisible = false; onProfileClick() },
                            contentAlignment = Alignment.Center
                        ) {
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
                .navigationBarsPadding()
                .padding(horizontal = 16.dp, vertical = 14.dp)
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
                NavItem(
                    iconRes = R.drawable.ic_nav_home,
                    isSelected = false,
                    onClick = { isPopupMenuVisible = false; onHomeClick() }
                )
                NavItem(
                    iconRes = R.drawable.ic_nav_journal,
                    isSelected = false,
                    onClick = { isPopupMenuVisible = false; onJournalClick() }
                )
                NavItem(
                    iconRes = R.drawable.ic_nav_check,
                    isSelected = false,
                    onClick = { isPopupMenuVisible = false; onCheckClick() }
                )
                NavItem(
                    iconRes = R.drawable.ic_nav_star,
                    isSelected = false,
                    onClick = { isPopupMenuVisible = false; onSpaceClick() }
                )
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
                        .clickable { isPopupMenuVisible = !isPopupMenuVisible },
                    contentAlignment = Alignment.Center
                ) {
                    Image(
                        painter = painterResource(id = R.drawable.ic_nav_menu),
                        contentDescription = null,
                        modifier = Modifier.size(20.dp)
                    )
                }
            }
        }

        if (state.showEarlyFinishDialog) {
            EarlyFinishDialog(
                durationMinutes = state.selectedDurationMinutes,
                elapsedSeconds = state.elapsedSeconds,
                onContinue = focusViewModel::dismissEarlyFinishDialog,
                onFinish = focusViewModel::confirmEarlyFinish
            )
        }
    }
}

@Composable
private fun FocusSegmentedTabs(
    selectedTab: FocusTab,
    onSelect: (FocusTab) -> Unit
) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
            .height(48.dp)
            .clip(RoundedCornerShape(14.dp))
            .background(Color(0xFF140F2C))
            .border(1.dp, Color(0xFF3A2D6A), RoundedCornerShape(14.dp))
            .padding(3.dp)
    ) {
        FocusTab.entries.forEach { tab ->
            val selected = tab == selectedTab
            val (label, iconRes) = if (tab == FocusTab.TIMER) {
                "Таймер" to R.drawable.ic_focus_timer_tab
            } else {
                "Історія" to R.drawable.ic_focus_history_list
            }
            Row(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxHeight()
                    .clip(RoundedCornerShape(11.dp))
                    .then(
                        if (selected) {
                            Modifier.background(Brush.horizontalGradient(listOf(AccentPurple, AccentPink)))
                        } else Modifier
                    )
                    .clickable { onSelect(tab) },
                horizontalArrangement = Arrangement.Center,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Image(
                    painter = painterResource(id = iconRes),
                    contentDescription = null,
                    modifier = Modifier.size(16.dp)
                )
                Spacer(modifier = Modifier.width(6.dp))
                Text(
                    text = label,
                    color = Color.White,
                    fontWeight = FontWeight.Bold,
                    fontSize = 15.5.sp
                )
            }
        }
    }
}

@Composable
private fun FocusTimerContent(
    state: FocusUiState,
    onToggleDropdown: () -> Unit,
    onSelectTask: (String?) -> Unit,
    onSelectDuration: (Int) -> Unit,
    onStartOrResume: () -> Unit,
    onPause: () -> Unit,
    onRequestFinish: () -> Unit
) {
    Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(14.dp)
    ) {
        Text(
            text = "На чому зосередимося?",
            color = Color.White,
            fontWeight = FontWeight.Bold,
            fontSize = 15.5.sp
        )

        Box {
            TaskSelectorCard(
                task = state.selectedTask,
                enabled = !state.isRunning,
                onClick = onToggleDropdown
            )

            if (state.isTaskDropdownOpen) {
                TaskDropdownMenu(
                    tasks = state.tasks,
                    selectedId = state.selectedTaskId,
                    onSelect = onSelectTask,
                    modifier = Modifier.padding(top = 68.dp)
                )
            }
        }

        TimerDialPanel(
            remainingSeconds = state.remainingSeconds,
            durationMinutes = state.selectedDurationMinutes,
            progressFraction = state.progressFraction,
            isRunning = state.isRunning,
            isPaused = state.isPaused,
            onStartOrResume = onStartOrResume,
            onPause = onPause,
            onRequestFinish = onRequestFinish
        )

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Text(
                text = "Тривалість сесії",
                color = Color.White,
                fontWeight = FontWeight.Bold,
                fontSize = 15.5.sp
            )
            if (state.isRunning) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Image(
                        painter = painterResource(id = R.drawable.ic_focus_lock_badge),
                        contentDescription = null,
                        modifier = Modifier.size(13.dp)
                    )
                    Text(
                        text = "Недоступно",
                        color = Color(0xFF8F86B0),
                        fontSize = 12.5.sp
                    )
                }
            }
        }

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            state.durationsMinutes.forEach { minutes ->
                val active = minutes == state.selectedDurationMinutes
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .height(48.dp)
                        .clip(RoundedCornerShape(12.dp))
                        .then(
                            if (active) {
                                Modifier.background(Brush.horizontalGradient(listOf(AccentPurple, AccentPink)))
                            } else {
                                Modifier
                                    .background(Color(0xFF1D1640))
                                    .border(1.dp, Color(0xFF3A2D6A), RoundedCornerShape(12.dp))
                            }
                        )
                        .clickable(enabled = !state.isRunning) { onSelectDuration(minutes) },
                    contentAlignment = Alignment.Center
                ) {
                    Text(
                        text = "$minutes хв",
                        color = if (active) Color.White else Color(0xFF6F679A),
                        fontWeight = if (active) FontWeight.Bold else FontWeight.Normal,
                        fontSize = 15.5.sp
                    )
                }
            }
        }

        Surface(
            color = Color(0xFF1A1236),
            shape = RoundedCornerShape(16.dp),
            border = BorderStroke(1.3.dp, Color(0xFF4A3590)),
            modifier = Modifier.fillMaxWidth()
        ) {
            Row(
                modifier = Modifier.padding(16.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Image(
                    painter = painterResource(id = R.drawable.ic_focus_clock_badge),
                    contentDescription = null,
                    modifier = Modifier.size(38.dp).clip(CircleShape)
                )
                Column {
                    Text(
                        text = "Маленький крок",
                        color = Color.White,
                        fontWeight = FontWeight.Bold,
                        fontSize = 16.sp
                    )
                    Text(
                        text = "Вимкни відволікання та присвяти цей час одній справі.",
                        color = Color(0xFFCFC8E3),
                        fontSize = 14.sp,
                        lineHeight = 18.sp
                    )
                }
            }
        }
    }
}

@Composable
private fun TimerDialPanel(
    remainingSeconds: Int,
    durationMinutes: Int,
    progressFraction: Float,
    isRunning: Boolean,
    isPaused: Boolean,
    onStartOrResume: () -> Unit,
    onPause: () -> Unit,
    onRequestFinish: () -> Unit
) {
    val mins = remainingSeconds / 60
    val secs = remainingSeconds % 60
    val formattedTime = "%02d:%02d".format(mins, secs)

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(430.dp)
            .clip(RoundedCornerShape(48.dp))
            .border(1.4.dp, Color(0xFF5B3FB0), RoundedCornerShape(48.dp)),
        contentAlignment = Alignment.Center
    ) {
        Image(
            painter = painterResource(id = R.drawable.bg_focus_timer_dial),
            contentDescription = null,
            contentScale = ContentScale.Crop,
            modifier = Modifier.matchParentSize()
        )
        Box(
            modifier = Modifier
                .matchParentSize()
                .background(BgDeep.copy(alpha = 0.42f))
        )

        Column(
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(20.dp),
            modifier = Modifier.padding(horizontal = 24.dp, vertical = 22.dp)
        ) {
            Box(contentAlignment = Alignment.Center, modifier = Modifier.size(250.dp)) {
                Canvas(modifier = Modifier.fillMaxSize()) {
                    val strokeWidth = 12.dp.toPx()
                    drawCircle(color = Color(0xFF2A2250), style = Stroke(width = strokeWidth))
                    if (progressFraction > 0f) {
                        drawArc(
                            color = Color(0xFFE7D6FF),
                            startAngle = -90f,
                            sweepAngle = 360f * progressFraction,
                            useCenter = false,
                            style = Stroke(width = strokeWidth, cap = StrokeCap.Round)
                        )
                    }
                    val count = 60
                    val rOuter = size.minDimension / 2f + 16.dp.toPx()
                    for (i in 0 until count) {
                        val angleRad = Math.toRadians((i * 6.0) - 90.0)
                        val isMajor = i % 5 == 0
                        val len = if (isMajor) 8.dp.toPx() else 4.dp.toPx()
                        val start = Offset(
                            x = center.x + (rOuter - len) * cos(angleRad).toFloat(),
                            y = center.y + (rOuter - len) * sin(angleRad).toFloat()
                        )
                        val end = Offset(
                            x = center.x + rOuter * cos(angleRad).toFloat(),
                            y = center.y + rOuter * sin(angleRad).toFloat()
                        )
                        drawLine(
                            color = Color(0xFFB79CFF).copy(alpha = if (isMajor) 0.5f else 0.22f),
                            start = start,
                            end = end,
                            strokeWidth = if (isMajor) 2f else 1.2f
                        )
                    }
                }

                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Text(
                        text = if (isRunning) "Залишилось" else "Тривалість $durationMinutes хв",
                        color = TextSecondary,
                        fontSize = 14.sp
                    )
                    Text(
                        text = formattedTime,
                        color = Color.White,
                        fontWeight = FontWeight.Bold,
                        fontSize = 60.sp
                    )
                    val (badgeText, badgeColor, badgeBg) = when {
                        isPaused -> Triple("Пауза", AmberWarn, AmberWarn.copy(alpha = 0.16f))
                        isRunning -> Triple("У процесі", GreenOk, GreenOk.copy(alpha = 0.16f))
                        else -> Triple("Готовий до початку", Color(0xFFCBB6FF), Color(0xFF8B6CF0).copy(alpha = 0.16f))
                    }
                    Surface(
                        color = badgeBg,
                        shape = RoundedCornerShape(999.dp),
                        border = BorderStroke(1.dp, badgeColor.copy(alpha = 0.45f))
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 12.dp, vertical = 5.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp)
                        ) {
                            Box(modifier = Modifier.size(7.dp).clip(CircleShape).background(badgeColor))
                            Text(badgeText, color = badgeColor, fontWeight = FontWeight.Bold, fontSize = 13.sp)
                        }
                    }
                }
            }

            if (!isRunning) {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(56.dp)
                        .clip(RoundedCornerShape(16.dp))
                        .background(Brush.horizontalGradient(listOf(AccentPurple, AccentPink)))
                        .clickable { onStartOrResume() },
                    horizontalArrangement = Arrangement.Center,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    Image(
                        painter = painterResource(id = R.drawable.ic_focus_play),
                        contentDescription = null,
                        modifier = Modifier.size(16.dp)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text("Розпочати", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 17.sp)
                }
            } else {
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    OutlinedButton(
                        onClick = { if (isPaused) onStartOrResume() else onPause() },
                        shape = RoundedCornerShape(16.dp),
                        border = BorderStroke(1.5.dp, Color(0xFFA87EF2)),
                        colors = ButtonDefaults.outlinedButtonColors(containerColor = Color(0xFF110B26), contentColor = Color.White),
                        modifier = Modifier.weight(1f).height(56.dp)
                    ) {
                        Image(
                            painter = painterResource(id = if (isPaused) R.drawable.ic_focus_play else R.drawable.ic_focus_pause),
                            contentDescription = null,
                            modifier = Modifier.size(15.dp)
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(if (isPaused) "Продовжити" else "Пауза", fontWeight = FontWeight.Bold, fontSize = 15.5.sp)
                    }

                    OutlinedButton(
                        onClick = onRequestFinish,
                        shape = RoundedCornerShape(16.dp),
                        border = BorderStroke(1.5.dp, Color(0xFFFF5A73)),
                        colors = ButtonDefaults.outlinedButtonColors(containerColor = Color(0xFF2A0F22).copy(alpha = 0.85f), contentColor = RedCancel),
                        modifier = Modifier.weight(1f).height(56.dp)
                    ) {
                        Image(
                            painter = painterResource(id = R.drawable.ic_focus_stop_badge),
                            contentDescription = null,
                            modifier = Modifier.size(15.dp).clip(RoundedCornerShape(4.dp))
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text("Завершити", fontWeight = FontWeight.Bold, fontSize = 15.5.sp)
                    }
                }
            }
        }
    }
}

@Composable
private fun FocusHistoryContent(
    records: List<FocusHistoryRecord>,
    onGoToTimer: () -> Unit
) {
    Column(
        modifier = Modifier.fillMaxWidth(),
        verticalArrangement = Arrangement.spacedBy(12.dp)
    ) {
        Text(
            text = "Історія сесій",
            color = Color.White,
            fontWeight = FontWeight.Bold,
            fontSize = 21.sp
        )

        if (records.isEmpty()) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(480.dp)
                    .clip(RoundedCornerShape(24.dp))
            ) {
                Image(
                    painter = painterResource(id = R.drawable.bg_focus_history_stars),
                    contentDescription = null,
                    contentScale = ContentScale.Crop,
                    modifier = Modifier.matchParentSize()
                )
                Column(
                    modifier = Modifier.fillMaxSize().padding(24.dp),
                    horizontalAlignment = Alignment.CenterHorizontally,
                    verticalArrangement = Arrangement.Center
                ) {
                    Box(
                        modifier = Modifier
                            .size(92.dp)
                            .clip(RoundedCornerShape(26.dp))
                            .background(Color(0xFF1C1540))
                            .border(1.dp, Color(0xFF5B3FB0), RoundedCornerShape(26.dp)),
                        contentAlignment = Alignment.Center
                    ) {
                        Image(
                            painter = painterResource(id = R.drawable.ic_focus_clock_badge),
                            contentDescription = null,
                            modifier = Modifier.size(44.dp)
                        )
                    }
                    Spacer(modifier = Modifier.height(20.dp))
                    Text(
                        text = "Тут поки немає фокус-сесій",
                        color = Color.White,
                        fontWeight = FontWeight.Bold,
                        fontSize = 21.sp,
                        textAlign = TextAlign.Center
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = "Розпочни свою першу фокус-сесію,\nі після завершення вона з’явиться\nв історії.",
                        color = Color(0xFFCFC8E3),
                        fontSize = 15.sp,
                        textAlign = TextAlign.Center
                    )
                    Spacer(modifier = Modifier.height(24.dp))
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(54.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .background(Brush.horizontalGradient(listOf(AccentPurple, AccentPink)))
                            .clickable { onGoToTimer() },
                        contentAlignment = Alignment.Center
                    ) {
                        Text("Перейти до таймера", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 17.sp)
                    }
                }
            }
        } else {
            records.forEach { item ->
                val isCompleted = item.status == SessionStatus.COMPLETED
                val statusColor = if (isCompleted) GreenOk else AmberWarn
                val statusLabel = if (isCompleted) "Завершено" else "Достроково завершено"

                Surface(
                    color = CardBg,
                    shape = RoundedCornerShape(16.dp),
                    border = BorderStroke(1.2.dp, CardBorder),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(
                        modifier = Modifier.padding(14.dp),
                        verticalArrangement = Arrangement.spacedBy(10.dp)
                    ) {
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(item.timestampLabel, color = TextSecondary, fontSize = 13.sp)
                            Surface(
                                color = statusColor.copy(alpha = 0.14f),
                                shape = RoundedCornerShape(999.dp)
                            ) {
                                Text(
                                    text = statusLabel,
                                    color = statusColor,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 12.sp,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp)
                                )
                            }
                        }

                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(10.dp)
                        ) {
                            Box(
                                modifier = Modifier.size(32.dp).clip(RoundedCornerShape(8.dp))
                                    .background(Color(item.accentHex).copy(alpha = 0.2f)),
                                contentAlignment = Alignment.Center
                            ) {
                                Box(modifier = Modifier.size(10.dp).clip(CircleShape).background(Color(item.accentHex)))
                            }
                            Column {
                                Text(item.title, color = Color.White, fontWeight = FontWeight.Bold, fontSize = 16.5.sp)
                                Text(item.subtitle, color = TextSecondary, fontSize = 13.sp)
                            }
                        }

                        HorizontalDivider(color = Color(0xFF2A2250), thickness = 1.dp)

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(6.dp)
                            ) {
                                Image(
                                    painter = painterResource(id = R.drawable.ic_focus_clock_badge),
                                    contentDescription = null,
                                    modifier = Modifier.size(18.dp).clip(CircleShape)
                                )
                                Text("${item.durationMinutes} хв", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 15.sp)
                            }

                            val xpColor = if (item.xpEarned > 0) GreenOk else TextSecondary
                            Surface(
                                color = xpColor.copy(alpha = 0.16f),
                                shape = RoundedCornerShape(999.dp),
                                border = BorderStroke(1.dp, xpColor.copy(alpha = 0.4f))
                            ) {
                                Text(
                                    text = if (item.xpEarned > 0) "+${item.xpEarned} XP" else "0 XP",
                                    color = xpColor,
                                    fontWeight = FontWeight.Bold,
                                    fontSize = 12.5.sp,
                                    modifier = Modifier.padding(horizontal = 10.dp, vertical = 3.dp)
                                )
                            }
                        }
                    }
                }
            }

            Text(
                text = "Від найновіших до найстаріших",
                color = Color(0xFF6F679A),
                fontSize = 12.5.sp,
                textAlign = TextAlign.Center,
                modifier = Modifier.fillMaxWidth().padding(vertical = 8.dp)
            )
        }
    }
}

@Composable
private fun TaskSelectorCard(
    task: FocusTaskItem?,
    enabled: Boolean,
    onClick: () -> Unit
) {
    Surface(
        color = Color(0xFF221848),
        shape = RoundedCornerShape(16.dp),
        border = BorderStroke(1.3.dp, Color(0xFF6B4BC4)),
        modifier = Modifier.fillMaxWidth().clickable(enabled = enabled, onClick = onClick)
    ) {
        Row(
            modifier = Modifier.padding(horizontal = 14.dp, vertical = 14.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.spacedBy(12.dp)
        ) {
            Box(
                modifier = Modifier.size(30.dp).clip(RoundedCornerShape(8.dp))
                    .background(Color(task?.accentHex ?: 0xFF6F679A).copy(alpha = 0.22f)),
                contentAlignment = Alignment.Center
            ) {
                Box(modifier = Modifier.size(10.dp).clip(CircleShape).background(Color(task?.accentHex ?: 0xFF6F679A)))
            }
            Column(modifier = Modifier.weight(1f)) {
                Text(task?.title ?: "Без прив’язки", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 15.5.sp)
                Text(
                    text = if (task == null) "Самостійна сесія" else if (task.isGoal) "Ціль · ${task.category}" else "Завдання · ${task.category}",
                    color = TextSecondary,
                    fontSize = 12.sp
                )
            }
            Text("▾", color = Color.White, fontSize = 18.sp)
        }
    }
}

@Composable
private fun TaskDropdownMenu(
    tasks: List<FocusTaskItem>,
    selectedId: String?,
    onSelect: (String?) -> Unit,
    modifier: Modifier = Modifier
) {
    Surface(
        color = Color(0xFF18112F),
        shape = RoundedCornerShape(16.dp),
        border = BorderStroke(1.5.dp, Color(0xFF7A52D6)),
        modifier = modifier.fillMaxWidth()
    ) {
        Column(modifier = Modifier.padding(10.dp), verticalArrangement = Arrangement.spacedBy(6.dp)) {
            Text("ЗАВДАННЯ", color = Color(0xFF8F86B0), fontWeight = FontWeight.Bold, fontSize = 11.5.sp)
            tasks.filter { !it.isGoal }.forEach { item ->
                val active = item.id == selectedId
                Row(
                    modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp))
                        .background(if (active) Color(0xFF2A1F55) else Color.Transparent)
                        .clickable { onSelect(item.id) }.padding(horizontal = 10.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Box(modifier = Modifier.size(9.dp).clip(CircleShape).background(Color(item.accentHex)))
                    Text(item.title, color = Color(0xFFECE8F8), fontSize = 15.sp, modifier = Modifier.weight(1f))
                    if (active) Text("✓", color = Color(0xFFC98CF8), fontWeight = FontWeight.Bold)
                }
            }
            Text("ЦІЛІ", color = Color(0xFF8F86B0), fontWeight = FontWeight.Bold, fontSize = 11.5.sp)
            tasks.filter { it.isGoal }.forEach { item ->
                val active = item.id == selectedId
                Row(
                    modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp))
                        .background(if (active) Color(0xFF2A1F55) else Color.Transparent)
                        .clickable { onSelect(item.id) }.padding(horizontal = 10.dp, vertical = 10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(10.dp)
                ) {
                    Box(modifier = Modifier.size(9.dp).clip(CircleShape).background(Color(item.accentHex)))
                    Text(item.title, color = Color(0xFFECE8F8), fontSize = 15.sp, modifier = Modifier.weight(1f))
                    if (active) Text("✓", color = Color(0xFFC98CF8), fontWeight = FontWeight.Bold)
                }
            }
            HorizontalDivider(color = CardBorder)
            Row(
                modifier = Modifier.fillMaxWidth().clip(RoundedCornerShape(10.dp))
                    .background(if (selectedId == null) Color(0xFF2A1F55) else Color.Transparent)
                    .clickable { onSelect(null) }.padding(horizontal = 10.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Image(painter = painterResource(id = R.drawable.ic_focus_clock_badge), contentDescription = null, modifier = Modifier.size(18.dp).clip(CircleShape))
                Column {
                    Text("Без прив’язки", color = Color(0xFFECE8F8), fontSize = 15.sp)
                    Text("Сесія не додає балів до сузір’їв", color = Color(0xFF8F86B0), fontSize = 12.sp)
                }
            }
        }
    }
}

@Composable
private fun EarlyFinishDialog(
    durationMinutes: Int,
    elapsedSeconds: Int,
    onContinue: () -> Unit,
    onFinish: () -> Unit
) {
    val mins = elapsedSeconds / 60
    val secs = elapsedSeconds % 60

    Dialog(onDismissRequest = onContinue) {
        Surface(
            color = Color(0xFF120C27),
            shape = RoundedCornerShape(24.dp),
            border = BorderStroke(1.6.dp, Color(0xFF9B5CF0)),
            modifier = Modifier.fillMaxWidth()
        ) {
            Column(
                modifier = Modifier.padding(20.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Image(painter = painterResource(id = R.drawable.ic_focus_clock_badge), contentDescription = null, modifier = Modifier.size(48.dp).clip(CircleShape))
                Text("Завершити фокус-сесію?", color = Color.White, fontWeight = FontWeight.Bold, fontSize = 21.sp, textAlign = TextAlign.Center)
                Text(
                    text = "Ти ще не завершив запланований час. Якщо завершити сесію зараз, XP за неповний ${durationMinutes}-хвилинний інтервал не буде нараховано.",
                    color = Color(0xFFCFC8E3),
                    fontSize = 14.5.sp,
                    textAlign = TextAlign.Center,
                    lineHeight = 19.sp
                )
                Surface(
                    color = Color(0xFF1D1638),
                    shape = RoundedCornerShape(14.dp),
                    border = BorderStroke(1.dp, CardBorder),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    Column(modifier = Modifier.padding(14.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("Минуло", color = Color(0xFFCFC8E3))
                            Text("$mins хв $secs с", color = Color.White, fontWeight = FontWeight.Bold)
                        }
                        Row(Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                            Text("Зароблено XP", color = Color(0xFFCFC8E3))
                            Text("0 XP", color = Color(0xFFF5B453), fontWeight = FontWeight.Bold)
                        }
                    }
                }
                Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(10.dp)) {
                    OutlinedButton(
                        onClick = onContinue,
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.5.dp, Color(0xFFA87EF2)),
                        colors = ButtonDefaults.outlinedButtonColors(containerColor = Color(0xFF0F0A22), contentColor = Color.White),
                        modifier = Modifier.weight(1f).height(48.dp)
                    ) {
                        Text("Продовжити", fontWeight = FontWeight.Bold)
                    }
                    Button(
                        onClick = onFinish,
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(1.3.dp, Color(0xFFFF6B85)),
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFF6E2A45), contentColor = Color.White),
                        modifier = Modifier.weight(1f).height(48.dp)
                    ) {
                        Text("Завершити", fontWeight = FontWeight.Bold)
                    }
                }
            }
        }
    }
}