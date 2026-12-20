package com.stellora.mobile

import android.os.Bundle
import androidx.activity.ComponentActivity
import androidx.activity.compose.setContent
import androidx.activity.enableEdgeToEdge
import androidx.compose.runtime.*
import androidx.lifecycle.viewmodel.compose.viewModel
import com.stellora.mobile.data.TokenManager
import com.stellora.mobile.ui.screens.LoginScreen
import com.stellora.mobile.ui.screens.LoginSuccessScreen
import com.stellora.mobile.ui.screens.MainScreen
import com.stellora.mobile.ui.screens.RegisterScreen
import com.stellora.mobile.ui.screens.ProfileScreen
import com.stellora.mobile.ui.screens.RegisterSuccessScreen
import com.stellora.mobile.ui.screens.SimpleSectionScreen
import com.stellora.mobile.ui.screens.PlannerScreen
import com.stellora.mobile.ui.theme.StelloraMobileTheme
import com.stellora.mobile.viewmodel.MainViewModel
import com.stellora.mobile.viewmodel.ProfileViewModel
import com.stellora.mobile.viewmodel.PlannerViewModel
import com.stellora.mobile.ui.screens.NotesScreen
import com.stellora.mobile.viewmodel.NoteViewModel
import com.stellora.mobile.ui.screens.StatsScreen
import com.stellora.mobile.viewmodel.StatViewModel
import com.stellora.mobile.ui.screens.GoalDetailsScreen
import com.stellora.mobile.ui.screens.SpaceScreen
import com.stellora.mobile.viewmodel.SpaceViewModel
import com.stellora.mobile.ui.screens.ConstellationDetailScreen
import com.stellora.mobile.ui.screens.FocusScreen
import com.stellora.mobile.viewmodel.FocusViewModel

class MainActivity : ComponentActivity() {
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        enableEdgeToEdge()
        setContent {
            StelloraMobileTheme {
                val mainViewModel: MainViewModel = viewModel()
                val profileViewModel: ProfileViewModel = viewModel()
                val statViewModel: StatViewModel = viewModel()

                val spaceViewModel: SpaceViewModel = viewModel()

                val focusViewModel: FocusViewModel = viewModel()

                val tokenManager = remember { TokenManager(this) }

                var registeredName by remember { mutableStateOf("") }
                var registeredEmail by remember { mutableStateOf("") }
                var loggedInEmail by remember { mutableStateOf("") }

                var currentScreen by remember {
                    mutableStateOf(if (tokenManager.isLoggedIn()) "main" else "login")
                }

                LaunchedEffect(tokenManager.isLoggedIn()) {
                    if (tokenManager.isLoggedIn()) {
                        mainViewModel.loadUserProfile(this@MainActivity)
                        profileViewModel.loadUserProfile(this@MainActivity)
                    }
                }

                when (currentScreen) {
                    "login" -> {
                        LoginScreen(
                            onLoginSuccess = { email ->
                                loggedInEmail = email
                                currentScreen = "success"
                            },
                            onGoogleClick = {

                            },
                            onForgotPasswordClick = {

                            },
                            onRegisterClick = {
                                currentScreen = "register"
                            },
                            onBackClick = {
                                finish()
                            }
                        )
                    }

                    "success" -> {
                        LoginSuccessScreen(
                            userEmail = loggedInEmail,
                            onContinueClick = {
                                val extractedName = loggedInEmail.substringBefore("@")

                                mainViewModel.loadUserProfile(this)
                                profileViewModel.loadUserProfile(this)
                                profileViewModel.setUserData(extractedName, loggedInEmail)
                                mainViewModel.setUserName(extractedName)

                                currentScreen = "main"
                            }
                        )
                    }

                    "main" -> {
                        MainScreen(
                            viewModel = mainViewModel,
                            onProfileClick = {
                                currentScreen = "profile"
                            },
                            onNewTaskClick = {
                                currentScreen = "task_screen"
                            },
                            onNewGoalClick = {
                                currentScreen = "goal_screen"
                            },
                            onNewHabitClick = {
                                currentScreen = "habit_screen"
                            },
                            onPlannerClick = {
                                currentScreen = "planner_screen"
                            },
                            onSpaceBannerClick = {
                                currentScreen = "space_screen"
                            },
                            onJournalClick = {
                                currentScreen = "journal_screen"
                            },
                            onCheckClick = {
                                currentScreen = "check_screen"
                            },
                            onStatsClick = {
                                currentScreen = "stats_screen"
                            },
                            onFocusClick = {
                                currentScreen = "focus_screen"
                            },
                            onBackClick = {
                                finish()
                            }
                        )
                    }

                    "profile" -> {
                        ProfileScreen(
                            viewModel = profileViewModel,
                            onBackClick = {
                                currentScreen = "main"
                            },
                            onNavigateToLogin = {
                                currentScreen = "login"
                            }
                        )
                    }

                    "register" -> {
                        RegisterScreen(
                            onRegisterClick = { name, email, password ->
                                registeredName = name
                                registeredEmail = email
                                currentScreen = "register_success"
                            },
                            onGoogleClick = {},
                            onLoginClick = { currentScreen = "login" },
                            onBackClick = { currentScreen = "login" }
                        )
                    }

                    "register_success" -> {
                        RegisterSuccessScreen(
                            userName = registeredName,
                            userEmail = registeredEmail,
                            onConfigureProfileClick = {
                                currentScreen = "login"
                            },
                            onSkipClick = {
                                currentScreen = "login"
                            }
                        )
                    }

                    "focus_screen" -> {
                        FocusScreen(
                            focusViewModel = focusViewModel,
                            onProfileClick = { currentScreen = "profile" },
                            onHomeClick = { currentScreen = "main" },
                            onJournalClick = { currentScreen = "journal_screen" },
                            onCheckClick = { currentScreen = "check_screen" },
                            onSpaceClick = { currentScreen = "space_screen" },
                            onPlannerClick = { currentScreen = "planner_screen" },
                            onStatsClick = { currentScreen = "stats_screen" }
                        )
                    }

                    "task_screen" -> {
                        SimpleSectionScreen(title = "Розділ: Нове завдання", onBackClick = { currentScreen = "main" })
                    }
                    "goal_screen" -> {
                        GoalDetailsScreen(
                            onBackToGoals = { currentScreen = "main" },
                            onProfileClick = { currentScreen = "profile" },
                            onHomeClick = { currentScreen = "main" },
                            onJournalClick = { currentScreen = "notes_screen" },
                            onCheckClick = { currentScreen = "planner_screen" },
                            onSpaceClick = { currentScreen = "space_screen" },
                            onPlannerClick = { currentScreen = "planner_screen" },
                            onStatsClick = { currentScreen = "stats_screen" }
                        )
                    }
                    "habit_screen" -> {
                        SimpleSectionScreen(title = "Розділ: Нова звичка", onBackClick = { currentScreen = "main" })
                    }
                    "planner_screen" -> {
                        val plannerViewModel: PlannerViewModel = viewModel()
                        PlannerScreen(
                            viewModel = plannerViewModel,
                            onProfileClick = {
                                currentScreen = "profile"
                            },
                            onHomeClick = {
                                currentScreen = "main"
                            },
                            onJournalClick = {
                                currentScreen = "journal_screen"
                            },
                            onCheckClick = {
                                currentScreen = "check_screen"
                            },
                            onSpaceClick = {
                                currentScreen = "space_screen"
                            },
                            onGoalClick = {
                                currentScreen = "goal_screen"
                            },
                            onStatsClick = {
                                currentScreen = "stats_screen"
                            }
                        )
                    }
                    "space_screen" -> {
                        SpaceScreen(
                            spaceViewModel = spaceViewModel,
                            onProfileClick = { currentScreen = "profile" },
                            onHomeClick = { currentScreen = "main" },
                            onJournalClick = { currentScreen = "journal_screen" },
                            onCheckClick = { currentScreen = "check_screen" },
                            onPlannerClick = { currentScreen = "planner_screen" },
                            onGoalClick = { currentScreen = "goal_screen" },
                            onStatsClick = { currentScreen = "stats_screen" },
                            onConstellationOpen = { constellationId ->
                                spaceViewModel.selectConstellation(constellationId)
                                currentScreen = "constellation_detail"
                            }
                        )
                    }

                    "constellation_detail" -> {
                        val selected = spaceViewModel.selectedConstellation
                        ConstellationDetailScreen(
                            constellation = selected,
                            onBackClick = { currentScreen = "space_screen" },
                            onProfileClick = { currentScreen = "profile" },
                            onHomeClick = { currentScreen = "main" },
                            onJournalClick = { currentScreen = "journal_screen" },
                            onCheckClick = { currentScreen = "check_screen" },
                            onSpaceClick = { currentScreen = "space_screen" },
                            onPlannerClick = { currentScreen = "planner_screen" },
                            onGoalClick = { currentScreen = "goal_screen" },
                            onStatsClick = { currentScreen = "stats_screen" }
                        )
                    }
                    "journal_screen" -> {
                        val noteViewModel: NoteViewModel = viewModel()
                        NotesScreen(
                            viewModel = noteViewModel,
                            onHomeClick = {
                                currentScreen = "main"
                            },
                            onPlannerClick = {
                                currentScreen = "planner_screen"
                            },
                            onCheckClick = {
                                currentScreen = "check_screen"
                            },
                            onStatsClick = {
                                currentScreen = "stats_screen"
                            },
                            onProfileClick = {
                                currentScreen = "profile"
                            }
                        )
                    }
                    "check_screen" -> {
                        SimpleSectionScreen(title = "Розділ: Задачі та звички", onBackClick = { currentScreen = "main" })
                    }
                    "stats_screen" -> {
                        StatsScreen(
                            viewModel = statViewModel,
                            onHomeClick = {
                                currentScreen = "main"
                            },
                            onJournalClick = {
                                currentScreen = "journal_screen"
                            },
                            onCheckClick = {
                                currentScreen = "check_screen"
                            },
                            onSpaceClick = {
                                currentScreen = "space_screen"
                            },
                            onProfileClick = {
                                currentScreen = "profile"
                            }
                        )
                    }

                    "goal_details" -> GoalDetailsScreen(
                        onBackToGoals = { currentScreen = "main" },
                        onProfileClick = { currentScreen = "profile" }
                    )
                }
            }
        }
    }
}