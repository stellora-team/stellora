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
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.stellora.mobile.R
import com.stellora.mobile.ui.theme.*
import com.stellora.mobile.viewmodel.StatViewModel

@Composable
fun StatsScreen(
    viewModel: StatViewModel,
    onHomeClick: () -> Unit = {},
    onJournalClick: () -> Unit = {},
    onCheckClick: () -> Unit = {},
    onSpaceClick: () -> Unit = {},
    onProfileClick: () -> Unit = {},
    onCreateTaskClick: () -> Unit = {},
    onCreateHabitClick: () -> Unit = {},
    onCreateGoalClick: () -> Unit = {},
    onCreateFocusClick: () -> Unit = {}
) {
    val context = androidx.compose.ui.platform.LocalContext.current
    val scrollState = rememberScrollState()
    var isDropdownExpanded by remember { mutableStateOf(false) }

    var showAddTaskSheet by remember { mutableStateOf(false) }
    var sheetCategoryId by remember { mutableStateOf(1) }

    LaunchedEffect(Unit) {
        viewModel.loadCategories(context)
        viewModel.loadStatistics(context)
    }

    val stats = viewModel.statisticsData
    val taskStats = viewModel.taskStats
    val focusStats = viewModel.focusStats
    val selectedCategoryName = viewModel.selectedCategory?.name ?: "Усі категорії"

    val periodFrom = taskStats?.from ?: stats?.from ?: focusStats?.from
    val periodTo = taskStats?.to ?: stats?.to ?: focusStats?.to

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(StelloraBackground)
    ) {
        Column(
            modifier = Modifier
                .fillMaxSize()
                .verticalScroll(scrollState)
                .statusBarsPadding()
                .padding(horizontal = 16.dp, vertical = 12.dp)
                .padding(bottom = 100.dp)
        ) {
            Spacer(modifier = Modifier.height(4.dp))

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
                    Text(text = "Stellora", fontSize = 18.sp, fontWeight = FontWeight.Medium, color = StelloraSubtextPurple)
                    Image(
                        painter = painterResource(id = R.drawable.star_icon),
                        contentDescription = null,
                        modifier = Modifier.size(50.dp).offset(x = 35.dp, y = (-9).dp)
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

            Spacer(modifier = Modifier.height(16.dp))

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(97.dp)
                    .border(1.dp, StelloraBorderPurple, RoundedCornerShape(10.dp))
                    .clip(RoundedCornerShape(10.dp))
            ) {
                Image(
                    painter = painterResource(id = R.drawable.space_banner),
                    contentDescription = null,
                    modifier = Modifier.fillMaxSize(),
                    contentScale = ContentScale.Crop
                )
                Box(modifier = Modifier.fillMaxSize().background(StelloraBackground.copy(alpha = 0.3f)))

                Row(
                    modifier = Modifier.fillMaxSize().padding(horizontal = 16.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween
                ) {
                    Column {
                        Text(text = "Статистика", fontSize = 24.sp, fontWeight = FontWeight.Bold, color = StelloraLightText)
                        Spacer(modifier = Modifier.height(4.dp))
                        val subtitleText = when {
                            viewModel.isLoading -> "Завантажуємо статистику..."
                            periodFrom != null && periodTo != null -> "$periodFrom — $periodTo"
                            else -> "Дані відсутні"
                        }
                        Text(text = subtitleText, fontSize = 12.sp, color = StelloraSubtextEmail)
                    }

                    Box {
                        Row(
                            modifier = Modifier
                                .background(Color(0xFF13102B), RoundedCornerShape(10.dp))
                                .border(1.dp, Color(0xFFA06CDA), RoundedCornerShape(10.dp))
                                .clickable { isDropdownExpanded = true }
                                .padding(horizontal = 12.dp, vertical = 8.dp),
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(text = selectedCategoryName, fontSize = 12.sp, color = Color(0xFFB4A8DC))
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(text = "▼", fontSize = 10.sp, color = Color(0xFFB4A8DC))
                        }

                        DropdownMenu(
                            expanded = isDropdownExpanded,
                            onDismissRequest = { isDropdownExpanded = false },
                            modifier = Modifier.background(StelloraCardDark)
                        ) {
                            DropdownMenuItem(
                                text = { Text(text = "Усі категорії", color = StelloraLightText) },
                                onClick = {
                                    viewModel.setCategory(context, null)
                                    isDropdownExpanded = false
                                }
                            )
                            viewModel.categories.forEach { cat ->
                                DropdownMenuItem(
                                    text = { Text(text = cat.name, color = StelloraLightText) },
                                    onClick = {
                                        viewModel.setCategory(context, cat)
                                        isDropdownExpanded = false
                                    }
                                )
                            }
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(16.dp))

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(StelloraCardDark, RoundedCornerShape(12.dp))
                    .border(1.dp, StelloraBorderPurple, RoundedCornerShape(12.dp))
                    .padding(4.dp),
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                PeriodTab(text = "7 днів", isSelected = viewModel.selectedPeriod == "7 днів", modifier = Modifier.weight(1f)) {
                    viewModel.setPeriod(context, "7 днів")
                }
                PeriodTab(text = "30 днів", isSelected = viewModel.selectedPeriod == "30 днів", modifier = Modifier.weight(1f)) {
                    viewModel.setPeriod(context, "30 днів")
                }
                PeriodTab(text = "Весь час", isSelected = viewModel.selectedPeriod == "Весь час", modifier = Modifier.weight(1f)) {
                    viewModel.setPeriod(context, "Весь час")
                }
            }

            Spacer(modifier = Modifier.height(16.dp))
            val taskCompletedCount = taskStats?.statusDistribution?.completed
                ?: taskStats?.totalCompletions
                ?: 0
            val habitsActiveCount = stats?.habitsWithCompletions ?: 0
            val goalsInProgressCount = viewModel.goalProgressItems.size
            val focusMinutesTotal = (focusStats?.totalSeconds ?: 0) / 60

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                StatSmallCard(value = "$taskCompletedCount", label = "Завдання\nвиконано", modifier = Modifier.weight(1f))
                StatSmallCard(value = "$habitsActiveCount", label = "Звички\nактивних", modifier = Modifier.weight(1f))
                StatSmallCard(value = "$goalsInProgressCount", label = "Цілі\nв процесі", modifier = Modifier.weight(1f))
                StatSmallCard(value = "$focusMinutesTotal хв", label = "Фокус\nза період", modifier = Modifier.weight(1f))
            }

            Spacer(modifier = Modifier.height(20.dp))

            val dist = taskStats?.statusDistribution
            val completed = dist?.completed ?: 0
            val inProgress = dist?.inProgress ?: 0
            val notStarted = dist?.notStarted ?: 0

            if (completed == 0 && inProgress == 0 && notStarted == 0) {
                EmptyStatSectionCard(
                    title = "Ще немає завдань",
                    subtitle = "Створіть перше завдання, щоб побачити свій прогрес.",
                    buttonText = "Створити завдання",
                    imageRes = R.drawable.stat_empty_tasks,
                    onClick = {
                        sheetCategoryId = viewModel.selectedCategory?.id
                            ?: viewModel.categories.firstOrNull()?.id
                                    ?: 1
                        showAddTaskSheet = true
                    }
                )
            } else {
                CardSection(title = "Завдання") {
                    val total = (completed + inProgress + notStarted).coerceAtLeast(1)
                    val percent = (completed * 100) / total

                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(start = 12.dp, end = 4.dp, top = 4.dp, bottom = 4.dp),
                        verticalAlignment = Alignment.CenterVertically
                    ) {
                        Box(
                            modifier = Modifier.size(110.dp),
                            contentAlignment = Alignment.Center
                        ) {
                            Canvas(modifier = Modifier.fillMaxSize()) {
                                val strokeWidth = 16.dp.toPx()
                                val sweepCompleted = (completed.toFloat() / total) * 360f
                                val sweepInProgress = (inProgress.toFloat() / total) * 360f
                                val sweepNotStarted = (360f - sweepCompleted - sweepInProgress).coerceAtLeast(0f)

                                var startAngle = -90f

                                if (sweepCompleted > 0f) {
                                    drawArc(color = Color(0xFFA841EA), startAngle = startAngle, sweepAngle = sweepCompleted, useCenter = false, style = Stroke(width = strokeWidth))
                                    startAngle += sweepCompleted
                                }
                                if (sweepInProgress > 0f) {
                                    drawArc(color = Color(0xFF4C4497), startAngle = startAngle, sweepAngle = sweepInProgress, useCenter = false, style = Stroke(width = strokeWidth))
                                    startAngle += sweepInProgress
                                }
                                if (sweepNotStarted > 0f) {
                                    drawArc(color = Color(0xFF252044), startAngle = startAngle, sweepAngle = sweepNotStarted, useCenter = false, style = Stroke(width = strokeWidth))
                                }
                            }
                            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                                Text(text = "$percent%", fontSize = 22.sp, fontWeight = FontWeight.Bold, color = StelloraLightText)
                                val totalTasksCount = completed + inProgress + notStarted
                                Text(text = "$completed із $totalTasksCount", fontSize = 11.sp, color = StelloraSubtextEmail)
                            }
                        }

                        Spacer(modifier = Modifier.width(24.dp))

                        Column(
                            verticalArrangement = Arrangement.spacedBy(10.dp),
                            modifier = Modifier.weight(1f)
                        ) {
                            LegendItem(color = Color(0xFFA841EA), label = "Виконано", value = "$completed")
                            LegendItem(color = Color(0xFF4C4497), label = "В процесі", value = "$inProgress")
                            LegendItem(color = Color(0xFF252044), label = "Не розпочато", value = "$notStarted")
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(16.dp))

            val habitBars = viewModel.habitBars
            if (habitBars.isEmpty() || habitBars.all { it.value == 0 }) {
                EmptyStatSectionCard(
                    title = "Ще немає звичок",
                    subtitle = "Додайте звичку та відмічайте виконання. Тут буде регулярність.",
                    buttonText = "Створити звичку",
                    imageRes = R.drawable.stat_empty_habits,
                    onClick = onCreateHabitClick
                )
            } else {
                CardSection(title = "Звички") {
                    val maxVal = habitBars.maxOf { it.value }.toFloat().coerceAtLeast(1f)
                    Row(
                        modifier = Modifier.fillMaxWidth().height(130.dp),
                        horizontalArrangement = Arrangement.SpaceAround,
                        verticalAlignment = Alignment.Bottom
                    ) {
                        habitBars.forEach { bar ->
                            BarChartItem(
                                day = bar.label,
                                value = bar.value,
                                heightFraction = (bar.value.toFloat() / maxVal).coerceIn(0.1f, 1.0f)
                            )
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(16.dp))

            val goals = viewModel.goalProgressItems
            if (goals.isEmpty()) {
                EmptyStatSectionCard(
                    title = "Ваші цілі ще попереду",
                    subtitle = "Створіть першу ціль, щоб побачити свій прогрес.",
                    buttonText = "Створити ціль",
                    imageRes = R.drawable.stat_empty_goals,
                    onClick = onCreateGoalClick
                )
            } else {
                CardSection(title = "Цілі") {
                    Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
                        goals.forEach { goal ->
                            GoalProgressItem(
                                title = goal.title,
                                progress = goal.progressFraction,
                                percent = goal.percentText
                            )
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(16.dp))

            val focusBars = viewModel.focusBars
            if (focusBars.isEmpty() || focusBars.all { it.value == 0 }) {
                EmptyStatSectionCard(
                    title = "Ще немає сесій фокусу",
                    subtitle = "Почніть першу сесію. Тут з’явиться час зосередженої роботи.",
                    buttonText = "Почати фокус-сесію",
                    imageRes = R.drawable.stat_empty_focus,
                    onClick = onCreateFocusClick
                )
            } else {
                CardSection(title = "Фокус") {
                    val maxVal = focusBars.maxOf { it.value }.toFloat().coerceAtLeast(1f)
                    Row(
                        modifier = Modifier.fillMaxWidth().height(130.dp),
                        horizontalArrangement = Arrangement.SpaceAround,
                        verticalAlignment = Alignment.Bottom
                    ) {
                        focusBars.forEach { bar ->
                            BarChartItem(
                                day = bar.label,
                                value = bar.value,
                                heightFraction = (bar.value.toFloat() / maxVal).coerceIn(0.1f, 1.0f)
                            )
                        }
                    }
                }
            }
        }

        if (!showAddTaskSheet) {
            Box(
                modifier = Modifier
                    .align(Alignment.BottomCenter)
                    .fillMaxWidth()
                    .padding(horizontal = 16.dp, vertical = 12.dp)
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
                    NavItem(iconRes = R.drawable.ic_nav_home, isSelected = false) { onHomeClick() }
                    NavItem(iconRes = R.drawable.ic_nav_journal, isSelected = false) { onJournalClick() }
                    NavItem(iconRes = R.drawable.ic_nav_check, isSelected = false) { onCheckClick() }
                    NavItem(iconRes = R.drawable.ic_nav_star, isSelected = false) { onSpaceClick() }

                    Box(
                        modifier = Modifier
                            .size(40.dp)
                            .clip(RoundedCornerShape(22.dp))
                            .clickable { onProfileClick() },
                        contentAlignment = Alignment.Center
                    ) {
                        Image(painter = painterResource(id = R.drawable.ic_nav_menu), contentDescription = null, modifier = Modifier.size(20.dp))
                    }
                }
            }
        }

        if (showAddTaskSheet) {
            val todayStr = remember {
                java.text.SimpleDateFormat("dd.MM.yyyy", java.util.Locale.getDefault()).format(java.util.Date())
            }
            AddTaskBottomSheet(
                initialDate = todayStr,
                categories = viewModel.categories,
                selectedCategoryId = sheetCategoryId,
                onCategorySelected = { sheetCategoryId = it },
                onDismiss = { showAddTaskSheet = false },
                onSave = { title, date, time, catId ->
                    viewModel.addTask(context, title, date, time, catId)
                    showAddTaskSheet = false
                }
            )
        }
    }
}

@Composable
fun PeriodTab(text: String, isSelected: Boolean, modifier: Modifier = Modifier, onClick: () -> Unit) {
    Box(
        modifier = modifier
            .clip(RoundedCornerShape(10.dp))
            .background(if (isSelected) Brush.horizontalGradient(listOf(Color(0xFF8538F5), Color(0xFFC432D5))) else SolidColor(Color.Transparent))
            .clickable(onClick = onClick)
            .padding(vertical = 10.dp),
        contentAlignment = Alignment.Center
    ) {
        Text(text = text, color = if (isSelected) Color.White else StelloraSubtextEmail, fontSize = 14.sp, fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal)
    }
}

@Composable
fun StatSmallCard(value: String, label: String, modifier: Modifier = Modifier) {
    Box(
        modifier = modifier
            .height(85.dp)
            .background(StelloraCardDark, RoundedCornerShape(12.dp))
            .border(1.dp, StelloraBorderPurple, RoundedCornerShape(12.dp))
            .padding(6.dp),
        contentAlignment = Alignment.Center
    ) {
        Column(horizontalAlignment = Alignment.CenterHorizontally) {
            Text(text = value, fontSize = 18.sp, fontWeight = FontWeight.Bold, color = StelloraLightText)
            Spacer(modifier = Modifier.height(2.dp))
            Text(text = label, fontSize = 9.sp, color = StelloraSubtextEmail, textAlign = androidx.compose.ui.text.style.TextAlign.Center)
        }
    }
}

@Composable
fun CardSection(title: String, content: @Composable ColumnScope.() -> Unit) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .background(StelloraCardDark, RoundedCornerShape(16.dp))
            .border(1.dp, StelloraBorderPurple, RoundedCornerShape(16.dp))
            .padding(16.dp)
    ) {
        Column {
            Text(text = title, fontSize = 18.sp, fontWeight = FontWeight.Bold, color = StelloraLightText)
            Spacer(modifier = Modifier.height(16.dp))
            content()
        }
    }
}

@Composable
fun LegendItem(color: Color, label: String, value: String) {
    Row(verticalAlignment = Alignment.CenterVertically) {
        Box(modifier = Modifier.size(10.dp).background(color, CircleShape))
        Spacer(modifier = Modifier.width(8.dp))
        Text(text = label, fontSize = 13.sp, color = StelloraSubtextEmail, modifier = Modifier.width(90.dp))
        Text(text = value, fontSize = 13.sp, fontWeight = FontWeight.Bold, color = StelloraLightText)
    }
}

@Composable
fun BarChartItem(day: String, value: Int, heightFraction: Float) {
    Column(horizontalAlignment = Alignment.CenterHorizontally) {
        Text(text = value.toString(), fontSize = 11.sp, fontWeight = FontWeight.Bold, color = StelloraLightText)
        Spacer(modifier = Modifier.height(4.dp))
        Box(
            modifier = Modifier
                .width(22.dp)
                .height((70f * heightFraction).coerceIn(12f, 70f).dp)
                .background(Brush.verticalGradient(listOf(Color(0xFFA47BFF), Color(0xFF6339EB))), RoundedCornerShape(topStart = 6.dp, topEnd = 6.dp))
        )
        Spacer(modifier = Modifier.height(6.dp))
        Text(text = day, fontSize = 11.sp, color = StelloraSubtextEmail)
    }
}

@Composable
fun GoalProgressItem(title: String, progress: Float, percent: String) {
    Column {
        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            Text(text = title, fontSize = 14.sp, color = StelloraSubtextEmail)
            Text(text = percent, fontSize = 14.sp, fontWeight = FontWeight.Bold, color = StelloraLightText)
        }
        Spacer(modifier = Modifier.height(6.dp))
        Box(modifier = Modifier.fillMaxWidth().height(8.dp).background(Color(0xFF2A244A), RoundedCornerShape(4.dp))) {
            Box(modifier = Modifier.fillMaxWidth(progress).height(8.dp).background(Brush.horizontalGradient(listOf(Color(0xFF7751F2), Color(0xFFC64CE0))), RoundedCornerShape(4.dp)))
        }
    }
}

@Composable
fun EmptyStatSectionCard(
    title: String,
    subtitle: String,
    buttonText: String,
    imageRes: Int,
    onClick: () -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(StelloraCardDark, RoundedCornerShape(16.dp))
            .border(1.dp, StelloraBorderPurple, RoundedCornerShape(16.dp))
            .padding(16.dp),
        horizontalAlignment = Alignment.CenterHorizontally
    ) {
        Image(
            painter = painterResource(id = imageRes),
            contentDescription = null,
            modifier = Modifier
                .fillMaxWidth()
                .height(145.dp)
                .clip(RoundedCornerShape(12.dp)),
            contentScale = ContentScale.Crop
        )
        Spacer(modifier = Modifier.height(14.dp))
        Text(
            text = title,
            fontSize = 20.sp,
            fontWeight = FontWeight.Bold,
            color = StelloraLightText,
            textAlign = androidx.compose.ui.text.style.TextAlign.Center
        )
        Spacer(modifier = Modifier.height(4.dp))
        Text(
            text = subtitle,
            fontSize = 10.sp,
            lineHeight = 14.sp,
            maxLines = 1,
            softWrap = false,
            overflow = androidx.compose.ui.text.style.TextOverflow.Ellipsis,
            color = StelloraSubtextEmail,
            textAlign = androidx.compose.ui.text.style.TextAlign.Center
        )
        Spacer(modifier = Modifier.height(14.dp))
        Button(
            onClick = onClick,
            colors = ButtonDefaults.buttonColors(containerColor = Color.Transparent),
            contentPadding = PaddingValues(),
            shape = RoundedCornerShape(10.dp),
            modifier = Modifier
                .fillMaxWidth()
                .height(44.dp)
                .background(
                    Brush.horizontalGradient(listOf(Color(0xFF8B42FF), Color(0xFFC432D6))),
                    RoundedCornerShape(10.dp)
                )
        ) {
            Text(
                text = buttonText,
                color = Color.White,
                fontSize = 15.sp,
                fontWeight = FontWeight.Bold
            )
        }
    }
}