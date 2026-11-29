package com.stellora.mobile.ui.screens

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Image
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.*
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.*
import androidx.compose.runtime.*
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.layout.ContentScale
import androidx.compose.ui.res.painterResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.stellora.mobile.R
import com.stellora.mobile.data.model.NoteResponse
import com.stellora.mobile.ui.theme.*
import com.stellora.mobile.viewmodel.NoteViewModel
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.verticalScroll
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.unit.Dp
import com.stellora.mobile.data.model.MoodResponse
import com.stellora.mobile.viewmodel.MoodBannerState
import java.text.SimpleDateFormat
import java.util.*

data class MoodOption(
    val score: Int,
    val label: String,
    val shortAxisLabel: String,
    val color: Color,
    val iconRes: Int
)

val moodOptions = listOf(
    MoodOption(5, "Чудово", "Чуд", Color(0xFFF5CE4E), R.drawable.mood_happy),
    MoodOption(4, "Добре", "Доб", Color(0xFF39D6AD), R.drawable.mood_smile),
    MoodOption(3, "Нейтрально", "Ней", Color(0xFFFFAB56), R.drawable.mood_neutral),
    MoodOption(2, "Втомлено", "Вто", Color(0xFFF45E97), R.drawable.mood_tired),
    MoodOption(1, "Сумно", "Сум", Color(0xFF7775D5), R.drawable.mood_sad)
)

sealed interface NotesScreenMode {
    object List : NotesScreenMode
    data class Editor(val noteToEdit: NoteResponse?) : NotesScreenMode
}

@Composable
fun NotesScreen(
    viewModel: NoteViewModel,
    onHomeClick: () -> Unit = {},
    onPlannerClick: () -> Unit = {},
    onCheckClick: () -> Unit = {},
    onStatsClick: () -> Unit = {},
    onProfileClick: () -> Unit = {},
    onNewGoalClick: () -> Unit = {},
    onSpaceBannerClick: () -> Unit = {}
) {
    val context = androidx.compose.ui.platform.LocalContext.current

    LaunchedEffect(Unit) {
        viewModel.loadNotes(context)
        viewModel.loadMoods(context)
    }

    var screenMode by remember { mutableStateOf<NotesScreenMode>(NotesScreenMode.List) }
    var selectedTab by remember { mutableStateOf("Нотатки") }
    var isPopupMenuVisible by remember { mutableStateOf(false) }

    var noteToDelete by remember { mutableStateOf<NoteResponse?>(null) }

    Box(
        modifier = Modifier
            .fillMaxSize()
            .background(StelloraBackground)
    ) {
        when (screenMode) {
            is NotesScreenMode.List -> {
                Column(
                    modifier = Modifier
                        .fillMaxSize()
                        .padding(horizontal = 16.dp, vertical = 12.dp)
                        .padding(bottom = 90.dp)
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
                            contentDescription = "Банер Щоденник",
                            contentScale = ContentScale.Crop,
                            modifier = Modifier.fillMaxSize()
                        )
                        Box(
                            modifier = Modifier
                                .fillMaxSize()
                                .background(StelloraBackground.copy(alpha = 0.3f))
                        )
                        Row(
                            modifier = Modifier
                                .fillMaxSize()
                                .padding(horizontal = 20.dp),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Row(verticalAlignment = Alignment.CenterVertically) {
                                Image(
                                    painter = painterResource(id = R.drawable.ic_calendar_check),
                                    contentDescription = null,
                                    modifier = Modifier.size(28.dp)
                                )
                                Spacer(modifier = Modifier.width(12.dp))
                                Text(
                                    text = "Щоденник",
                                    color = StelloraLightText,
                                    fontSize = 24.sp,
                                    fontWeight = FontWeight.Bold
                                )
                            }

                            if (selectedTab == "Нотатки") {
                                Button(
                                    onClick = { screenMode = NotesScreenMode.Editor(null) },
                                    colors = ButtonDefaults.buttonColors(containerColor = StelloraPrimaryPurple),
                                    shape = RoundedCornerShape(10.dp),
                                    contentPadding = PaddingValues(horizontal = 12.dp, vertical = 8.dp),
                                    modifier = Modifier.offset(y = 12.dp)
                                ) {
                                    Text(
                                        text = "+ Нова нотатка",
                                        color = StelloraLightText,
                                        fontSize = 13.sp,
                                        fontWeight = FontWeight.Bold
                                    )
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
                        TabButton(text = "Нотатки", isSelected = selectedTab == "Нотатки", modifier = Modifier.weight(1f)) {
                            selectedTab = "Нотатки"
                        }
                        TabButton(text = "Настрій", isSelected = selectedTab == "Настрій", modifier = Modifier.weight(1f)) {
                            selectedTab = "Настрій"
                            viewModel.loadMoods(context)
                        }
                    }

                    Spacer(modifier = Modifier.height(16.dp))

                    if (selectedTab == "Нотатки") {
                        OutlinedTextField(
                            value = viewModel.searchQuery,
                            onValueChange = { viewModel.searchQuery = it },
                            placeholder = { Text("Пошук нотаток...", color = StelloraSubtextEmail) },
                            singleLine = true,
                            colors = OutlinedTextFieldDefaults.colors(
                                focusedTextColor = StelloraLightText,
                                unfocusedTextColor = StelloraLightText,
                                focusedBorderColor = StelloraBorderPurple,
                                unfocusedBorderColor = StelloraBorderPurple,
                                focusedContainerColor = StelloraCardDark,
                                unfocusedContainerColor = StelloraCardDark
                            ),
                            shape = RoundedCornerShape(12.dp),
                            modifier = Modifier.fillMaxWidth()
                        )

                        Spacer(modifier = Modifier.height(14.dp))

                        val filteredNotes = viewModel.notes.filter {
                            it.title.contains(viewModel.searchQuery, ignoreCase = true) ||
                                    it.content.contains(viewModel.searchQuery, ignoreCase = true)
                        }

                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            horizontalArrangement = Arrangement.SpaceBetween,
                            verticalAlignment = Alignment.CenterVertically
                        ) {
                            Text(
                                text = "${filteredNotes.size} нотаток",
                                color = StelloraLightText,
                                fontSize = 13.sp,
                                fontWeight = FontWeight.Bold
                            )
                            Text(text = "☷ Новіші зверху", color = StelloraActivitySub, fontSize = 12.sp)
                        }

                        Spacer(modifier = Modifier.height(10.dp))

                        if (filteredNotes.isEmpty()) {
                            Box(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .weight(1f),
                                contentAlignment = Alignment.Center
                            ) {
                                Column(
                                    horizontalAlignment = Alignment.CenterHorizontally,
                                    verticalArrangement = Arrangement.Center
                                ) {
                                    Image(
                                        painter = painterResource(id = R.drawable.empty_notes_art),
                                        contentDescription = "Немає нотаток",
                                        modifier = Modifier
                                            .fillMaxWidth(0.9f)
                                            .height(200.dp),
                                        contentScale = ContentScale.Fit
                                    )
                                    Spacer(modifier = Modifier.height(16.dp))
                                    Text(
                                        text = "Тут поки немає нотаток ✨",
                                        color = StelloraLightText,
                                        fontSize = 20.sp,
                                        fontWeight = FontWeight.Bold,
                                        textAlign = TextAlign.Center
                                    )
                                    Spacer(modifier = Modifier.height(8.dp))
                                    Text(
                                        text = "Збережи свої думки, плани або ідеї",
                                        color = StelloraMoodText,
                                        fontSize = 15.sp,
                                        textAlign = TextAlign.Center
                                    )
                                }
                            }
                        } else {
                            LazyColumn(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .weight(1f),
                                verticalArrangement = Arrangement.spacedBy(10.dp)
                            ) {
                                items(filteredNotes) { note ->
                                    NoteCard(note = note, onClick = {
                                        screenMode = NotesScreenMode.Editor(note)
                                    })
                                }
                            }
                        }
                    } else {
                        MoodSectionContent(
                            viewModel = viewModel,
                            onSaveMood = { viewModel.saveMoodToday(context) }
                        )
                    }
                }
            }

            is NotesScreenMode.Editor -> {
                NoteEditorContent(
                    viewModel = viewModel,
                    noteToEdit = (screenMode as NotesScreenMode.Editor).noteToEdit,
                    onBackClick = { screenMode = NotesScreenMode.List },
                    onProfileClick = onProfileClick,
                    onRequestDelete = { note -> noteToDelete = note }
                )
            }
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
                        Box(
                            modifier = Modifier.size(40.dp).clip(CircleShape).clickable { isPopupMenuVisible = false; onPlannerClick() },
                            contentAlignment = Alignment.Center
                        ) {
                            Image(painter = painterResource(id = R.drawable.ic_popup_planner), contentDescription = "Планувальник", modifier = Modifier.size(24.dp))
                        }

                        Box(
                            modifier = Modifier.size(40.dp).clip(CircleShape).clickable { isPopupMenuVisible = false; onNewGoalClick() },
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

        if (noteToDelete == null) {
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
                    NavItem(
                        iconRes = R.drawable.ic_nav_home,
                        isSelected = false,
                        onClick = {
                            isPopupMenuVisible = false
                            onHomeClick()
                        }
                    )

                    NavItem(
                        iconRes = R.drawable.ic_nav_journal,
                        isSelected = true,
                        onClick = {
                            isPopupMenuVisible = false
                        }
                    )

                    NavItem(
                        iconRes = R.drawable.ic_nav_check,
                        isSelected = false,
                        onClick = {
                            isPopupMenuVisible = false
                            onCheckClick()
                        }
                    )

                    NavItem(
                        iconRes = R.drawable.ic_nav_star,
                        isSelected = false,
                        onClick = {
                            isPopupMenuVisible = false
                            onSpaceBannerClick()
                        }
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
                                } else {
                                    Modifier
                                }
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
        }

        noteToDelete?.let { note ->
            DeleteNoteConfirmDialog(
                noteTitle = note.title ?: "Без назви",
                onDismiss = { noteToDelete = null },
                onConfirmDelete = {
                    viewModel.deleteNote(context, note.id, onSuccess = {
                        noteToDelete = null
                        screenMode = NotesScreenMode.List
                    })
                }
            )
        }
    }
}

@Composable
fun DeleteNoteConfirmDialog(
    noteTitle: String,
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
                    contentDescription = "Видалити нотатку",
                    modifier = Modifier.size(width = 24.dp, height = 32.dp)
                )

                Text(
                    text = "Видалити нотатку?",
                    fontSize = 25.sp,
                    fontWeight = FontWeight.Bold,
                    color = Color(0xFFF6F2FF),
                    lineHeight = 30.sp,
                    textAlign = TextAlign.Center
                )

                Text(
                    text = "Ви впевнені, що хочеш видалити нотатку «$noteTitle»?",
                    fontSize = 15.5.sp,
                    fontWeight = FontWeight.Normal,
                    color = Color(0xFFD6CBED),
                    lineHeight = 19.sp,
                    textAlign = TextAlign.Center
                )

                Text(
                    text = "Цю дію буде неможливо скасувати.",
                    fontSize = 16.sp,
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
fun TabButton(text: String, isSelected: Boolean, modifier: Modifier = Modifier, onClick: () -> Unit) {
    Box(
        modifier = modifier
            .clip(RoundedCornerShape(10.dp))
            .background(
                if (isSelected) {
                    Brush.horizontalGradient(listOf(Color(0xFF8538F5), Color(0xFFC432D5)))
                } else {
                    SolidColor(Color.Transparent)
                }
            )
            .clickable(onClick = onClick)
            .padding(vertical = 10.dp),
        contentAlignment = Alignment.Center
    ) {
        Text(
            text = text,
            color = if (isSelected) Color.White else StelloraMoodText,
            fontSize = 14.sp,
            fontWeight = if (isSelected) FontWeight.Bold else FontWeight.Normal
        )
    }
}

@Composable
fun NoteCard(note: NoteResponse, onClick: () -> Unit) {
    Card(
        onClick = onClick,
        colors = CardDefaults.cardColors(containerColor = StelloraCardDark),
        shape = RoundedCornerShape(14.dp),
        modifier = Modifier
            .fillMaxWidth()
            .border(1.dp, StelloraBorderPurple, RoundedCornerShape(14.dp))
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(16.dp),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            Column(modifier = Modifier.weight(1f)) {
                Text(
                    text = note.title ?: "Без назви",
                    color = StelloraLightText,
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold,
                    maxLines = 1
                )
                Spacer(modifier = Modifier.height(4.dp))
                Text(
                    text = note.content ?: "",
                    color = StelloraQuickActionText,
                    fontSize = 13.sp,
                    maxLines = 2
                )
                Spacer(modifier = Modifier.height(8.dp))

                val dateText = note.updatedAtUtc?.takeIf { it.length >= 10 }?.take(10) ?: "Щойно"
                Text(
                    text = "◷ $dateText",
                    color = StelloraActivitySub,
                    fontSize = 12.sp
                )
            }
            Spacer(modifier = Modifier.width(8.dp))
            Text(text = "›", color = StelloraActivitySub, fontSize = 20.sp, fontWeight = FontWeight.Bold)
        }
    }
}

@Composable
fun NoteEditorContent(
    viewModel: NoteViewModel,
    noteToEdit: NoteResponse?,
    onBackClick: () -> Unit,
    onProfileClick: () -> Unit,
    onRequestDelete: (NoteResponse) -> Unit
) {
    val context = androidx.compose.ui.platform.LocalContext.current
    var title by remember { mutableStateOf(noteToEdit?.title ?: "") }
    var content by remember { mutableStateOf(noteToEdit?.content ?: "") }
    var errorMessage by remember { mutableStateOf<String?>(null) }

    val hasChanges = noteToEdit == null && (title.isNotBlank() || content.isNotBlank()) ||
            noteToEdit != null && (title != noteToEdit.title || content != noteToEdit.content)

    Column(
        modifier = Modifier
            .fillMaxSize()
            .padding(horizontal = 16.dp, vertical = 12.dp)
            .padding(bottom = 80.dp)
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
                contentScale = ContentScale.Crop,
                modifier = Modifier.fillMaxSize()
            )
            Box(
                modifier = Modifier
                    .fillMaxSize()
                    .background(StelloraBackground.copy(alpha = 0.3f))
            )
            Row(
                modifier = Modifier
                    .fillMaxSize()
                    .padding(horizontal = 20.dp),
                verticalAlignment = Alignment.CenterVertically
            ) {
                Image(
                    painter = painterResource(id = R.drawable.ic_calendar_check),
                    contentDescription = null,
                    modifier = Modifier.size(28.dp)
                )
                Spacer(modifier = Modifier.width(12.dp))
                Text(
                    text = "Щоденник",
                    color = StelloraLightText,
                    fontSize = 24.sp,
                    fontWeight = FontWeight.Bold
                )
            }
        }

        Spacer(modifier = Modifier.height(16.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween,
            verticalAlignment = Alignment.CenterVertically
        ) {
            TextButton(onClick = onBackClick) {
                Text(text = "← Усі нотатки", color = StelloraMoodText, fontSize = 14.sp)
            }
        }

        Spacer(modifier = Modifier.height(8.dp))

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .weight(1f)
                .background(StelloraCardDark, RoundedCornerShape(16.dp))
                .border(1.dp, StelloraBorderPurple, RoundedCornerShape(16.dp))
                .padding(16.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                Text(
                    text = if (noteToEdit == null) "НОВА НОТАТКА" else "РЕДАКТОР НОТАТКИ",
                    color = StelloraActivitySub,
                    fontSize = 11.sp,
                    fontWeight = FontWeight.Bold
                )

                Row(verticalAlignment = Alignment.CenterVertically) {
                    if (hasChanges) {
                        Text(
                            text = "• Є незбережені зміни",
                            color = Color(0xFFFFB74D),
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Medium
                        )
                        Spacer(modifier = Modifier.width(12.dp))
                    }

                    if (noteToEdit != null) {
                        Text(
                            text = "Видалити",
                            color = Color(0xFFE94560),
                            fontSize = 13.sp,
                            fontWeight = FontWeight.Bold,
                            modifier = Modifier.clickable { onRequestDelete(noteToEdit) }
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(8.dp))

            OutlinedTextField(
                value = title,
                onValueChange = {
                    title = it
                    errorMessage = null
                },
                placeholder = { Text("Введіть назву нотатки...", color = StelloraSubtextEmail) },
                singleLine = true,
                colors = OutlinedTextFieldDefaults.colors(
                    focusedTextColor = StelloraLightText,
                    unfocusedTextColor = StelloraLightText,
                    focusedBorderColor = StelloraBorderPurple,
                    unfocusedBorderColor = StelloraBorderPurple,
                    focusedContainerColor = StelloraBackground,
                    unfocusedContainerColor = StelloraBackground
                ),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier.fillMaxWidth()
            )

            Spacer(modifier = Modifier.height(12.dp))

            OutlinedTextField(
                value = content,
                onValueChange = {
                    content = it
                    errorMessage = null
                },
                placeholder = { Text("Почніть писати тут...", color = StelloraSubtextEmail) },
                colors = OutlinedTextFieldDefaults.colors(
                    focusedTextColor = StelloraLightText,
                    unfocusedTextColor = StelloraLightText,
                    focusedBorderColor = StelloraBorderPurple,
                    unfocusedBorderColor = StelloraBorderPurple,
                    focusedContainerColor = StelloraBackground,
                    unfocusedContainerColor = StelloraBackground
                ),
                shape = RoundedCornerShape(10.dp),
                modifier = Modifier
                    .fillMaxWidth()
                    .weight(1f)
            )

            Spacer(modifier = Modifier.height(8.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically
            ) {
                if (errorMessage != null) {
                    Text(
                        text = errorMessage!!,
                        color = Color(0xFFE94560),
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Medium
                    )
                } else {
                    Spacer(modifier = Modifier.width(1.dp))
                }

                Text(
                    text = "${content.length} символів",
                    color = StelloraActivitySub,
                    fontSize = 11.sp
                )
            }
        }

        Spacer(modifier = Modifier.height(16.dp))

        Row(
            modifier = Modifier.fillMaxWidth(),
            horizontalArrangement = Arrangement.SpaceBetween
        ) {
            OutlinedButton(
                onClick = onBackClick,
                modifier = Modifier
                    .weight(1f)
                    .height(48.dp),
                shape = RoundedCornerShape(12.dp),
                border = BorderStroke(1.dp, StelloraBorderPurple),
                colors = ButtonDefaults.outlinedButtonColors(contentColor = StelloraLightText)
            ) {
                Text(text = "Скасувати", fontSize = 14.sp)
            }

            Spacer(modifier = Modifier.width(12.dp))

            Button(
                onClick = {
                    if (title.isNotBlank() && content.isNotBlank()) {
                        errorMessage = null
                        if (noteToEdit == null) {
                            viewModel.createNote(context, title, content, onSuccess = onBackClick)
                        } else {
                            viewModel.updateNote(context, noteToEdit.id, title, content, onSuccess = onBackClick)
                        }
                    } else {
                        errorMessage = "Будь ласка, заповніть усі поля!"
                    }
                },
                modifier = Modifier
                    .weight(1f)
                    .height(48.dp),
                shape = RoundedCornerShape(12.dp),
                colors = ButtonDefaults.buttonColors(containerColor = StelloraPrimaryPurple)
            ) {
                Text(text = "Зберегти зміни", color = StelloraLightText, fontSize = 14.sp, fontWeight = FontWeight.Bold)
            }
        }
    }
}

@Composable
fun ColumnScope.MoodSectionContent(
    viewModel: NoteViewModel,
    onSaveMood: () -> Unit
) {
    val scrollState = rememberScrollState()
    val validMoods = viewModel.moods.filter { it.score in 1..5 }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .weight(1f)
            .verticalScroll(scrollState),
        verticalArrangement = Arrangement.spacedBy(16.dp)
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(Color(0xFF130E2B), RoundedCornerShape(20.dp))
                .border(1.dp, Color(0xFF30244F), RoundedCornerShape(20.dp))
                .padding(16.dp)
        ) {
            Text(
                text = "ЗАПИС НАСТРОЮ",
                fontSize = 10.sp,
                fontWeight = FontWeight.Bold,
                color = Color(0xFFC8B1FF)
            )
            Spacer(modifier = Modifier.height(4.dp))
            Text(
                text = "Як ти почуваєшся сьогодні?",
                fontSize = 16.sp,
                fontWeight = FontWeight.Bold,
                color = Color(0xFFF5EFFF)
            )

            Spacer(modifier = Modifier.height(14.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.spacedBy(8.dp)
            ) {
                moodOptions.forEach { option ->
                    val isSelected = viewModel.selectedMoodScore == option.score
                    Column(
                        modifier = Modifier
                            .weight(1f)
                            .height(92.dp)
                            .clip(RoundedCornerShape(14.dp))
                            .background(
                                if (isSelected) Color(0xFF281C54) else Color(0xFF1C1539),
                                RoundedCornerShape(14.dp)
                            )
                            .border(
                                width = if (isSelected) 1.5.dp else 1.dp,
                                color = if (isSelected) Color(0xFFA94CF1) else Color.Transparent,
                                shape = RoundedCornerShape(14.dp)
                            )
                            .clickable { viewModel.selectedMoodScore = option.score }
                            .padding(vertical = 10.dp, horizontal = 2.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.SpaceBetween
                    ) {
                        MoodFaceIcon(score = option.score, size = 42.dp)
                        Text(
                            text = option.label,
                            fontSize = if (option.score == 3) 9.5.sp else 11.sp,
                            color = Color(0xFFF5EEFF),
                            maxLines = 1,
                            textAlign = TextAlign.Center
                        )
                    }
                }
            }

            Spacer(modifier = Modifier.height(14.dp))

            val isButtonEnabled = viewModel.selectedMoodScore != null && !viewModel.isSavingMood
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .height(42.dp)
                    .clip(RoundedCornerShape(10.dp))
                    .background(
                        if (viewModel.selectedMoodScore != null) {
                            Brush.horizontalGradient(listOf(Color(0xFFA94CF1), Color(0xFF7935ED)))
                        } else {
                            SolidColor(Color(0xFF130E2B))
                        }
                    )
                    .border(
                        1.dp,
                        if (viewModel.selectedMoodScore != null) Color.Transparent else Color(0xFF30244F),
                        RoundedCornerShape(10.dp)
                    )
                    .clickable(enabled = isButtonEnabled) { onSaveMood() },
                contentAlignment = Alignment.Center
            ) {
                Text(
                    text = if (viewModel.isSavingMood) "Зберігаємо..." else "✓ Зберегти",
                    fontSize = 15.sp,
                    fontWeight = FontWeight.Bold,
                    color = if (viewModel.selectedMoodScore != null) Color.White else Color(0xFF766A95)
                )
            }
        }

        if (viewModel.moodBannerState != MoodBannerState.NONE) {
            val isSuccess = viewModel.moodBannerState == MoodBannerState.SUCCESS
            val borderColor = if (isSuccess) Color(0xFF28A77E) else Color(0xFFD9386A)
            val bgColor = if (isSuccess) Color(0xFF12262E) else Color(0xFF28132A)

            Row(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(bgColor, RoundedCornerShape(16.dp))
                    .border(1.dp, borderColor, RoundedCornerShape(16.dp))
                    .padding(horizontal = 16.dp, vertical = 14.dp),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.weight(1f)
                ) {
                    MoodFaceIcon(score = if (isSuccess) 4 else 2, size = 38.dp)
                    Spacer(modifier = Modifier.width(12.dp))
                    Column {
                        Text(
                            text = if (isSuccess) "Настрій успішно збережено!" else "Не вдалося зберегти настрій",
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color(0xFFF6F2FF)
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            text = if (isSuccess) "Твій запис додано до історії настрою" else "Спробуй ще раз",
                            fontSize = 12.sp,
                            color = if (isSuccess) Color(0xFF8CE2C6) else Color(0xFFF5A9BB)
                        )
                    }
                }
                Text(
                    text = "✕",
                    fontSize = 16.sp,
                    color = Color(0xFFBDB0D9),
                    modifier = Modifier
                        .padding(start = 8.dp)
                        .clickable { viewModel.dismissMoodBanner() }
                )
            }
        }

        if (validMoods.isEmpty()) {
            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color(0xFF130E2B), RoundedCornerShape(20.dp))
                    .border(1.dp, Color(0xFF30244F), RoundedCornerShape(20.dp))
                    .padding(vertical = 20.dp, horizontal = 16.dp),
                contentAlignment = Alignment.Center
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Image(
                        painter = painterResource(id = R.drawable.mood_empty_chart),
                        contentDescription = "Графік настрою порожній",
                        modifier = Modifier
                            .fillMaxWidth(0.85f)
                            .height(150.dp),
                        contentScale = ContentScale.Fit
                    )
                    Spacer(modifier = Modifier.height(8.dp))
                    Text(
                        text = "Графік настрою з’явиться\nпісля першого запису",
                        fontSize = 14.sp,
                        color = Color(0xFFBDB0D9),
                        textAlign = TextAlign.Center,
                        lineHeight = 19.sp
                    )
                }
            }

            Box(
                modifier = Modifier
                    .fillMaxWidth()
                    .background(Color(0xFF130E2B), RoundedCornerShape(20.dp))
                    .border(1.dp, Color(0xFF30244F), RoundedCornerShape(20.dp))
                    .padding(vertical = 24.dp, horizontal = 16.dp),
                contentAlignment = Alignment.Center
            ) {
                Column(horizontalAlignment = Alignment.CenterHorizontally) {
                    Image(
                        painter = painterResource(id = R.drawable.mood_empty_history),
                        contentDescription = "Історія настрою порожня",
                        modifier = Modifier
                            .fillMaxWidth(0.9f)
                            .height(210.dp),
                        contentScale = ContentScale.Fit
                    )
                    Spacer(modifier = Modifier.height(14.dp))
                    Text(
                        text = "Твоя історія настрою ще порожня",
                        fontSize = 16.sp,
                        fontWeight = FontWeight.Bold,
                        color = Color(0xFFF6F2FF),
                        textAlign = TextAlign.Center
                    )
                    Spacer(modifier = Modifier.height(6.dp))
                    Text(
                        text = "Обери як ти почуваєшся сьогодні і тут\nз’явиться перший запис",
                        fontSize = 13.sp,
                        color = Color(0xFFA69ABC),
                        textAlign = TextAlign.Center,
                        lineHeight = 18.sp
                    )
                }
            }
        } else {
            MoodWeeklyChartCard(moods = validMoods)
            MoodHistoryCard(moods = validMoods)
        }

        Spacer(modifier = Modifier.height(12.dp))
    }
}

@Composable
fun MoodWeeklyChartCard(moods: List<MoodResponse>) {
    val weekDaysLabels = listOf("Пн", "Вт", "Ср", "Чт", "Пт", "Сб", "Нд")

    val weekMoods: List<MoodResponse?> = remember(moods) {
        val sdf = SimpleDateFormat("yyyy-MM-dd", Locale.getDefault())
        val cal = Calendar.getInstance()

        val currentDayOfWeek = cal.get(Calendar.DAY_OF_WEEK)
        val offsetFromMonday = if (currentDayOfWeek == Calendar.SUNDAY) 6 else currentDayOfWeek - Calendar.MONDAY
        cal.add(Calendar.DAY_OF_YEAR, -offsetFromMonday)

        (0 until 7).map {
            val dateStr = sdf.format(cal.time)
            val moodForDay = moods.find { m -> m.recordedOn.startsWith(dateStr) }
            cal.add(Calendar.DAY_OF_YEAR, 1)
            moodForDay
        }
    }

    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(Color(0xFF130E2B), RoundedCornerShape(20.dp))
            .border(1.dp, Color(0xFF30244F), RoundedCornerShape(20.dp))
            .padding(16.dp)
    ) {
        Text(
            text = "ДИНАМІКА НАСТРОЮ",
            fontSize = 10.sp,
            fontWeight = FontWeight.Bold,
            color = Color(0xFFC8B1FF)
        )
        Spacer(modifier = Modifier.height(4.dp))
        Text(
            text = "Настрій за тиждень",
            fontSize = 16.sp,
            fontWeight = FontWeight.Bold,
            color = Color(0xFFF5EFFF)
        )

        Spacer(modifier = Modifier.height(16.dp))

        BoxWithConstraints(
            modifier = Modifier
                .fillMaxWidth()
                .height(145.dp)
        ) {
            val leftAxisWidth = 30.dp
            val bottomAxisHeight = 22.dp
            val chartWidth = maxWidth.minus(leftAxisWidth)
            val chartHeight = maxHeight.minus(bottomAxisHeight)

            Column(
                modifier = Modifier
                    .width(leftAxisWidth)
                    .height(chartHeight),
                verticalArrangement = Arrangement.SpaceBetween,
                horizontalAlignment = Alignment.End
            ) {
                moodOptions.forEach { option ->
                    Text(
                        text = option.shortAxisLabel,
                        fontSize = 9.sp,
                        color = Color(0xFFBBB0E2),
                        modifier = Modifier.padding(end = 6.dp)
                    )
                }
            }

            Canvas(
                modifier = Modifier
                    .padding(start = leftAxisWidth)
                    .width(chartWidth)
                    .height(chartHeight)
            ) {
                val dashEffect = PathEffect.dashPathEffect(floatArrayOf(10f, 10f), 0f)
                val rowCount = 5
                val topPad = 12.dp.toPx()
                val bottomPad = 12.dp.toPx()
                val usableHeight = size.height - topPad - bottomPad

                for (i in 0 until rowCount) {
                    val y = topPad + (usableHeight / (rowCount - 1)) * i
                    drawLine(
                        color = Color(0xFF302949),
                        start = Offset(0f, y),
                        end = Offset(size.width, y),
                        strokeWidth = 1.dp.toPx(),
                        pathEffect = dashEffect
                    )
                }

                val colWidth = size.width / 7f
                val points = weekMoods.mapIndexedNotNull { dayIndex, item ->
                    item?.let {
                        val x = colWidth * dayIndex + colWidth / 2f
                        val normalized = (5 - it.score.coerceIn(1, 5)) / 4f
                        val y = topPad + normalized * usableHeight
                        Offset(x, y)
                    }
                }

                for (i in 0 until points.size - 1) {
                    drawLine(
                        color = Color(0xFFBC61FA).copy(alpha = 0.25f),
                        start = points[i],
                        end = points[i + 1],
                        strokeWidth = 6.dp.toPx(),
                        cap = StrokeCap.Round
                    )
                    drawLine(
                        color = Color(0xFFBC61FA),
                        start = points[i],
                        end = points[i + 1],
                        strokeWidth = 2.dp.toPx(),
                        cap = StrokeCap.Round
                    )
                }
            }

            val colWidthDp = chartWidth / 7f
            val topPadDp = 12.dp
            val usableHeightDp = chartHeight.minus(24.dp)
            val iconSize = 22.dp

            weekMoods.forEachIndexed { dayIndex, item ->
                if (item != null) {
                    val centerX = leftAxisWidth + colWidthDp * dayIndex + colWidthDp / 2f
                    val normalized = (5 - item.score.coerceIn(1, 5)) / 4f
                    val centerY = topPadDp + usableHeightDp * normalized

                    Box(
                        modifier = Modifier.offset(
                            x = centerX.minus(iconSize / 2),
                            y = centerY.minus(iconSize / 2)
                        )
                    ) {
                        MoodFaceIcon(score = item.score, size = iconSize)
                    }
                }
            }

            Row(
                modifier = Modifier
                    .align(Alignment.BottomStart)
                    .padding(start = leftAxisWidth)
                    .width(chartWidth),
                horizontalArrangement = Arrangement.SpaceAround
            ) {
                weekDaysLabels.forEach { dayLabel ->
                    Text(
                        text = dayLabel,
                        fontSize = 10.sp,
                        color = Color(0xFFC6B9E7),
                        textAlign = TextAlign.Center,
                        modifier = Modifier.width(colWidthDp)
                    )
                }
            }
        }
    }
}

@Composable
fun MoodHistoryCard(moods: List<MoodResponse>) {
    Column(
        modifier = Modifier
            .fillMaxWidth()
            .background(Color(0xFF130E2B), RoundedCornerShape(20.dp))
            .border(1.dp, Color(0xFF30244F), RoundedCornerShape(20.dp))
            .padding(16.dp)
    ) {
        Text(
            text = "ІСТОРІЯ НАСТРОЮ",
            fontSize = 10.sp,
            fontWeight = FontWeight.Bold,
            color = Color(0xFFC8B1FF)
        )
        Spacer(modifier = Modifier.height(4.dp))
        Text(
            text = "Останні записи",
            fontSize = 16.sp,
            fontWeight = FontWeight.Bold,
            color = Color(0xFFF5EFFF)
        )

        Spacer(modifier = Modifier.height(14.dp))

        Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
            moods.forEach { entry ->
                val option = moodOptions.find { it.score == entry.score } ?: moodOptions[0]
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .height(68.dp)
                        .background(Color(0xFF1D163C), RoundedCornerShape(14.dp))
                        .padding(horizontal = 16.dp),
                    verticalAlignment = Alignment.CenterVertically
                ) {
                    MoodFaceIcon(score = option.score, size = 42.dp)
                    Spacer(modifier = Modifier.width(14.dp))
                    Column {
                        Text(
                            text = option.label,
                            fontSize = 15.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color(0xFFF1EAFF)
                        )
                        Spacer(modifier = Modifier.height(3.dp))
                        Text(
                            text = "◷ ${formatUkrainianDate(entry.recordedOn)}",
                            fontSize = 12.sp,
                            color = Color(0xFFA69ABC)
                        )
                    }
                }
            }
        }
    }
}

@Composable
fun MoodFaceIcon(score: Int, size: Dp) {
    val option = moodOptions.find { it.score == score } ?: moodOptions[0]
    Image(
        painter = painterResource(id = option.iconRes),
        contentDescription = option.label,
        modifier = Modifier.size(size),
        contentScale = ContentScale.Fit
    )
}

fun formatUkrainianDate(dateStr: String): String {
    val clean = dateStr.take(10)
    val parts = clean.split("-")
    if (parts.size != 3) return clean
    val day = parts[2].toIntOrNull() ?: return clean
    val month = parts[1].toIntOrNull() ?: return clean
    val monthsGenitive = arrayOf(
        "січня", "лютого", "березня", "квітня", "травня", "червня",
        "липня", "серпня", "вересня", "жовтня", "листопада", "грудня"
    )
    val monthName = monthsGenitive.getOrElse(month - 1) { "" }
    return "$day $monthName"
}

fun formatDayOfWeekShort(dateStr: String): String {
    return try {
        val sdf = SimpleDateFormat("yyyy-MM-dd", Locale.getDefault())
        val date = sdf.parse(dateStr.take(10)) ?: return ""
        val cal = Calendar.getInstance().apply { time = date }
        when (cal.get(Calendar.DAY_OF_WEEK)) {
            Calendar.MONDAY -> "Пн"
            Calendar.TUESDAY -> "Вт"
            Calendar.WEDNESDAY -> "Ср"
            Calendar.THURSDAY -> "Чт"
            Calendar.FRIDAY -> "Пт"
            Calendar.SATURDAY -> "Сб"
            Calendar.SUNDAY -> "Нд"
            else -> ""
        }
    } catch (e: Exception) {
        ""
    }
}
