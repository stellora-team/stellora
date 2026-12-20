package com.stellora.mobile.ui.screens

import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.gestures.snapping.rememberSnapFlingBehavior
import androidx.compose.foundation.horizontalScroll
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.lazy.rememberLazyListState
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Text
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextDecoration
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.lifecycle.viewmodel.compose.viewModel
import com.stellora.mobile.R
import com.stellora.mobile.ui.theme.*
import com.stellora.mobile.viewmodel.PlannerViewModel
import com.stellora.mobile.viewmodel.TaskItem
import java.util.Calendar

@Composable
fun PlannerScreen(
    viewModel: PlannerViewModel = viewModel(),
    onProfileClick: () -> Unit = {},
    onHomeClick: () -> Unit = {},
    onJournalClick: () -> Unit = {},
    onCheckClick: () -> Unit = {},
    onSpaceClick: () -> Unit = {},
    onGoalClick: () -> Unit = {},
    onStatsClick: () -> Unit = {}
) {
    val context = LocalContext.current
    val scrollState = rememberScrollState()
    var isPopupMenuVisible by remember { mutableStateOf(false) }

    var showAddSheet by remember { mutableStateOf(false) }
    var taskToEdit by remember { mutableStateOf<TaskItem?>(null) }
    var taskToDelete by remember { mutableStateOf<TaskItem?>(null) }

    val isBottomSheetOpen = showAddSheet || taskToEdit != null || taskToDelete != null

    LaunchedEffect(Unit) {
        viewModel.loadCalendarData(context)
        viewModel.loadCategories(context)
    }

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
                .padding(bottom = 110.dp)
        ) {
            PlannerHeader(onProfileClick = onProfileClick)
            Spacer(modifier = Modifier.height(16.dp))
            PlannerBanner()
            Spacer(modifier = Modifier.height(16.dp))
            CalendarSection(viewModel = viewModel)
            Spacer(modifier = Modifier.height(24.dp))
            NearestTasksSection(
                tasks = viewModel.allTasks
                    .filter { !it.isDone }
                    .sortedWith(compareBy({ it.year }, { it.month }, { it.day }, { it.time }))
                    .distinctBy { it.id }
                    .take(2),
                onEditTask = { taskToEdit = it },
                onDeleteTask = { taskToDelete = it }
            )
            Spacer(modifier = Modifier.height(24.dp))
            SelectedDateTasksSection(
                viewModel = viewModel,
                onAddTaskClick = { showAddSheet = true },
                onEditTask = { taskToEdit = it },
                onDeleteTask = { taskToDelete = it }
            )
        }

        if (isPopupMenuVisible) {
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .clickable(
                        indication = null,
                        interactionSource = remember { androidx.compose.foundation.interaction.MutableInteractionSource() }
                    ) { isPopupMenuVisible = false }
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
                        Box(modifier = Modifier.size(40.dp).clip(CircleShape).clickable { isPopupMenuVisible = false }, contentAlignment = Alignment.Center) {
                            Image(painter = painterResource(id = R.drawable.ic_popup_planner), contentDescription = null, modifier = Modifier.size(24.dp))
                        }
                        Box(modifier = Modifier.size(40.dp).clip(CircleShape).clickable { isPopupMenuVisible = false; onGoalClick() }, contentAlignment = Alignment.Center) {
                            Image(painter = painterResource(id = R.drawable.ic_popup_goal), contentDescription = null, modifier = Modifier.size(24.dp))
                        }
                        Box(modifier = Modifier.size(40.dp).clip(CircleShape).clickable { isPopupMenuVisible = false; onStatsClick() }, contentAlignment = Alignment.Center) {
                            Image(painter = painterResource(id = R.drawable.ic_popup_stats), contentDescription = null, modifier = Modifier.size(24.dp))
                        }
                        Box(modifier = Modifier.size(40.dp).clip(CircleShape).clickable { isPopupMenuVisible = false; onProfileClick() }, contentAlignment = Alignment.Center) {
                            Image(painter = painterResource(id = R.drawable.ic_popup_profile), contentDescription = null, modifier = Modifier.size(24.dp))
                        }
                    }
                }
            }
        }

        if (!isBottomSheetOpen) {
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
                    NavItem(iconRes = R.drawable.ic_nav_home, isSelected = false, onClick = { isPopupMenuVisible = false; onHomeClick() })
                    NavItem(iconRes = R.drawable.ic_nav_journal, isSelected = false, onClick = { isPopupMenuVisible = false; onJournalClick() })
                    NavItem(iconRes = R.drawable.ic_nav_check, isSelected = false, onClick = { isPopupMenuVisible = false; onCheckClick() })
                    NavItem(iconRes = R.drawable.ic_nav_star, isSelected = false, onClick = { isPopupMenuVisible = false; onSpaceClick() })

                    Box(
                        modifier = Modifier
                            .size(width = if (isPopupMenuVisible) 54.dp else 40.dp, height = 44.dp)
                            .clip(RoundedCornerShape(22.dp))
                            .then(
                                if (isPopupMenuVisible) {
                                    Modifier.background(StelloraPrimaryPurple.copy(alpha = 0.5f), RoundedCornerShape(22.dp))
                                        .border(1.dp, StelloraBorderPurple, RoundedCornerShape(22.dp))
                                } else Modifier
                            )
                            .clickable { isPopupMenuVisible = !isPopupMenuVisible },
                        contentAlignment = Alignment.Center
                    ) {
                        Image(painter = painterResource(id = R.drawable.ic_nav_menu), contentDescription = null, modifier = Modifier.size(20.dp))
                    }
                }
            }
        }

        if (showAddSheet) {
            val todayCal = Calendar.getInstance()
            val initDay = viewModel.selectedDay ?: todayCal.get(Calendar.DAY_OF_MONTH)
            val initMonth = todayCal.get(Calendar.MONTH) + 1
            val initYear = todayCal.get(Calendar.YEAR)

            val formattedInitialDate = String.format("%02d.%02d.%d", initDay, initMonth, initYear)

            AddTaskBottomSheet(
                initialDate = formattedInitialDate,
                categories = viewModel.categories,
                selectedCategoryId = viewModel.selectedCategoryId,
                onCategorySelected = { viewModel.selectCategory(it) },
                onDismiss = { showAddSheet = false },
                onSave = { title, dateStr, time, categoryId ->
                    val parts = dateStr.split('.')
                    val day = parts.getOrNull(0)?.toIntOrNull() ?: 1
                    val month = (parts.getOrNull(1)?.toIntOrNull() ?: 1) - 1
                    val year = parts.getOrNull(2)?.toIntOrNull() ?: initYear

                    viewModel.addTask(context, title, categoryId, time, day, month, year)
                    showAddSheet = false
                }
            )
        }

        taskToEdit?.let { task ->
            val currentCatId = viewModel.categories.find { it.name == task.category }?.id ?: viewModel.selectedCategoryId

            EditTaskBottomSheet(
                taskTitle = task.title,
                taskDate = "${task.day}.${String.format("%02d", task.month + 1)}.${task.year}",
                taskTime = task.time,
                categories = viewModel.categories,
                selectedCategoryId = currentCatId,
                onCategorySelected = { viewModel.selectCategory(it) },
                onDismiss = { taskToEdit = null },
                onSave = { newTitle, newDateStr, newTime, categoryId ->
                    val parts = newDateStr.split('.')
                    val day = parts.getOrNull(0)?.toIntOrNull() ?: task.day
                    val month = (parts.getOrNull(1)?.toIntOrNull() ?: (task.month + 1)) - 1
                    val year = parts.getOrNull(2)?.toIntOrNull() ?: task.year

                    viewModel.updateTask(context, task.id, newTitle, newTime, categoryId, day, month, year)
                    taskToEdit = null
                },
                onDelete = {
                    taskToEdit = null
                    taskToDelete = task
                }
            )
        }

        taskToDelete?.let { task ->
            DeleteTaskConfirmDialog(
                taskTitle = task.title,
                onDismiss = { taskToDelete = null },
                onConfirmDelete = {
                    viewModel.deleteTask(context, task.id)
                    taskToDelete = null
                }
            )
        }
    }
}

@Composable
fun DeleteTaskConfirmDialog(
    taskTitle: String,
    onDismiss: () -> Unit,
    onConfirmDelete: () -> Unit
) {
    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xAB110B22))
            .clickable(onClick = onDismiss),
        contentAlignment = Alignment.Center
    ) {
        Box(
            modifier = Modifier
                .width(344.dp)
                .height(363.dp)
                .background(Color(0xFF17102E), RoundedCornerShape(20.dp))
                .border(2.dp, Color(0xFF9C52ED), RoundedCornerShape(20.dp))
                .padding(16.dp)
                .clickable(enabled = false) {}
        ) {
            Column(
                modifier = Modifier
                    .fillMaxSize()
                    .border(1.dp, Color(0xFF433066), RoundedCornerShape(20.dp))
                    .padding(horizontal = 20.dp, vertical = 24.dp),
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.SpaceBetween
            ) {
                Spacer(modifier = Modifier.height(4.dp))
                Image(
                    painter = painterResource(id = R.drawable.ic_trash_delete),
                    contentDescription = "Видалити",
                    modifier = Modifier.size(42.dp)
                )
                Text(
                    text = "Видалити завдання?",
                    fontSize = 24.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color(0xFFF6F2FF),
                    textAlign = TextAlign.Center
                )
                Text(
                    text = "Ви впевнені, що хочете видалити завдання «$taskTitle»?",
                    fontSize = 15.5.sp,
                    fontWeight = FontWeight.Normal,
                    color = Color(0xFFD6CBED),
                    lineHeight = 19.sp,
                    textAlign = TextAlign.Center
                )
                Text(
                    text = "Цю дію буде неможливо скасувати.",
                    fontSize = 15.5.sp,
                    fontWeight = FontWeight.Normal,
                    color = Color(0xFFF5A9BB),
                    lineHeight = 19.sp,
                    textAlign = TextAlign.Center
                )

                Spacer(modifier = Modifier.height(4.dp))
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(12.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .height(52.dp)
                            .background(Color.Transparent, RoundedCornerShape(20.dp))
                            .border(1.dp, Color(0xFF433066), RoundedCornerShape(20.dp))
                            .clip(RoundedCornerShape(20.dp))
                            .clickable { onDismiss() },
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = "Скасувати",
                            fontSize = 16.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color.White
                        )
                    }

                    Box(
                        modifier = Modifier
                            .weight(1f)
                            .height(52.dp)
                            .background(Color(0xFFE22B57), RoundedCornerShape(20.dp))
                            .clip(RoundedCornerShape(20.dp))
                            .clickable { onConfirmDelete() },
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = "Видалити",
                            fontSize = 16.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color.White
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun PlannerHeader(onProfileClick: () -> Unit) {
    Row(
        modifier = Modifier
            .fillMaxWidth()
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
            Image(painter = painterResource(id = R.drawable.ic_profile_user), contentDescription = null, modifier = Modifier.size(20.dp))
        }
    }
}

@Composable
fun PlannerBanner() {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(97.dp)
            .border(0.8.dp, Color(0xFF65418E), RoundedCornerShape(10.dp))
            .clip(RoundedCornerShape(10.dp))
    ) {
        Image(
            painter = painterResource(id = R.drawable.back_greeting_card),
            contentDescription = null,
            modifier = Modifier.fillMaxSize(),
            contentScale = ContentScale.Crop
        )
        Box(modifier = Modifier.fillMaxSize().background(StelloraBackground.copy(alpha = 0.4f)))
        Box(
            modifier = Modifier.fillMaxSize().padding(horizontal = 24.dp),
            contentAlignment = Alignment.CenterStart
        ) {
            Text(text = "Планувальник", fontSize = 27.sp, fontWeight = FontWeight.Normal, color = Color(0xFFF7F3FF))
        }
    }
}

@Composable
fun CalendarSection(viewModel: PlannerViewModel) {
    val context = LocalContext.current
    val todayCal = Calendar.getInstance()
    val todayDay = todayCal.get(Calendar.DAY_OF_MONTH)
    val todayMonth = todayCal.get(Calendar.MONTH)
    val todayYear = todayCal.get(Calendar.YEAR)

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(Color(0xFF140F33), RoundedCornerShape(20.dp))
            .border(1.dp, Color(0xFF453477), RoundedCornerShape(20.dp))
            .padding(16.dp)
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(48.dp)
                .background(Color(0xFF21183F), RoundedCornerShape(12.dp))
                .padding(horizontal = 20.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            Text(text = "〈", fontSize = 22.sp, color = Color(0xFFF7F3FF), modifier = Modifier.clickable { viewModel.previousMonth(context) })
            Text(text = viewModel.currentMonthYear, fontSize = 20.sp, fontWeight = FontWeight.Bold, color = Color(0xFFF7F3FF))
            Text(text = "〉", fontSize = 22.sp, color = Color(0xFFF7F3FF), modifier = Modifier.clickable { viewModel.nextMonth(context) })
        }

        Spacer(modifier = Modifier.height(16.dp))

        Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
            listOf("Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд").forEach { day ->
                Text(text = day, fontSize = 13.sp, color = Color(0xFFAFA1CC), modifier = Modifier.width(40.dp), textAlign = TextAlign.Center)
            }
        }

        Spacer(modifier = Modifier.height(8.dp))

        val calendarDays = viewModel.getCalendarDays()
        val weeks = calendarDays.chunked(7)

        weeks.forEach { week ->
            Row(modifier = Modifier.fillMaxWidth().padding(vertical = 4.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                week.forEach { calDay ->
                    val isSelected = calDay.isCurrentMonth && calDay.dayNum == viewModel.selectedDay && calDay.month == viewModel.selectedMonth
                    val isToday = calDay.isCurrentMonth &&
                            calDay.dayNum == todayDay &&
                            calDay.month == todayMonth &&
                            calDay.year == todayYear

                    Box(
                        modifier = Modifier
                            .size(40.dp)
                            .then(
                                when {
                                    isSelected -> Modifier.background(
                                        Brush.horizontalGradient(listOf(Color(0xFF8538F5), Color(0xFFC432D5))),
                                        RoundedCornerShape(10.dp)
                                    )
                                    isToday -> Modifier.border(1.dp, Color(0xFFBBA4FF), RoundedCornerShape(10.dp))
                                    else -> Modifier.background(Color.Transparent, RoundedCornerShape(10.dp))
                                }
                            )
                            .clickable {
                                viewModel.onDaySelected(calDay.dayNum, calDay.month, calDay.isCurrentMonth)
                            },
                        contentAlignment = Alignment.Center
                    ) {
                        Column(horizontalAlignment = Alignment.CenterHorizontally) {
                            Text(
                                text = calDay.dayNum.toString(),
                                fontSize = 16.sp,
                                fontWeight = if (isSelected || isToday) FontWeight.Bold else FontWeight.Normal,
                                color = if (calDay.isCurrentMonth) Color(0xFFF7F3FF) else Color(0xFF766A95)
                            )
                            val hasTask = viewModel.hasTasksOnDay(calDay.dayNum, calDay.month)
                            if (hasTask) {
                                Text(text = "+", fontSize = 10.sp, color = Color(0xFFC44DD9), lineHeight = 8.sp)
                            }
                        }
                    }
                }
            }
        }
    }
}

@Composable
fun NearestTasksSection(
    tasks: List<TaskItem>,
    onEditTask: (TaskItem) -> Unit,
    onDeleteTask: (TaskItem) -> Unit
) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(Color(0xFF140F33), RoundedCornerShape(20.dp))
            .border(1.dp, Color(0xFF453477), RoundedCornerShape(20.dp))
            .padding(16.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(44.dp, 48.dp).background(Color(0xFF292052), RoundedCornerShape(14.dp)),
                contentAlignment = Alignment.Center
            ) {
                Image(painter = painterResource(id = R.drawable.ic_clock), contentDescription = null, modifier = Modifier.size(24.dp))
            }
            Spacer(modifier = Modifier.width(14.dp))
            Column {
                Text(text = "Найближчі справи", fontSize = 19.sp, fontWeight = FontWeight.Bold, color = Color(0xFFF7F3FF))
                Text(text = "${tasks.size} найближчі завдання", fontSize = 13.sp, color = Color(0xFFAFA1CC))
            }
        }

        Spacer(modifier = Modifier.height(12.dp))

        if (tasks.isEmpty()) {
            Box(modifier = Modifier.fillMaxWidth().height(90.dp), contentAlignment = Alignment.Center) {
                Text(text = "Найближчих справ немає. Час відпочити! 🌙", fontSize = 15.sp, color = Color(0xFF6B5A8A), textAlign = TextAlign.Center)
            }
        } else {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                tasks.forEach { task ->
                    TaskCardWidget(
                        task = task,
                        showCheckbox = false,
                        onToggle = {},
                        onEdit = { onEditTask(task) },
                        onDelete = { onDeleteTask(task) }
                    )
                }
            }
        }
    }
}

@Composable
fun SelectedDateTasksSection(
    viewModel: PlannerViewModel,
    onAddTaskClick: () -> Unit,
    onEditTask: (TaskItem) -> Unit,
    onDeleteTask: (TaskItem) -> Unit
) {
    val context = LocalContext.current

    val dateText = if (viewModel.selectedDay != null) {
        "${viewModel.selectedDay} число"
    } else {
        "День не обрано"
    }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(Color(0xFF140F33), RoundedCornerShape(20.dp))
            .border(1.dp, Color(0xFF453477), RoundedCornerShape(20.dp))
            .padding(16.dp)
    ) {
        Row(verticalAlignment = Alignment.CenterVertically) {
            Box(
                modifier = Modifier.size(44.dp, 48.dp).background(Color(0xFF292052), RoundedCornerShape(14.dp)),
                contentAlignment = Alignment.Center
            ) {
                Image(painter = painterResource(id = R.drawable.ic_calendar_box), contentDescription = null, modifier = Modifier.size(24.dp))
            }
            Spacer(modifier = Modifier.width(14.dp))
            Column {
                Text(text = "Справи на вибрану дату", fontSize = 19.sp, fontWeight = FontWeight.Bold, color = Color(0xFFF7F3FF))
                Text(text = dateText, fontSize = 13.sp, color = Color(0xFFAFA1CC))
            }
        }

        Spacer(modifier = Modifier.height(16.dp))

        Row(
            modifier = Modifier.fillMaxWidth().background(Color(0xFF21183F), RoundedCornerShape(12.dp)).padding(4.dp),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            listOf("Усі", "Активні", "Виконані").forEach { tab ->
                val isSelected = viewModel.selectedTab == tab
                Box(
                    modifier = Modifier.weight(1f).height(38.dp)
                        .then(
                            if (isSelected) Modifier.background(Brush.horizontalGradient(listOf(Color(0xFF8538F5), Color(0xFFC432D5))), RoundedCornerShape(10.dp))
                            else Modifier.background(Color.Transparent, RoundedCornerShape(10.dp))
                        )
                        .clickable { viewModel.onTabSelected(tab) },
                    contentAlignment = Alignment.Center
                ) {
                    Text(text = tab, fontSize = 14.sp, fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal, color = if (isSelected) Color(0xFFF7F3FF) else Color(0xFFD6C9F0))
                }
            }
        }

        Spacer(modifier = Modifier.height(16.dp))

        if (viewModel.selectedDay == null) {
            Box(modifier = Modifier.fillMaxWidth().height(90.dp), contentAlignment = Alignment.Center) {
                Text(text = "Оберіть день у календарі вище 👆", fontSize = 14.sp, color = Color(0xFFAFA1CC))
            }
        } else if (viewModel.filteredTasks.isEmpty()) {
            Box(modifier = Modifier.fillMaxWidth().height(100.dp), contentAlignment = Alignment.Center) {
                Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(4.dp)) {
                    Text(text = "На цей день немає справ ✨", fontSize = 17.sp, fontWeight = FontWeight.Bold, color = Color(0xFFF2EEFF))
                    Text(text = "Можеш відпочити або запланувати щось нове.", fontSize = 13.sp, color = Color(0xFFA89CCF))
                }
            }
        } else {
            Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                viewModel.filteredTasks.forEach { task ->
                    TaskCardWidget(
                        task = task,
                        showCheckbox = true,
                        onToggle = { viewModel.toggleTaskCompletion(context, task.id) },
                        onEdit = { onEditTask(task) },
                        onDelete = { onDeleteTask(task) }
                    )
                }
            }
        }

        Spacer(modifier = Modifier.height(16.dp))

        Box(
            modifier = Modifier
                .fillMaxWidth()
                .height(54.dp)
                .background(Brush.horizontalGradient(listOf(Color(0xFF8538F5), Color(0xFFC432D5))), RoundedCornerShape(12.dp))
                .clickable { onAddTaskClick() },
            contentAlignment = Alignment.Center
        ) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Text(text = "+  ", fontSize = 18.sp, fontWeight = FontWeight.Bold, color = Color.White)
                Text(text = "Додати завдання", fontSize = 16.sp, fontWeight = FontWeight.Bold, color = Color(0xFFF7F3FF))
            }
        }
    }
}

@Composable
fun TaskCardWidget(
    task: TaskItem,
    showCheckbox: Boolean,
    onToggle: () -> Unit,
    onEdit: () -> Unit,
    onDelete: () -> Unit
) {
    val categoryColor = when (task.category) {
        "Навчання" -> Color(0xFF669DFF)
        "Робота" -> Color(0xFFFF64C0)
        else -> Color(0xFFB06CFF)
    }
    val priorityColor = if (task.isDone) Color(0xFFB06CFF) else Color(0xFFDFCF9E)

    var showMenu by remember { mutableStateOf(false) }

    Box(
        modifier = Modifier
            .fillMaxWidth()
            .height(74.dp)
            .background(Color(0xFF1B143D), RoundedCornerShape(12.dp))
            .border(1.dp, Color(0xFF30254F), RoundedCornerShape(12.dp))
            .padding(horizontal = 16.dp, vertical = 14.dp)
    ) {
        Row(
            modifier = Modifier.fillMaxSize(),
            verticalAlignment = Alignment.CenterVertically
        ) {
            if (showCheckbox) {
                Box(
                    modifier = Modifier
                        .size(26.dp)
                        .clip(RoundedCornerShape(7.dp))
                        .then(
                            if (task.isDone) {
                                Modifier.background(Brush.horizontalGradient(listOf(Color(0xFF8538F5), Color(0xFFC432D5))))
                            } else {
                                Modifier.background(Color(0xFF140F33)).border(1.5.dp, Color(0xFF9560E7), RoundedCornerShape(7.dp))
                            }
                        )
                        .clickable { onToggle() },
                    contentAlignment = Alignment.Center
                ) {
                    if (task.isDone) {
                        Text(text = "✓", fontSize = 14.sp, color = Color.White, fontWeight = FontWeight.Bold)
                    }
                }
                Spacer(modifier = Modifier.width(12.dp))
            }

            Box(
                modifier = Modifier
                    .width(4.dp)
                    .height(48.dp)
                    .background(priorityColor, RoundedCornerShape(2.dp))
            )

            Spacer(modifier = Modifier.width(12.dp))

            Column(
                modifier = Modifier
                    .weight(1f)
                    .fillMaxHeight(),
                verticalArrangement = Arrangement.Center
            ) {
                Text(
                    text = task.title,
                    fontSize = 15.sp,
                    color = if (task.isDone) Color(0xFF9386AC) else Color(0xFFF7F3FF),
                    textDecoration = if (task.isDone) TextDecoration.LineThrough else null,
                    maxLines = 1
                )
                Spacer(modifier = Modifier.height(4.dp))
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .height(20.dp)
                            .border(1.dp, categoryColor, RoundedCornerShape(20.dp))
                            .padding(horizontal = 8.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Text(
                            text = task.category,
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Medium,
                            color = categoryColor,
                            maxLines = 1,
                            lineHeight = 12.sp,
                            modifier = Modifier.wrapContentHeight(Alignment.CenterVertically)
                        )
                    }
                    Text(text = task.time, fontSize = 12.sp, color = Color(0xFFAFA1CC))
                }
            }

            Spacer(modifier = Modifier.width(8.dp))

            Box(
                modifier = Modifier
                    .size(32.dp)
                    .clickable { showMenu = true },
                contentAlignment = Alignment.Center
            ) {
                Text(text = "⋮", fontSize = 20.sp, fontWeight = FontWeight.Bold, color = Color.White)

                DropdownMenu(
                    expanded = showMenu,
                    onDismissRequest = { showMenu = false },
                    containerColor = Color(0xFF211841)
                ) {
                    DropdownMenuItem(
                        text = { Text("Редагувати", color = Color(0xFFF7F3FF)) },
                        onClick = {
                            showMenu = false
                            onEdit()
                        }
                    )
                    DropdownMenuItem(
                        text = { Text("Видалити", color = Color(0xFFFF8397)) },
                        onClick = {
                            showMenu = false
                            onDelete()
                        }
                    )
                }
            }
        }
    }
}

@Composable
fun StelloraCalendarPickerDialog(
    initialDateStr: String,
    onDismiss: () -> Unit,
    onDateSelected: (String) -> Unit
) {
    val todayCal = Calendar.getInstance()
    val todayYear = todayCal.get(Calendar.YEAR)
    val todayMonth = todayCal.get(Calendar.MONTH)
    val todayDay = todayCal.get(Calendar.DAY_OF_MONTH)

    val parts = initialDateStr.split('.')
    val initDay = parts.getOrNull(0)?.toIntOrNull() ?: todayDay
    val initMonth = (parts.getOrNull(1)?.toIntOrNull() ?: (todayMonth + 1)) - 1
    val initYear = parts.getOrNull(2)?.toIntOrNull() ?: todayYear

    var displayYear by remember { mutableStateOf(initYear) }
    var displayMonth by remember { mutableStateOf(initMonth) }

    var selectedDay by remember { mutableStateOf(initDay) }
    var selectedMonth by remember { mutableStateOf(initMonth) }
    var selectedYear by remember { mutableStateOf(initYear) }

    val monthsNames = arrayOf(
        "Січень", "Лютий", "Березень", "Квітень", "Травень", "Червень",
        "Липень", "Серпень", "Вересень", "Жовтень", "Листопад", "Грудень"
    )

    val calendarDays = remember(displayYear, displayMonth) {
        val list = mutableListOf<Triple<Int, Int, Boolean>>()
        val tempCal = Calendar.getInstance().apply { set(displayYear, displayMonth, 1) }
        val firstDayOfWeek = tempCal.get(Calendar.DAY_OF_WEEK)
        val startOffset = (firstDayOfWeek + 5) % 7

        val prevCal = Calendar.getInstance().apply { set(displayYear, displayMonth, 1); add(Calendar.MONTH, -1) }
        val daysInPrev = prevCal.getActualMaximum(Calendar.DAY_OF_MONTH)
        for (i in startOffset - 1 downTo 0) {
            list.add(Triple(daysInPrev - i, prevCal.get(Calendar.MONTH), false))
        }

        val daysInCurr = tempCal.getActualMaximum(Calendar.DAY_OF_MONTH)
        for (i in 1..daysInCurr) {
            list.add(Triple(i, displayMonth, true))
        }

        val remaining = 7 - (list.size % 7)
        if (remaining < 7) {
            val nextMonthVal = if (displayMonth == 11) 0 else displayMonth + 1
            for (i in 1..remaining) {
                list.add(Triple(i, nextMonthVal, false))
            }
        }
        list
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xAB342A52))
            .clickable(onClick = onDismiss),
        contentAlignment = Alignment.Center
    ) {
        Column(
            modifier = Modifier
                .width(340.dp)
                .background(Color(0xFF140F33), RoundedCornerShape(20.dp))
                .border(1.dp, Color(0xFF453477), RoundedCornerShape(20.dp))
                .padding(16.dp)
                .clickable(enabled = false) {}
        ) {
            Text(text = "Оберіть дату", fontSize = 18.sp, fontWeight = FontWeight.Bold, color = Color(0xFFF7F3FF))
            Spacer(modifier = Modifier.height(12.dp))

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(42.dp)
                    .background(Color(0xFF21183F), RoundedCornerShape(10.dp))
                    .padding(horizontal = 16.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(
                    text = "〈",
                    fontSize = 18.sp,
                    color = Color(0xFFF7F3FF),
                    modifier = Modifier.clickable {
                        if (displayMonth == 0) {
                            displayMonth = 11
                            displayYear--
                        } else {
                            displayMonth--
                        }
                    }
                )
                Text(text = "${monthsNames[displayMonth]} $displayYear", fontSize = 16.sp, fontWeight = FontWeight.Bold, color = Color(0xFFF7F3FF))
                Text(
                    text = "〉",
                    fontSize = 18.sp,
                    color = Color(0xFFF7F3FF),
                    modifier = Modifier.clickable {
                        if (displayMonth == 11) {
                            displayMonth = 0
                            displayYear++
                        } else {
                            displayMonth++
                        }
                    }
                )
            }

            Spacer(modifier = Modifier.height(12.dp))

            Row(modifier = Modifier.fillMaxWidth(), horizontalArrangement = Arrangement.SpaceBetween) {
                listOf("Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд").forEach { day ->
                    Text(text = day, fontSize = 12.sp, color = Color(0xFFAFA1CC), modifier = Modifier.width(36.dp), textAlign = TextAlign.Center)
                }
            }

            Spacer(modifier = Modifier.height(8.dp))

            val weeks = calendarDays.chunked(7)
            weeks.forEach { week ->
                Row(modifier = Modifier.fillMaxWidth().padding(vertical = 3.dp), horizontalArrangement = Arrangement.SpaceBetween) {
                    week.forEach { (dayNum, monthVal, isCurrMonth) ->
                        val isPast = if (displayYear < todayYear) true
                        else if (displayYear == todayYear && monthVal < todayMonth) true
                        else if (displayYear == todayYear && monthVal == todayMonth && dayNum < todayDay && isCurrMonth) true
                        else !isCurrMonth

                        val isSelected = isCurrMonth && dayNum == selectedDay && monthVal == selectedMonth && displayYear == selectedYear

                        Box(
                            modifier = Modifier
                                .size(36.dp)
                                .then(
                                    if (isSelected) {
                                        Modifier.background(Brush.horizontalGradient(listOf(Color(0xFF8538F5), Color(0xFFC432D5))), RoundedCornerShape(8.dp))
                                    } else {
                                        Modifier.background(Color.Transparent, RoundedCornerShape(8.dp))
                                    }
                                )
                                .clickable(enabled = !isPast) {
                                    if (isCurrMonth && !isPast) {
                                        selectedDay = dayNum
                                        selectedMonth = displayMonth
                                        selectedYear = displayYear
                                    }
                                },
                            contentAlignment = Alignment.Center
                        ) {
                            Text(
                                text = dayNum.toString(),
                                fontSize = 14.sp,
                                color = when {
                                    isPast -> Color(0xFF4A3F6B)
                                    isSelected -> Color(0xFFF7F3FF)
                                    else -> Color(0xFF766A95)
                                },
                                fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal
                            )
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(16.dp))

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(44.dp)
                    .background(Brush.horizontalGradient(listOf(Color(0xFF8538F5), Color(0xFFC432D5))), RoundedCornerShape(10.dp))
                    .clickable {
                        val formattedMonth = String.format("%02d", selectedMonth + 1)
                        val formattedDay = String.format("%02d", selectedDay)
                        onDateSelected("$formattedDay.$formattedMonth.$selectedYear")
                        onDismiss()
                    },
                contentAlignment = Alignment.Center
            ) {
                Text(text = "Підтвердити", fontSize = 15.sp, fontWeight = FontWeight.Bold, color = Color.White)
            }
        }
    }
}

@Composable
fun StelloraTimePickerDialog(
    initialTimeStr: String,
    onDismiss: () -> Unit,
    onTimeSelected: (String) -> Unit
) {
    val parts = initialTimeStr.split(':')
    var selectedHour by remember { mutableStateOf(parts.getOrNull(0)?.toIntOrNull() ?: 9) }
    var selectedMinute by remember { mutableStateOf(parts.getOrNull(1)?.toIntOrNull() ?: 0) }

    val hours = (0..23).toList()
    val minutes = (0..59).toList()

    val hourListState = rememberLazyListState(initialFirstVisibleItemIndex = maxOf(0, selectedHour))
    val minuteListState = rememberLazyListState(initialFirstVisibleItemIndex = maxOf(0, selectedMinute))

    val hourFlingBehavior = rememberSnapFlingBehavior(lazyListState = hourListState)
    val minuteFlingBehavior = rememberSnapFlingBehavior(lazyListState = minuteListState)

    LaunchedEffect(hourListState.isScrollInProgress) {
        if (!hourListState.isScrollInProgress) {
            val layoutInfo = hourListState.layoutInfo
            val viewportCenter = layoutInfo.viewportStartOffset + (layoutInfo.viewportEndOffset - layoutInfo.viewportStartOffset) / 2
            val centeredItem = layoutInfo.visibleItemsInfo.minByOrNull { kotlin.math.abs((it.offset + it.size / 2) - viewportCenter) }
            centeredItem?.let {
                if (it.index in hours.indices) {
                    selectedHour = hours[it.index]
                }
            }
        }
    }

    LaunchedEffect(minuteListState.isScrollInProgress) {
        if (!minuteListState.isScrollInProgress) {
            val layoutInfo = minuteListState.layoutInfo
            val viewportCenter = layoutInfo.viewportStartOffset + (layoutInfo.viewportEndOffset - layoutInfo.viewportStartOffset) / 2
            val centeredItem = layoutInfo.visibleItemsInfo.minByOrNull { kotlin.math.abs((it.offset + it.size / 2) - viewportCenter) }
            centeredItem?.let {
                if (it.index in minutes.indices) {
                    selectedMinute = minutes[it.index]
                }
            }
        }
    }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xAB342A52))
            .clickable(onClick = onDismiss),
        contentAlignment = Alignment.Center
    ) {
        Column(
            modifier = Modifier
                .width(300.dp)
                .background(Color(0xFF140F33), RoundedCornerShape(20.dp))
                .border(1.dp, Color(0xFF453477), RoundedCornerShape(20.dp))
                .padding(20.dp)
                .clickable(enabled = false) {},
            horizontalAlignment = Alignment.CenterHorizontally
        ) {
            Text(text = "Оберіть час", fontSize = 18.sp, fontWeight = FontWeight.Bold, color = Color(0xFFF7F3FF))
            Spacer(modifier = Modifier.height(16.dp))

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(160.dp)
                    .background(Color(0xFF21183F), RoundedCornerShape(12.dp))
                    .border(1.dp, Color(0xFF453477), RoundedCornerShape(12.dp)),
                contentAlignment = Alignment.Center
            ) {
                Box(
                    modifier = Modifier
                        .fillMaxWidth(0.85f)
                        .height(36.dp)
                        .background(Color(0xFF8538F5).copy(alpha = 0.3f), RoundedCornerShape(8.dp))
                )

                Row(
                    modifier = Modifier.fillMaxSize(),
                    horizontalArrangement = Arrangement.Center,
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    LazyColumn(
                        state = hourListState,
                        flingBehavior = hourFlingBehavior,
                        modifier = Modifier.width(70.dp).fillMaxHeight(),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        contentPadding = PaddingValues(vertical = 62.dp),
                        verticalArrangement = Arrangement.spacedBy(2.dp)
                    ) {
                        items(hours) { hour ->
                            val isSelected = hour == selectedHour
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(36.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = String.format("%02d", hour),
                                    fontSize = if (isSelected) 20.sp else 15.sp,
                                    fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal,
                                    color = if (isSelected) Color(0xFFF7F3FF) else Color(0xFF766A95)
                                )
                            }
                        }
                    }

                    Text(text = ":", fontSize = 22.sp, fontWeight = FontWeight.Bold, color = Color(0xFFF7F3FF), modifier = Modifier.padding(horizontal = 8.dp))

                    LazyColumn(
                        state = minuteListState,
                        flingBehavior = minuteFlingBehavior,
                        modifier = Modifier.width(70.dp).fillMaxHeight(),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        contentPadding = PaddingValues(vertical = 62.dp),
                        verticalArrangement = Arrangement.spacedBy(2.dp)
                    ) {
                        items(minutes) { minute ->
                            val isSelected = minute == selectedMinute
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .height(36.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = String.format("%02d", minute),
                                    fontSize = if (isSelected) 20.sp else 15.sp,
                                    fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal,
                                    color = if (isSelected) Color(0xFFF7F3FF) else Color(0xFF766A95)
                                )
                            }
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(20.dp))

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(44.dp)
                    .background(Brush.horizontalGradient(listOf(Color(0xFF8538F5), Color(0xFFC432D5))), RoundedCornerShape(10.dp))
                    .clickable {
                        onTimeSelected(String.format("%02d:%02d", selectedHour, selectedMinute))
                        onDismiss()
                    },
                contentAlignment = Alignment.Center
            ) {
                Text(text = "Підтвердити", fontSize = 15.sp, fontWeight = FontWeight.Bold, color = Color.White)
            }
        }
    }
}

@Composable
fun AddTaskBottomSheet(
    initialDate: String,
    categories: List<com.stellora.mobile.data.model.CategoryResponse>,
    selectedCategoryId: Int,
    onCategorySelected: (Int) -> Unit,
    onDismiss: () -> Unit,
    onSave: (title: String, date: String, time: String, categoryId: Int) -> Unit
) {
    var title by remember { mutableStateOf("") }
    var date by remember { mutableStateOf(initialDate) }
    val nowCal = Calendar.getInstance()
    val defaultTime = String.format("%02d:%02d", nowCal.get(Calendar.HOUR_OF_DAY), nowCal.get(Calendar.MINUTE))
    var time by remember { mutableStateOf(defaultTime) }

    var showCalendarPicker by remember { mutableStateOf(false) }
    var showTimePicker by remember { mutableStateOf(false) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xAB342A52))
            .clickable(onClick = onDismiss),
        contentAlignment = Alignment.BottomCenter
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color(0xFF151031), RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
                .border(1.5.dp, Color(0xFF7045A2), RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
                .padding(horizontal = 24.dp, vertical = 12.dp)
                .clickable(enabled = false) {}
        ) {
            Box(
                modifier = Modifier
                    .width(40.dp)
                    .height(4.dp)
                    .background(Color(0xFF766A95), RoundedCornerShape(2.dp))
                    .align(Alignment.CenterHorizontally)
            )

            Spacer(modifier = Modifier.height(16.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(text = "Додати справу", fontSize = 21.sp, fontWeight = FontWeight.Bold, color = Color(0xFFF7F3FF))
                Box(
                    modifier = Modifier
                        .size(44.dp)
                        .background(Color(0xFF211841), RoundedCornerShape(12.dp))
                        .clickable { onDismiss() },
                    contentAlignment = Alignment.Center
                ) {
                    Text(text = "✕", fontSize = 16.sp, color = Color(0xFFBDB0D9))
                }
            }

            Spacer(modifier = Modifier.height(20.dp))

            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(text = "Назва справи", fontSize = 14.sp, color = Color(0xFFBDB0D9))
                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it },
                    placeholder = { Text("Введіть назву...", color = Color(0xFF766A95)) },
                    singleLine = true,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedTextColor = Color(0xFFF7F3FF),
                        unfocusedTextColor = Color(0xFFF7F3FF),
                        focusedBorderColor = Color(0xFF7045A2),
                        unfocusedBorderColor = Color(0xFF453477),
                        focusedContainerColor = Color(0xFF211841),
                        unfocusedContainerColor = Color(0xFF211841)
                    ),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                )
            }

            Spacer(modifier = Modifier.height(16.dp))

            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(text = "Категорія", fontSize = 14.sp, color = Color(0xFFBDB0D9))

                if (categories.isEmpty()) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(38.dp),
                        contentAlignment = Alignment.CenterStart
                    ) {
                        Text(text = "Завантаження категорій...", fontSize = 13.sp, color = Color(0xFF766A95))
                    }
                } else {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        categories.forEach { cat ->
                            val isSelected = cat.id == selectedCategoryId
                            Box(
                                modifier = Modifier
                                    .height(38.dp)
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(
                                        if (isSelected) Brush.horizontalGradient(listOf(Color(0xFF8538F5), Color(0xFFC432D5)))
                                        else Brush.linearGradient(listOf(Color(0xFF211841), Color(0xFF211841)))
                                    )
                                    .border(
                                        1.dp,
                                        if (isSelected) Color.Transparent else Color(0xFF453477),
                                        RoundedCornerShape(10.dp)
                                    )
                                    .clickable { onCategorySelected(cat.id) }
                                    .padding(horizontal = 14.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = cat.name,
                                    fontSize = 13.sp,
                                    color = if (isSelected) Color.White else Color(0xFFBDB0D9),
                                    fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal
                                )
                            }
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(16.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .clickable { showCalendarPicker = true },
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(text = "Дата", fontSize = 14.sp, color = Color(0xFFBDB0D9))
                    Box(modifier = Modifier.fillMaxWidth()) {
                        OutlinedTextField(
                            value = date,
                            onValueChange = {},
                            readOnly = true,
                            enabled = false,
                            singleLine = true,
                            colors = OutlinedTextFieldDefaults.colors(
                                disabledTextColor = Color(0xFFF7F3FF),
                                disabledBorderColor = Color(0xFF453477),
                                disabledContainerColor = Color(0xFF211841)
                            ),
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }

                Column(
                    modifier = Modifier
                        .weight(1f)
                        .clickable { showTimePicker = true },
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(text = "Час", fontSize = 14.sp, color = Color(0xFFBDB0D9))
                    Box(modifier = Modifier.fillMaxWidth()) {
                        OutlinedTextField(
                            value = time,
                            onValueChange = {},
                            readOnly = true,
                            enabled = false,
                            singleLine = true,
                            colors = OutlinedTextFieldDefaults.colors(
                                disabledTextColor = Color(0xFFF7F3FF),
                                disabledBorderColor = Color(0xFF453477),
                                disabledContainerColor = Color(0xFF211841)
                            ),
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(24.dp))

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp)
                    .background(Brush.horizontalGradient(listOf(Color(0xFF8538F5), Color(0xFFC432D5))), RoundedCornerShape(12.dp))
                    .clickable {
                        if (title.isNotBlank()) {
                            onSave(title, date, time, selectedCategoryId)
                        }
                    },
                contentAlignment = Alignment.Center
            ) {
                Text(text = "Зберегти зміни", fontSize = 16.sp, fontWeight = FontWeight.Bold, color = Color(0xFFF7F3FF))
            }

            Spacer(modifier = Modifier.height(12.dp))

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp)
                    .background(Color(0xFF211841), RoundedCornerShape(12.dp))
                    .border(1.dp, Color(0xFF7045A2), RoundedCornerShape(12.dp))
                    .clickable { onDismiss() },
                contentAlignment = Alignment.Center
            ) {
                Text(text = "Скасувати", fontSize = 15.sp, color = Color(0xFFF7F3FF))
            }

            Spacer(modifier = Modifier.height(20.dp))
        }

        if (showCalendarPicker) {
            StelloraCalendarPickerDialog(
                initialDateStr = date,
                onDismiss = { showCalendarPicker = false },
                onDateSelected = { date = it }
            )
        }

        if (showTimePicker) {
            StelloraTimePickerDialog(
                initialTimeStr = time,
                onDismiss = { showTimePicker = false },
                onTimeSelected = { time = it }
            )
        }
    }
}

@Composable
fun EditTaskBottomSheet(
    taskTitle: String,
    taskDate: String,
    taskTime: String,
    categories: List<com.stellora.mobile.data.model.CategoryResponse>,
    selectedCategoryId: Int,
    onCategorySelected: (Int) -> Unit,
    onDismiss: () -> Unit,
    onSave: (title: String, date: String, time: String, categoryId: Int) -> Unit,
    onDelete: () -> Unit
) {
    var title by remember { mutableStateOf(taskTitle) }
    var date by remember { mutableStateOf(taskDate) }
    var time by remember { mutableStateOf(taskTime) }

    var selectedCatId by remember { mutableStateOf(selectedCategoryId) }

    var showCalendarPicker by remember { mutableStateOf(false) }
    var showTimePicker by remember { mutableStateOf(false) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xAB342A52))
            .clickable(onClick = onDismiss),
        contentAlignment = Alignment.BottomCenter
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color(0xFF151031), RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
                .border(1.5.dp, Color(0xFF7045A2), RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
                .padding(horizontal = 24.dp, vertical = 12.dp)
                .clickable(enabled = false) {}
        ) {
            Box(
                modifier = Modifier
                    .width(40.dp)
                    .height(4.dp)
                    .background(Color(0xFF766A95), RoundedCornerShape(2.dp))
                    .align(Alignment.CenterHorizontally)
            )

            Spacer(modifier = Modifier.height(16.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Text(text = "Редагувати справу", fontSize = 21.sp, fontWeight = FontWeight.Bold, color = Color(0xFFF7F3FF))
                Box(
                    modifier = Modifier
                        .size(44.dp)
                        .background(Color(0xFF211841), RoundedCornerShape(12.dp))
                        .clickable { onDismiss() },
                    contentAlignment = Alignment.Center
                ) {
                    Text(text = "✕", fontSize = 16.sp, color = Color(0xFFBDB0D9))
                }
            }

            Spacer(modifier = Modifier.height(20.dp))

            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(text = "Назва справи", fontSize = 14.sp, color = Color(0xFFBDB0D9))
                OutlinedTextField(
                    value = title,
                    onValueChange = { title = it },
                    singleLine = true,
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedTextColor = Color(0xFFF7F3FF),
                        unfocusedTextColor = Color(0xFFF7F3FF),
                        focusedBorderColor = Color(0xFF7045A2),
                        unfocusedBorderColor = Color(0xFF453477),
                        focusedContainerColor = Color(0xFF211841),
                        unfocusedContainerColor = Color(0xFF211841)
                    ),
                    shape = RoundedCornerShape(12.dp),
                    modifier = Modifier.fillMaxWidth()
                )
            }

            Spacer(modifier = Modifier.height(16.dp))

            Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                Text(text = "Категорія", fontSize = 14.sp, color = Color(0xFFBDB0D9))

                if (categories.isEmpty()) {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .height(38.dp),
                        contentAlignment = Alignment.CenterStart
                    ) {
                        Text(text = "Завантаження категорій...", fontSize = 13.sp, color = Color(0xFF766A95))
                    }
                } else {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .horizontalScroll(rememberScrollState()),
                        horizontalArrangement = Arrangement.spacedBy(8.dp)
                    ) {
                        categories.forEach { cat ->
                            val isSelected = cat.id == selectedCatId
                            Box(
                                modifier = Modifier
                                    .height(38.dp)
                                    .clip(RoundedCornerShape(10.dp))
                                    .background(
                                        if (isSelected) Brush.horizontalGradient(listOf(Color(0xFF8538F5), Color(0xFFC432D5)))
                                        else Brush.linearGradient(listOf(Color(0xFF211841), Color(0xFF211841)))
                                    )
                                    .border(
                                        1.dp,
                                        if (isSelected) Color.Transparent else Color(0xFF453477),
                                        RoundedCornerShape(10.dp)
                                    )
                                    .clickable {
                                        selectedCatId = cat.id
                                        onCategorySelected(cat.id)
                                    }
                                    .padding(horizontal = 14.dp),
                                contentAlignment = Alignment.Center
                            ) {
                                Text(
                                    text = cat.name,
                                    fontSize = 13.sp,
                                    color = if (isSelected) Color.White else Color(0xFFBDB0D9),
                                    fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal
                                )
                            }
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(16.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .clickable { showCalendarPicker = true },
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(text = "Дата", fontSize = 14.sp, color = Color(0xFFBDB0D9))
                    Box(modifier = Modifier.fillMaxWidth()) {
                        OutlinedTextField(
                            value = date,
                            onValueChange = {},
                            readOnly = true,
                            enabled = false,
                            singleLine = true,
                            colors = OutlinedTextFieldDefaults.colors(
                                disabledTextColor = Color(0xFFF7F3FF),
                                disabledBorderColor = Color(0xFF453477),
                                disabledContainerColor = Color(0xFF211841)
                            ),
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }

                Column(
                    modifier = Modifier
                        .weight(1f)
                        .clickable { showTimePicker = true },
                    verticalArrangement = Arrangement.spacedBy(8.dp)
                ) {
                    Text(text = "Час", fontSize = 14.sp, color = Color(0xFFBDB0D9))
                    Box(modifier = Modifier.fillMaxWidth()) {
                        OutlinedTextField(
                            value = time,
                            onValueChange = {},
                            readOnly = true,
                            enabled = false,
                            singleLine = true,
                            colors = OutlinedTextFieldDefaults.colors(
                                disabledTextColor = Color(0xFFF7F3FF),
                                disabledBorderColor = Color(0xFF453477),
                                disabledContainerColor = Color(0xFF211841)
                            ),
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth()
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(24.dp))

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(52.dp)
                    .background(Brush.horizontalGradient(listOf(Color(0xFF8538F5), Color(0xFFC432D5))), RoundedCornerShape(12.dp))
                    .clickable {
                        if (title.isNotBlank()) {
                            onSave(title, date, time, selectedCatId)
                        }
                    },
                contentAlignment = Alignment.Center
            ) {
                Text(text = "Зберегти зміни", fontSize = 16.sp, fontWeight = FontWeight.Bold, color = Color(0xFFF7F3FF))
            }

            Spacer(modifier = Modifier.height(12.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(10.dp)
            ) {
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .height(48.dp)
                        .background(Color(0xFF211841), RoundedCornerShape(12.dp))
                        .border(1.dp, Color(0xFF7045A2), RoundedCornerShape(12.dp))
                        .clickable { onDismiss() },
                    contentAlignment = Alignment.Center
                ) {
                    Text(text = "Скасувати", fontSize = 15.sp, color = Color(0xFFF7F3FF))
                }

                Box(
                    modifier = Modifier
                        .weight(1f)
                        .height(48.dp)
                        .background(Color(0xFF211841), RoundedCornerShape(12.dp))
                        .border(1.dp, Color(0xFF814156), RoundedCornerShape(12.dp))
                        .clickable { onDelete() },
                    contentAlignment = Alignment.Center
                ) {
                    Text(text = "Видалити справу", fontSize = 15.sp, fontWeight = FontWeight.SemiBold, color = Color(0xFFFF8397))
                }
            }

            Spacer(modifier = Modifier.height(20.dp))
        }

        if (showCalendarPicker) {
            StelloraCalendarPickerDialog(
                initialDateStr = date,
                onDismiss = { showCalendarPicker = false },
                onDateSelected = { date = it }
            )
        }

        if (showTimePicker) {
            StelloraTimePickerDialog(
                initialTimeStr = time,
                onDismiss = { showTimePicker = false },
                onTimeSelected = { time = it }
            )
        }
    }
}