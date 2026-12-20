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
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.filled.ArrowBack
import androidx.compose.material.icons.filled.Add
import androidx.compose.material.icons.filled.Check
import androidx.compose.material.icons.filled.Close
import androidx.compose.material.icons.filled.MoreVert
import androidx.compose.material.icons.outlined.*
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.lifecycle.viewmodel.compose.viewModel
import com.stellora.mobile.R
import com.stellora.mobile.data.model.GoalItem
import com.stellora.mobile.data.model.GoalTaskItem
import com.stellora.mobile.ui.theme.*
import com.stellora.mobile.viewmodel.GoalViewModel
import androidx.compose.ui.platform.LocalContext

@Composable
fun GoalDetailsScreen(
    onBackToGoals: () -> Unit,
    onProfileClick: () -> Unit,
    onHomeClick: () -> Unit = onBackToGoals,
    onJournalClick: () -> Unit = {},
    onCheckClick: () -> Unit = {},
    onSpaceClick: () -> Unit = {},
    onPlannerClick: () -> Unit = {},
    onStatsClick: () -> Unit = {},
    goalViewModel: GoalViewModel = viewModel()
) {
    val context = LocalContext.current
    val goal = goalViewModel.currentGoal

    var showAddTaskSheet by remember { mutableStateOf(false) }
    var editingTask by remember { mutableStateOf<GoalTaskItem?>(null) }
    var deletingTask by remember { mutableStateOf<GoalTaskItem?>(null) }
    var showEditGoalSheet by remember { mutableStateOf(false) }
    var showCreateGoalSheet by remember { mutableStateOf(false) }
    var showDeleteGoalDialog by remember { mutableStateOf(false) }
    var isPopupMenuVisible by remember { mutableStateOf(false) }

    LaunchedEffect(Unit) {
        goalViewModel.loadGoals(context)
    }

    val isOverlayOpen = showAddTaskSheet ||
            editingTask != null ||
            deletingTask != null ||
            showEditGoalSheet ||
            showCreateGoalSheet ||
            showDeleteGoalDialog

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
            GoalTopHeader(onProfileClick = onProfileClick)

            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier
                    .clip(RoundedCornerShape(8.dp))
                    .clickable { onBackToGoals() }
                    .padding(vertical = 4.dp)
            ) {
                Icon(
                    imageVector = Icons.AutoMirrored.Filled.ArrowBack,
                    contentDescription = "Назад",
                    tint = Color(0xFFB79CFF),
                    modifier = Modifier.size(18.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = "Мої цілі",
                    fontSize = 15.sp,
                    color = Color(0xFFB79CFF)
                )
                Text(
                    text = "  /  ",
                    fontSize = 15.sp,
                    color = Color(0xFF6B6290)
                )
                Text(
                    text = "Деталі цілі",
                    fontSize = 15.sp,
                    color = Color.White,
                    fontWeight = FontWeight.Medium
                )
            }

            goalViewModel.errorMessage?.let { err ->
                Box(
                    modifier = Modifier
                        .fillMaxWidth()
                        .border(1.5.dp, Color(0xFFA855F7), RoundedCornerShape(14.dp))
                        .background(Color(0xFF1A103C), RoundedCornerShape(14.dp))
                        .padding(14.dp)
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier.fillMaxWidth()
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.WarningAmber,
                            contentDescription = null,
                            tint = Color(0xFFD8B4FE),
                            modifier = Modifier.size(22.dp)
                        )
                        Spacer(modifier = Modifier.width(12.dp))
                        Column(modifier = Modifier.weight(1f)) {
                            Text(
                                text = "Помилка збереження",
                                fontSize = 14.sp,
                                fontWeight = FontWeight.Bold,
                                color = Color.White
                            )
                            Text(
                                text = err,
                                fontSize = 12.sp,
                                color = Color(0xFFCFC8E3)
                            )
                        }
                        IconButton(
                            onClick = { goalViewModel.errorMessage = null },
                            modifier = Modifier.size(24.dp)
                        ) {
                            Icon(
                                imageVector = Icons.Default.Close,
                                contentDescription = "Закрити",
                                tint = Color(0xFFCFC8E3),
                                modifier = Modifier.size(16.dp)
                            )
                        }
                    }
                }
            }

            when {
                goalViewModel.isLoading && goal == null -> {
                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(vertical = 80.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        CircularProgressIndicator(color = Color(0xFFA855F7))
                    }
                }

                goal == null -> {
                    EmptyGoalsStateCard(
                        onAddGoalClick = { showCreateGoalSheet = true }
                    )
                }

                else -> {
                    GoalHeroCard(
                        goal = goal,
                        onEditClick = { showEditGoalSheet = true },
                        onDeleteClick = { showDeleteGoalDialog = true }
                    )

                    Box(
                        modifier = Modifier
                            .fillMaxWidth()
                            .border(1.3.dp, Color(0xFF2E2552), RoundedCornerShape(20.dp))
                            .background(Color(0xFF17112F), RoundedCornerShape(20.dp))
                            .padding(18.dp)
                    ) {
                        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                            Text(
                                text = "Опис цілі",
                                fontSize = 20.sp,
                                fontWeight = FontWeight.Bold,
                                color = Color.White
                            )
                            Text(
                                text = goal.description,
                                fontSize = 15.sp,
                                lineHeight = 21.sp,
                                color = Color(0xFFCFC8E3)
                            )
                        }
                    }

                    GoalProgressCard(percent = goal.progressPercent)

                    RelatedTasksCard(
                        tasks = goal.tasks,
                        onAddTaskClick = { showAddTaskSheet = true },
                        onToggleTask = { taskId -> goalViewModel.toggleTaskCompletion(goal.id, taskId, context = context) },
                        onEditTask = { task -> editingTask = task },
                        onDeleteTask = { task -> deletingTask = task }
                    )
                }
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
                        Box(
                            modifier = Modifier.size(40.dp).clip(CircleShape).clickable { isPopupMenuVisible = false; onPlannerClick() },
                            contentAlignment = Alignment.Center
                        ) {
                            Image(painter = painterResource(id = R.drawable.ic_popup_planner), contentDescription = "Планувальник", modifier = Modifier.size(24.dp))
                        }

                        Box(
                            modifier = Modifier.size(40.dp).clip(CircleShape).clickable { isPopupMenuVisible = false },
                            contentAlignment = Alignment.Center
                        ) {
                            Image(painter = painterResource(id = R.drawable.ic_popup_goal), contentDescription = "Ціль", modifier = Modifier.size(24.dp))
                        }

                        Box(
                            modifier = Modifier.size(40.dp).clip(CircleShape).clickable { isPopupMenuVisible = false; onStatsClick() },
                            contentAlignment = Alignment.Center
                        ) {
                            Image(painter = painterResource(id = R.drawable.ic_popup_stats), contentDescription = "Статистика", modifier = Modifier.size(24.dp))
                        }

                        Box(
                            modifier = Modifier.size(40.dp).clip(CircleShape).clickable { isPopupMenuVisible = false; onProfileClick() },
                            contentAlignment = Alignment.Center
                        ) {
                            Image(painter = painterResource(id = R.drawable.ic_popup_profile), contentDescription = "Профіль", modifier = Modifier.size(24.dp))
                        }
                    }
                }
            }
        }

        if (!isOverlayOpen) {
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
                                    Modifier
                                        .background(StelloraPrimaryPurple.copy(alpha = 0.5f), RoundedCornerShape(22.dp))
                                        .border(1.dp, StelloraBorderPurple, RoundedCornerShape(22.dp))
                                } else {
                                    Modifier
                                }
                            )
                            .clickable { isPopupMenuVisible = !isPopupMenuVisible },
                        contentAlignment = Alignment.Center
                    ) {
                        Image(painter = painterResource(id = R.drawable.ic_nav_menu), contentDescription = null, modifier = Modifier.size(20.dp))
                    }
                }
            }
        }

        if (showAddTaskSheet && goal != null) {
            GoalTaskFormBottomSheet(
                sheetTitle = "Додати завдання",
                goals = goalViewModel.goals,
                initialGoalId = goal.id,
                initialTask = null,
                onDismiss = { showAddTaskSheet = false },
                onSave = { targetGoalId, title, desc, date, time, isCompleted ->
                    goalViewModel.addTaskToGoal(
                        goalId = targetGoalId,
                        title = title,
                        description = desc,
                        date = date,
                        time = time,
                        isCompleted = isCompleted,
                        context = context
                    )
                    showAddTaskSheet = false
                }
            )
        }

        if (editingTask != null && goal != null) {
            GoalTaskFormBottomSheet(
                sheetTitle = "Редагувати завдання",
                goals = goalViewModel.goals,
                initialGoalId = goal.id,
                initialTask = editingTask,
                onDismiss = { editingTask = null },
                onSave = { targetGoalId, title, desc, date, time, isCompleted ->
                    goalViewModel.updateGoalTask(
                        goalId = targetGoalId,
                        taskId = editingTask!!.id,
                        title = title,
                        description = desc,
                        date = date,
                        time = time,
                        isCompleted = isCompleted,
                        context = context
                    )
                    editingTask = null
                },
                onDelete = {
                    val toDelete = editingTask
                    editingTask = null
                    deletingTask = toDelete
                }
            )
        }

        if (showEditGoalSheet && goal != null) {
            EditGoalBottomSheet(
                goal = goal,
                onDismiss = { showEditGoalSheet = false },
                onSave = { newTitle, newDesc, newDeadline ->
                    goalViewModel.updateGoal(
                        goalId = goal.id,
                        title = newTitle,
                        description = newDesc,
                        deadline = newDeadline,
                        context = context
                    )
                    showEditGoalSheet = false
                }
            )
        }
    }

    if (deletingTask != null && goal != null) {
        DeleteConfirmDialog(
            title = "Видалити завдання?",
            description = "Ви впевнені, що хочете видалити завдання «${deletingTask!!.title}»?",
            onDismiss = { deletingTask = null },
            onConfirm = {
                goalViewModel.deleteGoalTask(goal.id, deletingTask!!.id, context = context)
                deletingTask = null
            }
        )
    }

    if (showDeleteGoalDialog && goal != null) {
        DeleteConfirmDialog(
            title = "Видалити ціль?",
            description = "Ви впевнені, що хочете видалити ціль «${goal.title}» разом з усіма завданнями?",
            onDismiss = { showDeleteGoalDialog = false },
            onConfirm = {
                goalViewModel.deleteGoal(goal.id, context = context)
                showDeleteGoalDialog = false
                onBackToGoals()
            }
        )
    }
}

@Composable
private fun GoalTopHeader(onProfileClick: () -> Unit) {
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
private fun GoalHeroCard(
    goal: GoalItem,
    onEditClick: () -> Unit,
    onDeleteClick: () -> Unit
) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .border(1.5.dp, Color(0xFF8B5CF0), RoundedCornerShape(22.dp))
            .clip(RoundedCornerShape(22.dp))
            .background(Color(0xFF17112F))
    ) {
        Image(
            painter = painterResource(id = R.drawable.back_greeting_card),
            contentDescription = null,
            modifier = Modifier.matchParentSize(),
            contentScale = ContentScale.Crop
        )

        Box(
            modifier = Modifier
                .matchParentSize()
                .background(Color(0xFF0C0827).copy(alpha = 0.45f))
        )

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.fillMaxWidth()
            ) {
                Box(
                    modifier = Modifier
                        .size(64.dp)
                        .border(1.dp, Color(0xFF5B3FB0), RoundedCornerShape(16.dp))
                        .background(Color(0xFF3A2478), RoundedCornerShape(16.dp)),
                    contentAlignment = Alignment.Center
                ) {
                    Image(
                        painter = painterResource(id = R.drawable.ic_goal_book),
                        contentDescription = null,
                        modifier = Modifier.size(30.dp)
                    )
                }

                Spacer(modifier = Modifier.width(14.dp))

                Column(verticalArrangement = Arrangement.spacedBy(8.dp)) {
                    Text(
                        text = goal.title,
                        fontSize = 22.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color.White,
                        maxLines = 2,
                        overflow = TextOverflow.Ellipsis
                    )

                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        modifier = Modifier
                            .border(1.dp, Color(0xFFA8670F), RoundedCornerShape(30.dp))
                            .background(Color(0xFF4A2C0F), RoundedCornerShape(30.dp))
                            .padding(horizontal = 10.dp, vertical = 4.dp)
                    ) {
                        Icon(
                            imageVector = Icons.Outlined.Schedule,
                            contentDescription = null,
                            tint = Color(0xFFF59E0B),
                            modifier = Modifier.size(14.dp)
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = goal.status,
                            fontSize = 12.sp,
                            color = Color(0xFFF5A31A),
                            fontWeight = FontWeight.Medium
                        )
                    }
                }
            }

            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.fillMaxWidth()
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier
                        .background(Color(0xFFB06CF5).copy(alpha = 0.22f), RoundedCornerShape(10.dp))
                        .padding(horizontal = 10.dp, vertical = 5.dp)
                ) {
                    Box(
                        modifier = Modifier
                            .size(8.dp)
                            .background(Color(0xFFB06CF5), CircleShape)
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                    Text(
                        text = goal.categoryName,
                        fontSize = 13.sp,
                        color = Color(0xFFC9A0FA)
                    )
                }

                Spacer(modifier = Modifier.width(12.dp))

                Box(
                    modifier = Modifier
                        .width(1.dp)
                        .height(18.dp)
                        .background(Color(0xFF4A3D85))
                )

                Spacer(modifier = Modifier.width(12.dp))

                Image(
                    painter = painterResource(id = R.drawable.ic_calendar),
                    contentDescription = null,
                    modifier = Modifier.size(16.dp)
                )
                Spacer(modifier = Modifier.width(6.dp))
                Text(
                    text = "Дедлайн: ${goal.deadline}",
                    fontSize = 13.sp,
                    color = Color.White,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis
                )
            }

            Row(
                horizontalArrangement = Arrangement.spacedBy(12.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                OutlinedButton(
                    onClick = onEditClick,
                    modifier = Modifier
                        .weight(1f)
                        .height(44.dp),
                    shape = RoundedCornerShape(12.dp),
                    border = BorderStroke(1.dp, Color(0xFFA87EF2)),
                    colors = ButtonDefaults.outlinedButtonColors(
                        containerColor = Color(0xFF110B26),
                        contentColor = Color.White
                    )
                ) {
                    Image(
                        painter = painterResource(id = R.drawable.ic_edit_pencil),
                        contentDescription = null,
                        modifier = Modifier.size(16.dp)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(text = "Редагувати", fontSize = 15.sp)
                }

                OutlinedButton(
                    onClick = onDeleteClick,
                    modifier = Modifier
                        .weight(1f)
                        .height(44.dp),
                    shape = RoundedCornerShape(12.dp),
                    border = BorderStroke(1.dp, Color(0xFFFF5A73)),
                    colors = ButtonDefaults.outlinedButtonColors(
                        containerColor = Color(0xFF2A0F22),
                        contentColor = Color(0xFFFF5A73)
                    )
                ) {
                    Image(
                        painter = painterResource(id = R.drawable.ic_trash_delete),
                        contentDescription = null,
                        modifier = Modifier.size(17.dp)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(text = "Видалити", fontSize = 15.sp)
                }
            }
        }
    }
}

@Composable
private fun GoalProgressCard(percent: Int) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .border(1.3.dp, Color(0xFF2E2552), RoundedCornerShape(20.dp))
            .background(Color(0xFF17112F), RoundedCornerShape(20.dp))
            .padding(18.dp)
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(14.dp)) {
            Text(
                text = "Прогрес цілі",
                fontSize = 20.sp,
                fontWeight = FontWeight.Bold,
                color = Color.White
            )

            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.fillMaxWidth()
            ) {
                Box(
                    modifier = Modifier.size(96.dp),
                    contentAlignment = Alignment.Center
                ) {
                    Canvas(modifier = Modifier.fillMaxSize()) {
                        val strokeWidth = 14.dp.toPx()
                        drawArc(
                            color = Color(0xFF252044),
                            startAngle = 0f,
                            sweepAngle = 360f,
                            useCenter = false,
                            style = Stroke(width = strokeWidth)
                        )
                        val sweep = (percent.coerceIn(0, 100) / 100f) * 360f
                        if (sweep > 0f) {
                            drawArc(
                                brush = Brush.linearGradient(
                                    colors = listOf(Color(0xFFBB46EB), Color(0xFF6B33E7))
                                ),
                                startAngle = -90f,
                                sweepAngle = sweep,
                                useCenter = false,
                                style = Stroke(width = strokeWidth, cap = StrokeCap.Round)
                            )
                        }
                    }
                    Text(
                        text = "$percent%",
                        fontSize = 20.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color(0xFFF3EFFD)
                    )
                }

                Spacer(modifier = Modifier.width(18.dp))

                Box(
                    modifier = Modifier
                        .width(1.dp)
                        .height(54.dp)
                        .background(Color(0xFF3A2D6A))
                )

                Spacer(modifier = Modifier.width(18.dp))

                Text(
                    text = "Прогрес розраховується на основі виконання пов’язаних завдань",
                    fontSize = 14.sp,
                    lineHeight = 20.sp,
                    color = Color(0xFFCFC8E3),
                    modifier = Modifier.weight(1f)
                )
            }
        }
    }
}

@Composable
private fun RelatedTasksCard(
    tasks: List<GoalTaskItem>,
    onAddTaskClick: () -> Unit,
    onToggleTask: (String) -> Unit,
    onEditTask: (GoalTaskItem) -> Unit,
    onDeleteTask: (GoalTaskItem) -> Unit
) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .border(1.3.dp, Color(0xFF2E2552), RoundedCornerShape(20.dp))
            .background(Color(0xFF17112F), RoundedCornerShape(20.dp))
            .padding(18.dp)
    ) {
        Column(verticalArrangement = Arrangement.spacedBy(12.dp)) {
            Text(
                text = "Пов’язані завдання",
                fontSize = 20.sp,
                fontWeight = FontWeight.Bold,
                color = Color.White
            )

            OutlinedButton(
                onClick = onAddTaskClick,
                modifier = Modifier
                    .fillMaxWidth()
                    .height(44.dp),
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.4.dp, Color(0xFFA87EF2)),
                colors = ButtonDefaults.outlinedButtonColors(
                    containerColor = Color.Transparent,
                    contentColor = Color.White
                )
            ) {
                Icon(
                    imageVector = Icons.Default.Add,
                    contentDescription = null,
                    modifier = Modifier.size(18.dp)
                )
                Spacer(modifier = Modifier.width(8.dp))
                Text(text = "Додати завдання", fontSize = 15.sp)
            }

            tasks.forEach { task ->
                GoalTaskRowItem(
                    task = task,
                    onToggle = { onToggleTask(task.id) },
                    onEdit = { onEditTask(task) },
                    onDelete = { onDeleteTask(task) }
                )
            }
        }
    }
}

@Composable
private fun GoalTaskRowItem(
    task: GoalTaskItem,
    onToggle: () -> Unit,
    onEdit: () -> Unit,
    onDelete: () -> Unit
) {
    var menuExpanded by remember { mutableStateOf(false) }

    Row(
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, Color(0xFF2E2552), RoundedCornerShape(14.dp))
            .background(Color(0xFF1B1436), RoundedCornerShape(14.dp))
            .clickable { onToggle() }
            .padding(horizontal = 14.dp, vertical = 12.dp),
        verticalAlignment = Alignment.CenterVertically
    ) {
        Box(
            modifier = Modifier
                .size(24.dp)
                .clip(RoundedCornerShape(6.dp))
                .background(if (task.isCompleted) Color(0xFFB13CF0) else Color.Transparent)
                .border(
                    width = 1.8.dp,
                    color = if (task.isCompleted) Color(0xFFB13CF0) else Color(0xFF7C6AB8),
                    shape = RoundedCornerShape(6.dp)
                ),
            contentAlignment = Alignment.Center
        ) {
            if (task.isCompleted) {
                Icon(
                    imageVector = Icons.Default.Check,
                    contentDescription = null,
                    tint = Color.White,
                    modifier = Modifier.size(16.dp)
                )
            }
        }

        Spacer(modifier = Modifier.width(12.dp))

        Column(
            modifier = Modifier.weight(1f),
            verticalArrangement = Arrangement.spacedBy(6.dp)
        ) {
            Text(
                text = task.title,
                fontSize = 15.5.sp,
                color = Color.White,
                maxLines = 1,
                overflow = TextOverflow.Ellipsis
            )

            Box(
                modifier = Modifier
                    .background(
                        color = if (task.isCompleted) Color(0xFF173D2B) else Color(0xFF2A2460),
                        shape = RoundedCornerShape(8.dp)
                    )
                    .padding(horizontal = 10.dp, vertical = 3.dp)
            ) {
                Text(
                    text = if (task.isCompleted) "Виконано" else "Не виконано",
                    fontSize = 12.sp,
                    color = if (task.isCompleted) Color(0xFF4ADE80) else Color(0xFFB7AEDB)
                )
            }
        }

        Box {
            IconButton(
                onClick = { menuExpanded = true },
                modifier = Modifier.size(28.dp)
            ) {
                Icon(
                    imageVector = Icons.Default.MoreVert,
                    contentDescription = "Дії",
                    tint = Color.White,
                    modifier = Modifier.size(18.dp)
                )
            }

            DropdownMenu(
                expanded = menuExpanded,
                onDismissRequest = { menuExpanded = false },
                containerColor = Color(0xFF221A44)
            ) {
                DropdownMenuItem(
                    text = { Text("Редагувати", color = Color.White) },
                    onClick = {
                        menuExpanded = false
                        onEdit()
                    }
                )
                DropdownMenuItem(
                    text = { Text("Видалити", color = Color(0xFFFF5A73)) },
                    onClick = {
                        menuExpanded = false
                        onDelete()
                    }
                )
            }
        }
    }
}

@Composable
private fun GoalTaskFormBottomSheet(
    sheetTitle: String,
    goals: List<GoalItem>,
    initialGoalId: String,
    initialTask: GoalTaskItem?,
    onDismiss: () -> Unit,
    onSave: (targetGoalId: String, title: String, desc: String, date: String, time: String, isCompleted: Boolean) -> Unit,
    onDelete: (() -> Unit)? = null
) {
    var selectedGoalId by remember { mutableStateOf(initialGoalId) }
    var goalDropdownExpanded by remember { mutableStateOf(false) }

    var title by remember { mutableStateOf(initialTask?.title ?: "") }
    var titleError by remember { mutableStateOf<String?>(null) }
    var descriptionError by remember { mutableStateOf<String?>(null) }
    var description by remember { mutableStateOf(initialTask?.description ?: "") }
    var isCompleted by remember { mutableStateOf(initialTask?.isCompleted ?: false) }

    val todayStr = remember {
        java.text.SimpleDateFormat("dd.MM.yyyy", java.util.Locale.getDefault())
            .format(java.util.Calendar.getInstance().time)
    }
    val nowTimeStr = remember {
        java.text.SimpleDateFormat("HH:mm", java.util.Locale.getDefault())
            .format(java.util.Calendar.getInstance().time)
    }

    val initialFormattedDate = remember(initialTask) {
        val raw = initialTask?.date?.trim().orEmpty()
        when {
            raw.isBlank() -> todayStr
            raw.contains("T") -> {
                val parts = raw.substringBefore("T").split("-")
                if (parts.size == 3) "${parts[2]}.${parts[1]}.${parts[0]}" else todayStr
            }
            else -> raw
        }
    }

    val initialFormattedTime = remember(initialTask) {
        val rawTime = initialTask?.time?.trim().orEmpty()
        val rawDate = initialTask?.date?.trim().orEmpty()
        when {
            rawTime.isNotBlank() && rawTime.contains(":") -> rawTime.take(5)
            rawDate.contains("T") -> rawDate.substringAfter("T").take(5).ifBlank { nowTimeStr }
            else -> nowTimeStr
        }
    }

    var date by remember { mutableStateOf(initialFormattedDate) }
    var time by remember { mutableStateOf(initialFormattedTime) }
    var showCalendarPicker by remember { mutableStateOf(false) }
    var showTimePicker by remember { mutableStateOf(false) }

    val selectedGoalTitle = goals.find { it.id == selectedGoalId }?.title ?: "Обрати ціль"

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xAB110B22))
            .clickable(onClick = onDismiss),
        contentAlignment = Alignment.BottomCenter
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .imePadding()
                .background(Color(0xFF151031), RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
                .border(1.5.dp, Color(0xFF7045A2), RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
                .padding(horizontal = 20.dp, vertical = 14.dp)
                .clickable(enabled = false) {},
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Box(
                modifier = Modifier
                    .width(40.dp)
                    .height(4.dp)
                    .background(Color(0xFF766A95), RoundedCornerShape(2.dp))
                    .align(Alignment.CenterHorizontally)
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = sheetTitle,
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color.White
                )
                Box(
                    modifier = Modifier
                        .size(36.dp)
                        .background(Color(0xFF211841), RoundedCornerShape(10.dp))
                        .clickable { onDismiss() },
                    contentAlignment = Alignment.Center
                ) {
                    Text(text = "✕", fontSize = 15.sp, color = Color(0xFFBDB0D9))
                }
            }

            Box {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier
                        .background(Color(0xFF6B33E7).copy(alpha = 0.35f), RoundedCornerShape(20.dp))
                        .border(1.dp, Color(0xFFA87EF2), RoundedCornerShape(20.dp))
                        .clip(RoundedCornerShape(20.dp))
                        .clickable { goalDropdownExpanded = true }
                        .padding(horizontal = 12.dp, vertical = 6.dp)
                ) {
                    Text(
                        text = "Ціль: $selectedGoalTitle",
                        fontSize = 12.5.sp,
                        color = Color(0xFFE9D5FF),
                        maxLines = 1,
                        overflow = TextOverflow.Ellipsis
                    )
                    Spacer(modifier = Modifier.width(6.dp))
                    Icon(
                        imageVector = Icons.Outlined.ExpandMore,
                        contentDescription = "Обрати ціль",
                        tint = Color(0xFFE9D5FF),
                        modifier = Modifier.size(16.dp)
                    )
                }

                DropdownMenu(
                    expanded = goalDropdownExpanded,
                    onDismissRequest = { goalDropdownExpanded = false },
                    containerColor = Color(0xFF211841)
                ) {
                    goals.forEach { g ->
                        DropdownMenuItem(
                            text = {
                                Text(
                                    text = g.title,
                                    color = if (g.id == selectedGoalId) Color(0xFFD8B4FE) else Color.White,
                                    fontWeight = if (g.id == selectedGoalId) FontWeight.Bold else FontWeight.Normal
                                )
                            },
                            onClick = {
                                selectedGoalId = g.id
                                goalDropdownExpanded = false
                            }
                        )
                    }
                }
            }

            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text("Назва завдання", fontSize = 13.sp, color = Color(0xFFBDB0D9))
                OutlinedTextField(
                    value = title,
                    onValueChange = {
                        title = it
                        if (it.isNotBlank()) titleError = null
                    },
                    isError = titleError != null,
                    placeholder = { Text("Введіть назву...", color = Color(0xFF766A95)) },
                    modifier = Modifier.fillMaxWidth(),
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = Color(0xFFA87EF2),
                        unfocusedBorderColor = Color(0xFF453477),
                        errorBorderColor = Color(0xFFFF5A73),
                        focusedTextColor = Color.White,
                        unfocusedTextColor = Color.White,
                        errorTextColor = Color.White,
                        focusedContainerColor = Color(0xFF211841),
                        unfocusedContainerColor = Color(0xFF211841),
                        errorContainerColor = Color(0xFF211841)
                    )
                )
                if (titleError != null) {
                    Text(
                        text = titleError!!,
                        fontSize = 12.sp,
                        color = Color(0xFFFF5A73)
                    )
                }
            }

            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text("Опис", fontSize = 13.sp, color = Color(0xFFBDB0D9))
                OutlinedTextField(
                    value = description,
                    onValueChange = {
                        description = it
                        if (it.isNotBlank()) descriptionError = null
                    },
                    isError = descriptionError != null,
                    placeholder = { Text("Додайте опис...", color = Color(0xFF766A95)) },
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(74.dp),
                    shape = RoundedCornerShape(12.dp),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = Color(0xFFA87EF2),
                        unfocusedBorderColor = Color(0xFF453477),
                        errorBorderColor = Color(0xFFFF5A73),
                        focusedTextColor = Color.White,
                        unfocusedTextColor = Color.White,
                        errorTextColor = Color.White,
                        focusedContainerColor = Color(0xFF211841),
                        unfocusedContainerColor = Color(0xFF211841),
                        errorContainerColor = Color(0xFF211841)
                    )
                )
                if (descriptionError != null) {
                    Text(
                        text = descriptionError!!,
                        fontSize = 12.sp,
                        color = Color(0xFFFF5A73)
                    )
                }
            }

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Column(
                    modifier = Modifier
                        .weight(1f)
                        .clickable { showCalendarPicker = true },
                    verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Text("Дата", fontSize = 13.sp, color = Color(0xFFBDB0D9))
                    OutlinedTextField(
                        value = date,
                        onValueChange = {},
                        readOnly = true,
                        enabled = false,
                        singleLine = true,
                        trailingIcon = {
                            Icon(Icons.Outlined.CalendarToday, null, tint = Color(0xFFCFC8E3), modifier = Modifier.size(16.dp))
                        },
                        shape = RoundedCornerShape(12.dp),
                        colors = OutlinedTextFieldDefaults.colors(
                            disabledTextColor = Color(0xFFF7F3FF),
                            disabledBorderColor = Color(0xFF453477),
                            disabledContainerColor = Color(0xFF211841)
                        ),
                        modifier = Modifier.fillMaxWidth()
                    )
                }

                Column(
                    modifier = Modifier
                        .weight(1f)
                        .clickable { showTimePicker = true },
                    verticalArrangement = Arrangement.spacedBy(4.dp)
                ) {
                    Text("Час", fontSize = 13.sp, color = Color(0xFFBDB0D9))
                    OutlinedTextField(
                        value = time,
                        onValueChange = {},
                        readOnly = true,
                        enabled = false,
                        singleLine = true,
                        trailingIcon = {
                            Icon(Icons.Outlined.Schedule, null, tint = Color(0xFFCFC8E3), modifier = Modifier.size(16.dp))
                        },
                        shape = RoundedCornerShape(12.dp),
                        colors = OutlinedTextFieldDefaults.colors(
                            disabledTextColor = Color(0xFFF7F3FF),
                            disabledBorderColor = Color(0xFF453477),
                            disabledContainerColor = Color(0xFF211841)
                        ),
                        modifier = Modifier.fillMaxWidth()
                    )
                }
            }

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .clip(RoundedCornerShape(12.dp))
                    .background(Color(0xFF1B1436))
                    .border(1.dp, Color(0xFF3A2D6A), RoundedCornerShape(12.dp))
                    .clickable { isCompleted = !isCompleted }
                    .padding(horizontal = 12.dp, vertical = 10.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Box(
                        modifier = Modifier
                            .size(22.dp)
                            .clip(RoundedCornerShape(6.dp))
                            .background(if (isCompleted) Color(0xFFB13CF0) else Color.Transparent)
                            .border(
                                width = 1.8.dp,
                                color = if (isCompleted) Color(0xFFB13CF0) else Color(0xFF7C6AB8),
                                shape = RoundedCornerShape(6.dp)
                            ),
                        contentAlignment = Alignment.Center
                    ) {
                        if (isCompleted) {
                            Icon(
                                imageVector = Icons.Default.Check,
                                contentDescription = null,
                                tint = Color.White,
                                modifier = Modifier.size(15.dp)
                            )
                        }
                    }
                    Spacer(modifier = Modifier.width(10.dp))
                    Text("Статус виконання", fontSize = 14.sp, color = Color.White)
                }

                Box(
                    modifier = Modifier
                        .background(
                            color = if (isCompleted) Color(0xFF173D2B) else Color(0xFF2A2460),
                            shape = RoundedCornerShape(8.dp)
                        )
                        .padding(horizontal = 10.dp, vertical = 4.dp)
                ) {
                    Text(
                        text = if (isCompleted) "Виконано" else "Не виконано",
                        fontSize = 12.sp,
                        color = if (isCompleted) Color(0xFF4ADE80) else Color(0xFFB7AEDB)
                    )
                }
            }

            Spacer(modifier = Modifier.height(4.dp))

            Row(
                horizontalArrangement = Arrangement.spacedBy(8.dp),
                modifier = Modifier.fillMaxWidth()
            ) {
                if (onDelete != null) {
                    Box(
                        modifier = Modifier
                            .height(46.dp)
                            .background(Color(0xFF2A0F22), RoundedCornerShape(12.dp))
                            .border(1.dp, Color(0xFFFF5A73), RoundedCornerShape(12.dp))
                            .clip(RoundedCornerShape(12.dp))
                            .clickable { onDelete() }
                            .padding(horizontal = 14.dp),
                        contentAlignment = Alignment.Center
                    ) {
                        Text("Видалити", fontSize = 14.sp, color = Color(0xFFFF5A73), fontWeight = FontWeight.SemiBold)
                    }
                }

                Box(
                    modifier = Modifier
                        .weight(1f)
                        .height(46.dp)
                        .background(Color(0xFF211841), RoundedCornerShape(12.dp))
                        .border(1.dp, Color(0xFF7045A2), RoundedCornerShape(12.dp))
                        .clip(RoundedCornerShape(12.dp))
                        .clickable { onDismiss() },
                    contentAlignment = Alignment.Center
                ) {
                    Text("Скасувати", fontSize = 14.sp, color = Color.White)
                }

                Box(
                    modifier = Modifier
                        .weight(1f)
                        .height(46.dp)
                        .background(
                            Brush.horizontalGradient(listOf(Color(0xFF8538F5), Color(0xFFC432D5))),
                            RoundedCornerShape(12.dp)
                        )
                        .clip(RoundedCornerShape(12.dp))
                        .clickable {
                            var hasError = false
                            if (title.isBlank()) {
                                titleError = "Введіть назву завдання — поле не може бути порожнім"
                                hasError = true
                            }
                            if (description.isBlank()) {
                                descriptionError = "Введіть опис завдання — поле не може бути порожнім"
                                hasError = true
                            }
                            if (!hasError) {
                                onSave(selectedGoalId, title.trim(), description.trim(), date, time, isCompleted)
                            }
                        },
                    contentAlignment = Alignment.Center
                ) {
                    Text("Зберегти", fontSize = 14.sp, color = Color.White, fontWeight = FontWeight.Bold)
                }
            }

            Spacer(modifier = Modifier.height(6.dp))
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
private fun EditGoalBottomSheet(
    goal: GoalItem,
    onDismiss: () -> Unit,
    onSave: (String, String, String) -> Unit
) {
    var title by remember { mutableStateOf(goal.title) }
    var titleError by remember { mutableStateOf<String?>(null) }
    var descriptionError by remember { mutableStateOf<String?>(null) }
    var description by remember { mutableStateOf(goal.description) }
    val fallbackDateStr = remember {
        java.text.SimpleDateFormat("dd.MM.yyyy", java.util.Locale.getDefault())
            .format(java.util.Calendar.getInstance().time)
    }
    var deadline by remember {
        mutableStateOf(
            if (goal.deadline.isBlank() || goal.deadline == "Без дедлайну") fallbackDateStr else goal.deadline
        )
    }
    var showCalendarPicker by remember { mutableStateOf(false) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(Color(0xAB110B22))
            .clickable(onClick = onDismiss),
        contentAlignment = Alignment.BottomCenter
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding()
                .imePadding()
                .background(Color(0xFF151031), RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
                .border(1.5.dp, Color(0xFF7045A2), RoundedCornerShape(topStart = 28.dp, topEnd = 28.dp))
                .padding(horizontal = 20.dp, vertical = 14.dp)
                .clickable(enabled = false) {},
            verticalArrangement = Arrangement.spacedBy(10.dp)
        ) {
            Box(
                modifier = Modifier
                    .width(40.dp)
                    .height(4.dp)
                    .background(Color(0xFF766A95), RoundedCornerShape(2.dp))
                    .align(Alignment.CenterHorizontally)
            )

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text("Редагувати ціль", fontSize = 20.sp, fontWeight = FontWeight.Bold, color = Color.White)
                Box(
                    modifier = Modifier
                        .size(36.dp)
                        .background(Color(0xFF211841), RoundedCornerShape(10.dp))
                        .clickable { onDismiss() },
                    contentAlignment = Alignment.Center
                ) {
                    Text(text = "✕", fontSize = 15.sp, color = Color(0xFFBDB0D9))
                }
            }

            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text("Назва цілі", fontSize = 13.sp, color = Color(0xFFBDB0D9))
                OutlinedTextField(
                    value = title,
                    onValueChange = {
                        title = it
                        if (it.isNotBlank()) titleError = null
                    },
                    isError = titleError != null,
                    modifier = Modifier.fillMaxWidth(),
                    singleLine = true,
                    shape = RoundedCornerShape(12.dp),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = Color(0xFFA87EF2),
                        unfocusedBorderColor = Color(0xFF453477),
                        errorBorderColor = Color(0xFFFF5A73),
                        focusedTextColor = Color.White,
                        unfocusedTextColor = Color.White,
                        errorTextColor = Color.White,
                        focusedContainerColor = Color(0xFF211841),
                        unfocusedContainerColor = Color(0xFF211841),
                        errorContainerColor = Color(0xFF211841)
                    )
                )
                if (titleError != null) {
                    Text(
                        text = titleError!!,
                        fontSize = 12.sp,
                        color = Color(0xFFFF5A73)
                    )
                }
            }

            Column(verticalArrangement = Arrangement.spacedBy(4.dp)) {
                Text("Опис цілі", fontSize = 13.sp, color = Color(0xFFBDB0D9))
                OutlinedTextField(
                    value = description,
                    onValueChange = {
                        description = it
                        if (it.isNotBlank()) descriptionError = null
                    },
                    isError = descriptionError != null,
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(74.dp),
                    shape = RoundedCornerShape(12.dp),
                    colors = OutlinedTextFieldDefaults.colors(
                        focusedBorderColor = Color(0xFFA87EF2),
                        unfocusedBorderColor = Color(0xFF453477),
                        errorBorderColor = Color(0xFFFF5A73),
                        focusedTextColor = Color.White,
                        unfocusedTextColor = Color.White,
                        errorTextColor = Color.White,
                        focusedContainerColor = Color(0xFF211841),
                        unfocusedContainerColor = Color(0xFF211841),
                        errorContainerColor = Color(0xFF211841)
                    )
                )
                if (descriptionError != null) {
                    Text(
                        text = descriptionError!!,
                        fontSize = 12.sp,
                        color = Color(0xFFFF5A73)
                    )
                }
            }

            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .clickable { showCalendarPicker = true },
                verticalArrangement = Arrangement.spacedBy(4.dp)
            ) {
                Text("Дедлайн", fontSize = 13.sp, color = Color(0xFFBDB0D9))
                OutlinedTextField(
                    value = deadline,
                    onValueChange = {},
                    readOnly = true,
                    enabled = false,
                    singleLine = true,
                    trailingIcon = {
                        Icon(
                            imageVector = Icons.Outlined.CalendarToday,
                            contentDescription = "Обрати дату дедлайну",
                            tint = Color(0xFFCFC8E3),
                            modifier = Modifier.size(16.dp)
                        )
                    },
                    shape = RoundedCornerShape(12.dp),
                    colors = OutlinedTextFieldDefaults.colors(
                        disabledTextColor = Color(0xFFF7F3FF),
                        disabledBorderColor = Color(0xFF453477),
                        disabledContainerColor = Color(0xFF211841)
                    ),
                    modifier = Modifier.fillMaxWidth()
                )
            }



            Spacer(modifier = Modifier.height(4.dp))

            Row(horizontalArrangement = Arrangement.spacedBy(10.dp), modifier = Modifier.fillMaxWidth()) {
                Box(
                    modifier = Modifier
                        .weight(1f)
                        .height(46.dp)
                        .background(Color(0xFF211841), RoundedCornerShape(12.dp))
                        .border(1.dp, Color(0xFF7045A2), RoundedCornerShape(12.dp))
                        .clip(RoundedCornerShape(12.dp))
                        .clickable { onDismiss() },
                    contentAlignment = Alignment.Center
                ) {
                    Text("Скасувати", fontSize = 14.sp, color = Color.White)
                }

                Box(
                    modifier = Modifier
                        .weight(1f)
                        .height(46.dp)
                        .background(
                            Brush.horizontalGradient(listOf(Color(0xFF8538F5), Color(0xFFC432D5))),
                            RoundedCornerShape(12.dp)
                        )
                        .clip(RoundedCornerShape(12.dp))
                        .clickable {
                            var hasError = false
                            if (title.isBlank()) {
                                titleError = "Введіть назву цілі — поле не може бути порожнім"
                                hasError = true
                            }
                            if (description.isBlank()) {
                                descriptionError = "Введіть опис цілі — поле не може бути порожнім"
                                hasError = true
                            }
                            if (!hasError) {
                                onSave(title.trim(), description.trim(), deadline)
                            }
                        },
                    contentAlignment = Alignment.Center
                ) {
                    Text("Зберегти", fontSize = 14.sp, color = Color.White, fontWeight = FontWeight.Bold)
                }
            }

            Spacer(modifier = Modifier.height(6.dp))
        }
        if (showCalendarPicker) {
            StelloraCalendarPickerDialog(
                initialDateStr = deadline,
                onDismiss = { showCalendarPicker = false },
                onDateSelected = { deadline = it }
            )
        }
    }
}

@Composable
private fun DeleteConfirmDialog(
    title: String,
    description: String,
    onDismiss: () -> Unit,
    onConfirm: () -> Unit
) {
    Dialog(onDismissRequest = onDismiss) {
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .border(1.5.dp, Color(0xFF6B33E7), RoundedCornerShape(22.dp))
                .background(Color(0xFF17112F), RoundedCornerShape(22.dp))
                .padding(22.dp)
        ) {
            Column(
                horizontalAlignment = Alignment.CenterHorizontally,
                verticalArrangement = Arrangement.spacedBy(12.dp)
            ) {
                Box(
                    modifier = Modifier
                        .size(48.dp)
                        .background(Color(0xFF3D172B), RoundedCornerShape(14.dp)),
                    contentAlignment = Alignment.Center
                ) {
                    Image(
                        painter = painterResource(id = R.drawable.ic_trash_delete),
                        contentDescription = null,
                        modifier = Modifier.size(26.dp)
                    )
                }

                Text(
                    text = title,
                    fontSize = 20.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color.White,
                    textAlign = TextAlign.Center
                )

                Text(
                    text = description,
                    fontSize = 14.sp,
                    color = Color(0xFFCFC8E3),
                    textAlign = TextAlign.Center
                )

                Text(
                    text = "Цю дію буде неможливо скасувати",
                    fontSize = 12.sp,
                    color = Color(0xFF9E95BA),
                    textAlign = TextAlign.Center
                )

                Spacer(modifier = Modifier.height(4.dp))

                Row(
                    horizontalArrangement = Arrangement.spacedBy(12.dp),
                    modifier = Modifier.fillMaxWidth()
                ) {
                    OutlinedButton(
                        onClick = onDismiss,
                        modifier = Modifier.weight(1f).height(44.dp),
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, Color(0xFF4A3D85)),
                        colors = ButtonDefaults.outlinedButtonColors(
                            containerColor = Color(0xFF110B26),
                            contentColor = Color.White
                        )
                    ) {
                        Text("Скасувати")
                    }

                    Button(
                        onClick = onConfirm,
                        modifier = Modifier.weight(1f).height(44.dp),
                        shape = RoundedCornerShape(12.dp),
                        colors = ButtonDefaults.buttonColors(containerColor = Color(0xFFFF4D6D))
                    ) {
                        Text("Видалити", color = Color.White, fontWeight = FontWeight.SemiBold)
                    }
                }
            }
        }
    }
}


@Composable
private fun EmptyGoalsStateCard(
    onAddGoalClick: () -> Unit
) {
    Box(
        modifier = Modifier
            .fillMaxWidth()
            .border(1.4.dp, Color(0xFF453477), RoundedCornerShape(24.dp))
            .clip(RoundedCornerShape(24.dp))
            .background(Color(0xFF17112F))
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(18.dp),
            horizontalAlignment = Alignment.CenterHorizontally,
            verticalArrangement = Arrangement.spacedBy(14.dp)
        ) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(210.dp)
                    .clip(RoundedCornerShape(18.dp))
                    .border(1.dp, Color(0xFF5B3FB0).copy(alpha = 0.6f), RoundedCornerShape(18.dp))
            ) {
                Image(
                    painter = painterResource(id = R.drawable.mood_empty_history),
                    contentDescription = "Цілей поки немає",
                    modifier = Modifier.fillMaxSize(),
                    contentScale = ContentScale.Crop
                )
                Box(
                    modifier = Modifier
                        .fillMaxSize()
                        .background(
                            Brush.verticalGradient(
                                colors = listOf(
                                    Color.Transparent,
                                    Color(0xFF17112F).copy(alpha = 0.55f)
                                )
                            )
                        )
                )
            }

            Text(
                text = "Цілей поки немає",
                fontSize = 21.sp,
                fontWeight = FontWeight.Bold,
                color = Color.White,
                textAlign = TextAlign.Center
            )

            Text(
                text = "Додай свою першу ціль, розбий її на кроки та запалюй нові зірки у своєму космосі",
                fontSize = 14.sp,
                lineHeight = 20.sp,
                color = Color(0xFFCFC8E3),
                textAlign = TextAlign.Center,
                modifier = Modifier.padding(horizontal = 8.dp)
            )

            Spacer(modifier = Modifier.height(2.dp))

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(48.dp)
                    .background(
                        Brush.horizontalGradient(listOf(Color(0xFF8538F5), Color(0xFFC432D5))),
                        RoundedCornerShape(14.dp)
                    )
                    .clip(RoundedCornerShape(14.dp))
                    .clickable { onAddGoalClick() },
                contentAlignment = Alignment.Center
            ) {
                Row(verticalAlignment = Alignment.CenterVertically) {
                    Icon(
                        imageVector = Icons.Default.Add,
                        contentDescription = null,
                        tint = Color.White,
                        modifier = Modifier.size(20.dp)
                    )
                    Spacer(modifier = Modifier.width(8.dp))
                    Text(
                        text = "Додати ціль",
                        fontSize = 15.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color.White
                    )
                }
            }
        }
    }
}
