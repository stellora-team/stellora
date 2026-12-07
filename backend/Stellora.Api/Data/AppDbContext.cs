using Microsoft.EntityFrameworkCore;
using Stellora.Api.Models;

namespace Stellora.Api.Data;

public sealed class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();    // DbSet<User> дозволяє звертатися до користувачів через dbContext.Users; OnModelCreating визначає правила таблиці
    public DbSet<UserSession> UserSessions => Set<UserSession>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Habit> Habits => Set<Habit>();
    public DbSet<HabitCompletion> HabitCompletions
        => Set<HabitCompletion>();
    public DbSet<MoodEntry> MoodEntries => Set<MoodEntry>();
    public DbSet<Note> Notes => Set<Note>();
    public DbSet<Goal> Goals => Set<Goal>();
    public DbSet<TaskItem> Tasks => Set<TaskItem>();
    public DbSet<Constellation> Constellations => Set<Constellation>();
    public DbSet<PersonalCosmos> PersonalCosmos => Set<PersonalCosmos>();
    public DbSet<CosmosConstellation> CosmosConstellations => Set<CosmosConstellation>();
    public DbSet<PointAccrual> PointAccruals => Set<PointAccrual>();
    public DbSet<FocusSession> FocusSessions => Set<FocusSession>();
    public DbSet<MemoryEntry> MemoryEntries => Set<MemoryEntry>();
    public DbSet<Reminder> Reminders => Set<Reminder>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<IdempotencyRecord> IdempotencyRecords => Set<IdempotencyRecord>();
    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        var user = modelBuilder.Entity<User>();

        user.ToTable("users");

        user.HasKey(x => x.Id);

        user.Property(x => x.Email)
            .HasMaxLength(254)
            .IsRequired();

        user.Property(x => x.NormalizedEmail)
            .HasMaxLength(254)
            .IsRequired();

        user.HasIndex(x => x.NormalizedEmail)
            .IsUnique() // ключовий шматок - IsUnique(), після застосування міграції база заборонить два записи з однаковим NormalizedEmail
            .HasDatabaseName("ux_users_normalized_email");

        user.Property(x => x.DisplayName)
            .HasMaxLength(100)
            .IsRequired();

        user.Property(x => x.PasswordHash)
            .IsRequired();

        user.Property(x => x.CreatedAtUtc)
            .IsRequired();
        
        user.Property(x => x.TimeZone)
            .HasMaxLength(100)
            .HasDefaultValue("UTC")
            .IsRequired();
        
        var session = modelBuilder.Entity<UserSession>();

        session.ToTable("user_sessions");

        session.HasKey(x => x.Id);

        session.Property(x => x.CreatedAtUtc)
            .IsRequired();

        session.Property(x => x.ExpiresAtUtc)
            .IsRequired();

        session.HasOne<User>()
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Cascade);
        var category = modelBuilder.Entity<Category>();

        category.ToTable("categories");

        category.HasKey(x => x.Id);

        category.Property(x => x.Id)
            .ValueGeneratedNever();

        category.Property(x => x.Code)
            .HasMaxLength(50)
            .IsRequired();

        category.HasIndex(x => x.Code)
            .IsUnique()
            .HasDatabaseName("ux_categories_code");

        category.Property(x => x.Name)
            .HasMaxLength(100)
            .IsRequired();

        category.Property(x => x.SortOrder)
            .IsRequired();

        category.HasData(
            new Category
            {
                Id = 1,
                Code = "health",
                Name = "Здоров’я",
                SortOrder = 10
            },
            new Category
            {
                Id = 2,
                Code = "learning",
                Name = "Навчання",
                SortOrder = 20
            },
            new Category
            {
                Id = 3,
                Code = "work",
                Name = "Робота",
                SortOrder = 30
            },
            new Category
            {
                Id = 4,
                Code = "finance",
                Name = "Фінанси",
                SortOrder = 40
            },
            new Category
            {
                Id = 5,
                Code = "relationships",
                Name = "Стосунки",
                SortOrder = 50
            },
            new Category
            {
                Id = 6,
                Code = "self-development",
                Name = "Саморозвиток",
                SortOrder = 60
            },
            new Category
            {
                Id = 7,
                Code = "leisure",
                Name = "Відпочинок",
                SortOrder = 70
            });
        
        var habit = modelBuilder.Entity<Habit>();

        habit.ToTable("habits", table =>
        {
            table.HasCheckConstraint(
                "ck_habits_scheduled_days_mask",
                "\"ScheduledDaysMask\" BETWEEN 1 AND 127");
        });
        
        habit.Property(x => x.ScheduledDaysMask)
            .HasDefaultValue(127)
            .IsRequired();

        habit.HasKey(x => x.Id);

        habit.Property(x => x.Title)
            .HasMaxLength(100)
            .IsRequired();

        habit.Property(x => x.Description)
            .HasMaxLength(1000);

        habit.Property(x => x.CreatedAtUtc)
            .IsRequired();

        habit.Property(x => x.UpdatedAtUtc)
            .IsRequired(false);

        habit.HasOne<User>()
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        habit.HasOne<Category>()
            .WithMany()
            .HasForeignKey(x => x.CategoryId)
            .OnDelete(DeleteBehavior.Restrict);

        habit.HasIndex(x => new { x.UserId, x.CreatedAtUtc });
        
        var completion = modelBuilder.Entity<HabitCompletion>();

        completion.ToTable("habit_completions");

        completion.HasKey(x => x.Id);

        completion.Property(x => x.CompletedOn)
            .HasColumnType("date")
            .IsRequired();

        completion.Property(x => x.CreatedAtUtc)
            .IsRequired();

        completion.HasOne<Habit>()
            .WithMany()
            .HasForeignKey(x => x.HabitId)
            .OnDelete(DeleteBehavior.Cascade);

        completion.HasIndex(x => new
            {
                x.HabitId,
                x.CompletedOn
            })
            .IsUnique()
            .HasDatabaseName("ux_habit_completions_habit_date");
        
        var mood = modelBuilder.Entity<MoodEntry>();

        mood.ToTable("mood_entries", table =>
        {
            table.HasCheckConstraint(
                "ck_mood_entries_score",
                "\"Score\" BETWEEN 1 AND 5");
        });

        mood.HasKey(x => x.Id);

        mood.Property(x => x.RecordedOn)
            .HasColumnType("date")
            .IsRequired();

        mood.Property(x => x.Score)
            .IsRequired();

        mood.Property(x => x.CreatedAtUtc)
            .IsRequired();

        mood.Property(x => x.UpdatedAtUtc)
            .IsRequired(false);

        mood.HasOne<User>()
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        mood.HasIndex(x => new
            {
                x.UserId,
                x.RecordedOn
            })
            .IsUnique()
            .HasDatabaseName("ux_mood_entries_user_date");
        var note = modelBuilder.Entity<Note>();

        note.ToTable("notes");

        note.HasKey(x => x.Id);

        note.Property(x => x.Title)
            .HasMaxLength(100)
            .IsRequired();

        note.Property(x => x.Content)
            .HasMaxLength(10_000)
            .IsRequired();

        note.Property(x => x.CreatedAtUtc)
            .IsRequired();

        note.Property(x => x.UpdatedAtUtc)
            .IsRequired(false);

        note.HasOne<User>()
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        note.HasIndex(x => new
        {
            x.UserId,
            x.CreatedAtUtc,
            x.Id
        });

        var goal = modelBuilder.Entity<Goal>();

        goal.ToTable("goals", table =>
        {
            table.HasCheckConstraint(
                "ck_goals_progress",
                "\"Progress\" BETWEEN 0 AND 100");
        });

        goal.HasKey(x => x.Id);

        goal.Property(x => x.Title)
            .HasMaxLength(150)
            .IsRequired();

        goal.Property(x => x.Description)
            .HasMaxLength(2000);

        goal.Property(x => x.DeadlineUtc)
            .IsRequired();

        goal.Property(x => x.Status)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        goal.Property(x => x.Progress)
            .HasDefaultValue(0)
            .IsRequired();

        goal.Property(x => x.CompletedAtUtc)
            .IsRequired(false);

        goal.Property(x => x.CreatedAtUtc)
            .IsRequired();

        goal.Property(x => x.UpdatedAtUtc)
            .IsRequired(false);

        goal.HasOne<User>()
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        goal.HasOne<Category>()
            .WithMany()
            .HasForeignKey(x => x.CategoryId)
            .OnDelete(DeleteBehavior.Restrict);

        goal.HasIndex(x => new { x.UserId, x.DeadlineUtc });

        var task = modelBuilder.Entity<TaskItem>();

        task.ToTable("tasks", table =>
        {
            table.HasCheckConstraint(
                "ck_tasks_progress",
                "\"Progress\" BETWEEN 0 AND 100");
        });

        task.HasKey(x => x.Id);

        task.Property(x => x.Title)
            .HasMaxLength(150)
            .IsRequired();

        task.Property(x => x.Description)
            .HasMaxLength(2000);

        task.Property(x => x.DeadlineUtc)
            .IsRequired(false);

        task.Property(x => x.Status)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        task.Property(x => x.Progress)
            .HasDefaultValue(0)
            .IsRequired();

        task.Property(x => x.CompletedAtUtc)
            .IsRequired(false);

        task.Property(x => x.CreatedAtUtc)
            .IsRequired();

        task.Property(x => x.UpdatedAtUtc)
            .IsRequired(false);

        task.HasOne<User>()
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        task.HasOne<Category>()
            .WithMany()
            .HasForeignKey(x => x.CategoryId)
            .OnDelete(DeleteBehavior.Restrict);

        task.HasOne<Goal>()
            .WithMany()
            .HasForeignKey(x => x.GoalId)
            .OnDelete(DeleteBehavior.SetNull);

        task.HasIndex(x => new { x.UserId, x.DeadlineUtc });
        task.HasIndex(x => x.GoalId);

       var constellation = modelBuilder.Entity<Constellation>();

        constellation.ToTable("constellations");

        constellation.HasKey(x => x.Id);

        constellation.Property(x => x.Id)
            .ValueGeneratedNever();

        constellation.Property(x => x.Code)
            .HasMaxLength(50)
            .IsRequired();

        constellation.HasIndex(x => x.Code)
            .IsUnique()
            .HasDatabaseName("ux_constellations_code");

        constellation.Property(x => x.Name)
            .HasMaxLength(100)
            .IsRequired();

        constellation.Property(x => x.SortOrder)
            .IsRequired();

        constellation.Property(x => x.StarCount)
            .IsRequired();

        constellation.Property(x => x.StarCoordinates)
            .IsRequired();

        constellation.Property(x => x.StarLines)
            .IsRequired();

        constellation.HasOne<Category>()
            .WithMany()
            .HasForeignKey(x => x.CategoryId)
            .OnDelete(DeleteBehavior.Restrict);

        constellation.HasData(
            new Constellation
            {
                Id = 1,
                CategoryId = 1,
                Code = "health-1",
                Name = "Фенікс Життя",
                SortOrder = 1,
                StarCount = 5,
                StarCoordinates = "[{\"x\":0.20,\"y\":0.70},{\"x\":0.38,\"y\":0.48},{\"x\":0.52,\"y\":0.25},{\"x\":0.68,\"y\":0.48},{\"x\":0.82,\"y\":0.72}]",
                StarLines = "[[0,1],[1,2],[2,3],[3,4],[1,3]]"
            },
            new Constellation
            {
                Id = 2,
                CategoryId = 1,
                Code = "health-2",
                Name = "Джерело Сили",
                SortOrder = 2,
                StarCount = 6,
                StarCoordinates = "[{\"x\":0.25,\"y\":0.30},{\"x\":0.50,\"y\":0.18},{\"x\":0.75,\"y\":0.30},{\"x\":0.75,\"y\":0.65},{\"x\":0.50,\"y\":0.82},{\"x\":0.25,\"y\":0.65}]",
                StarLines = "[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[1,4]]"
            },
            new Constellation
            {
                Id = 3,
                CategoryId = 2,
                Code = "learning-1",
                Name = "Компас Знань",
                SortOrder = 1,
                StarCount = 5,
                StarCoordinates = "[{\"x\":0.50,\"y\":0.15},{\"x\":0.78,\"y\":0.50},{\"x\":0.50,\"y\":0.85},{\"x\":0.22,\"y\":0.50},{\"x\":0.50,\"y\":0.50}]",
                StarLines = "[[0,1],[1,2],[2,3],[3,0],[0,4],[2,4]]"
            },
            new Constellation
            {
                Id = 4,
                CategoryId = 2,
                Code = "learning-2",
                Name = "Сузір'я Мудрості",
                SortOrder = 2,
                StarCount = 7,
                StarCoordinates = "[{\"x\":0.15,\"y\":0.60},{\"x\":0.30,\"y\":0.35},{\"x\":0.48,\"y\":0.25},{\"x\":0.65,\"y\":0.40},{\"x\":0.82,\"y\":0.28},{\"x\":0.72,\"y\":0.68},{\"x\":0.42,\"y\":0.72}]",
                StarLines = "[[0,1],[1,2],[2,3],[3,4],[3,5],[5,6],[6,1]]"
            },
            new Constellation
            {
                Id = 5,
                CategoryId = 3,
                Code = "work-1",
                Name = "Полярна Зірка",
                SortOrder = 1,
                StarCount = 5,
                StarCoordinates = "[{\"x\":0.50,\"y\":0.18},{\"x\":0.35,\"y\":0.45},{\"x\":0.65,\"y\":0.45},{\"x\":0.28,\"y\":0.78},{\"x\":0.72,\"y\":0.78}]",
                StarLines = "[[0,1],[0,2],[1,2],[1,3],[2,4]]"
            },
            new Constellation
            {
                Id = 6,
                CategoryId = 3,
                Code = "work-2",
                Name = "Корона Майстра",
                SortOrder = 2,
                StarCount = 6,
                StarCoordinates = "[{\"x\":0.18,\"y\":0.35},{\"x\":0.34,\"y\":0.55},{\"x\":0.50,\"y\":0.25},{\"x\":0.66,\"y\":0.55},{\"x\":0.82,\"y\":0.35},{\"x\":0.50,\"y\":0.78}]",
                StarLines = "[[0,1],[1,2],[2,3],[3,4],[1,5],[3,5]]"
            },
            new Constellation
            {
                Id = 7,
                CategoryId = 4,
                Code = "finance-1",
                Name = "Золотий Стрілець",
                SortOrder = 1,
                StarCount = 5,
                StarCoordinates = "[{\"x\":0.20,\"y\":0.75},{\"x\":0.45,\"y\":0.55},{\"x\":0.75,\"y\":0.25},{\"x\":0.55,\"y\":0.25},{\"x\":0.75,\"y\":0.45}]",
                StarLines = "[[0,1],[1,2],[3,2],[4,2]]"
            },
            new Constellation
            {
                Id = 8,
                CategoryId = 4,
                Code = "finance-2",
                Name = "Терези Достатку",
                SortOrder = 2,
                StarCount = 6,
                StarCoordinates = "[{\"x\":0.50,\"y\":0.22},{\"x\":0.22,\"y\":0.42},{\"x\":0.78,\"y\":0.42},{\"x\":0.22,\"y\":0.72},{\"x\":0.78,\"y\":0.72},{\"x\":0.50,\"y\":0.82}]",
                StarLines = "[[1,0],[0,2],[1,3],[2,4],[0,5]]"
            },
            new Constellation
            {
                Id = 9,
                CategoryId = 5,
                Code = "relationships-1",
                Name = "Сузір'я Близнюків",
                SortOrder = 1,
                StarCount = 6,
                StarCoordinates = "[{\"x\":0.32,\"y\":0.25},{\"x\":0.68,\"y\":0.25},{\"x\":0.32,\"y\":0.55},{\"x\":0.68,\"y\":0.55},{\"x\":0.28,\"y\":0.82},{\"x\":0.72,\"y\":0.82}]",
                StarLines = "[[0,1],[0,2],[1,3],[2,3],[2,4],[3,5]]"
            },
            new Constellation
            {
                Id = 10,
                CategoryId = 5,
                Code = "relationships-2",
                Name = "Міст Гармонії",
                SortOrder = 2,
                StarCount = 5,
                StarCoordinates = "[{\"x\":0.15,\"y\":0.68},{\"x\":0.32,\"y\":0.42},{\"x\":0.50,\"y\":0.32},{\"x\":0.68,\"y\":0.42},{\"x\":0.85,\"y\":0.68}]",
                StarLines = "[[0,1],[1,2],[2,3],[3,4]]"
            },
            new Constellation
            {
                Id = 11,
                CategoryId = 6,
                Code = "self-dev-1",
                Name = "Внутрішній Оріон",
                SortOrder = 1,
                StarCount = 7,
                StarCoordinates = "[{\"x\":0.30,\"y\":0.20},{\"x\":0.70,\"y\":0.22},{\"x\":0.42,\"y\":0.50},{\"x\":0.50,\"y\":0.48},{\"x\":0.58,\"y\":0.46},{\"x\":0.28,\"y\":0.80},{\"x\":0.72,\"y\":0.78}]",
                StarLines = "[[0,2],[1,4],[2,3],[3,4],[2,5],[4,6]]"
            },
            new Constellation
            {
                Id = 12,
                CategoryId = 6,
                Code = "self-dev-2",
                Name = "Сходження Ліри",
                SortOrder = 2,
                StarCount = 5,
                StarCoordinates = "[{\"x\":0.50,\"y\":0.18},{\"x\":0.32,\"y\":0.42},{\"x\":0.68,\"y\":0.42},{\"x\":0.36,\"y\":0.76},{\"x\":0.64,\"y\":0.76}]",
                StarLines = "[[0,1],[0,2],[1,3],[2,4],[3,4]]"
            },
            new Constellation
            {
                Id = 13,
                CategoryId = 7,
                Code = "leisure-1",
                Name = "Тиха Гавань",
                SortOrder = 1,
                StarCount = 5,
                StarCoordinates = "[{\"x\":0.20,\"y\":0.45},{\"x\":0.38,\"y\":0.30},{\"x\":0.62,\"y\":0.30},{\"x\":0.80,\"y\":0.45},{\"x\":0.50,\"y\":0.75}]",
                StarLines = "[[0,1],[1,2],[2,3],[3,4],[4,0]]"
            },
            new Constellation
            {
                Id = 14,
                CategoryId = 7,
                Code = "leisure-2",
                Name = "Зоряний Вітрильник",
                SortOrder = 2,
                StarCount = 6,
                StarCoordinates = "[{\"x\":0.50,\"y\":0.18},{\"x\":0.50,\"y\":0.62},{\"x\":0.78,\"y\":0.58},{\"x\":0.22,\"y\":0.65},{\"x\":0.35,\"y\":0.80},{\"x\":0.68,\"y\":0.80}]",
                StarLines = "[[0,1],[0,2],[1,2],[3,4],[4,5],[5,2]]"
            }
        );

        var cosmos = modelBuilder.Entity<PersonalCosmos>();

        cosmos.ToTable("personal_cosmos");

        cosmos.HasKey(x => x.Id);

        cosmos.Property(x => x.ProgressData)
            .HasDefaultValue("{}")
            .IsRequired();

        cosmos.Property(x => x.CreatedAtUtc)
            .IsRequired();

        cosmos.Property(x => x.UpdatedAtUtc)
            .IsRequired(false);

        cosmos.HasOne<User>()
            .WithOne()
            .HasForeignKey<PersonalCosmos>(x => x.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        cosmos.HasIndex(x => x.UserId)
            .IsUnique()
            .HasDatabaseName("ux_personal_cosmos_user_id");

        var cosmosConstellation = modelBuilder.Entity<CosmosConstellation>();

        cosmosConstellation.ToTable("cosmos_constellations");

        cosmosConstellation.HasKey(x => x.Id);

        cosmosConstellation.Property(x => x.ProgressValue)
            .HasDefaultValue(0)
            .IsRequired();

        cosmosConstellation.Property(x => x.VisualState)
            .HasDefaultValue("{}")
            .IsRequired();

        cosmosConstellation.Property(x => x.Status)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        cosmosConstellation.HasOne<PersonalCosmos>()
            .WithMany()
            .HasForeignKey(x => x.CosmosId)
            .OnDelete(DeleteBehavior.Cascade);

        cosmosConstellation.HasOne<Constellation>()
            .WithMany()
            .HasForeignKey(x => x.ConstellationId)
            .OnDelete(DeleteBehavior.Restrict);

        cosmosConstellation.HasIndex(x => new { x.CosmosId, x.ConstellationId })
            .IsUnique()
            .HasDatabaseName("ux_cosmos_constellations_cosmos_template");
            
            var pointAccrual = modelBuilder.Entity<PointAccrual>();

        pointAccrual.ToTable("point_accruals", table =>
        {
            table.HasCheckConstraint(
                "ck_point_accruals_points",
                "\"Points\" > 0");
        });

        pointAccrual.HasKey(x => x.Id);

        pointAccrual.Property(x => x.EventType)
            .HasConversion<string>()
            .HasMaxLength(50)
            .IsRequired();

        pointAccrual.Property(x => x.ReferenceId)
            .IsRequired();

        pointAccrual.Property(x => x.Points)
            .IsRequired();

        pointAccrual.Property(x => x.Description)
            .HasMaxLength(250);

        pointAccrual.Property(x => x.CreatedAtUtc)
            .IsRequired();

        pointAccrual.HasOne<User>()
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        pointAccrual.HasOne<Category>()
            .WithMany()
            .HasForeignKey(x => x.CategoryId)
            .OnDelete(DeleteBehavior.Restrict);

        pointAccrual.HasIndex(x => new
            {
                x.UserId,
                x.EventType,
                x.ReferenceId
            })
            .IsUnique()
            .HasDatabaseName("ux_point_accruals_user_event_ref");

        pointAccrual.HasIndex(x => new { x.UserId, x.CreatedAtUtc });

        var focusSession = modelBuilder.Entity<FocusSession>();

        focusSession.ToTable("focus_sessions", table =>
        {
            table.HasCheckConstraint(
                "ck_focus_sessions_actual_duration",
                "\"ActualDurationSeconds\" >= 0");
        });

        focusSession.HasKey(x => x.Id);

        focusSession.Property(x => x.StartedAtUtc)
            .IsRequired();

        focusSession.Property(x => x.Status)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        focusSession.Property(x => x.ActualDurationSeconds)
            .HasDefaultValue(0)
            .IsRequired();

        focusSession.Property(x => x.CreatedAtUtc)
            .IsRequired();

        focusSession.HasOne<User>()
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        focusSession.HasOne<TaskItem>()
            .WithMany()
            .HasForeignKey(x => x.TaskId)
            .OnDelete(DeleteBehavior.SetNull);

        focusSession.HasOne<Goal>()
            .WithMany()
            .HasForeignKey(x => x.GoalId)
            .OnDelete(DeleteBehavior.SetNull);

        focusSession.HasIndex(x => new { x.UserId, x.Status, x.StartedAtUtc })
            .HasDatabaseName("ix_focus_sessions_user_status_started");

        focusSession.HasIndex(x => new { x.UserId, x.StartedAtUtc })
            .HasDatabaseName("ix_focus_sessions_user_started");

        focusSession.HasIndex(x => new { x.UserId, x.TaskId })
            .HasDatabaseName("ix_focus_sessions_user_task");

        focusSession.HasIndex(x => new { x.UserId, x.GoalId })
            .HasDatabaseName("ix_focus_sessions_user_goal");

        var memoryEntry = modelBuilder.Entity<MemoryEntry>();

        memoryEntry.ToTable("memory_entries");

        memoryEntry.HasKey(x => x.Id);

        memoryEntry.Property(x => x.Description)
            .HasMaxLength(2000)
            .IsRequired();

        memoryEntry.Property(x => x.EventDate)
            .IsRequired();

        memoryEntry.Property(x => x.Location)
            .HasMaxLength(250);

        memoryEntry.Property(x => x.CreatedAtUtc)
            .IsRequired();

        memoryEntry.HasOne<User>()
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        memoryEntry.HasIndex(x => new { x.UserId, x.EventDate })
            .HasDatabaseName("ix_memory_entries_user_event_date");

        var reminder = modelBuilder.Entity<Reminder>();

        reminder.ToTable("reminders");

        reminder.HasKey(x => x.Id);

        reminder.Property(x => x.ActivityType)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        reminder.Property(x => x.ActivityId)
            .IsRequired();

        reminder.Property(x => x.RemindAtUtc)
            .IsRequired();

        reminder.Property(x => x.IsEnabled)
            .HasDefaultValue(true)
            .IsRequired();

        reminder.Property(x => x.Message)
            .HasMaxLength(250);

        reminder.Property(x => x.CreatedAtUtc)
            .IsRequired();

        reminder.HasOne<User>()
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        reminder.HasIndex(x => new { x.UserId, x.IsEnabled, x.RemindAtUtc })
            .HasDatabaseName("ix_reminders_user_enabled_remind_at");

        reminder.HasIndex(x => new { x.UserId, x.ActivityType, x.ActivityId })
            .HasDatabaseName("ix_reminders_user_activity");

        var notification = modelBuilder.Entity<Notification>();

        notification.ToTable("notifications");

        notification.HasKey(x => x.Id);

        notification.Property(x => x.Source)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        notification.Property(x => x.Title)
            .HasMaxLength(150)
            .IsRequired();

        notification.Property(x => x.Message)
            .HasMaxLength(1000);

        notification.Property(x => x.ScheduledAtUtc)
            .IsRequired();

        notification.Property(x => x.DeliveryStatus)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        notification.Property(x => x.ErrorMessage)
            .HasMaxLength(500);

        notification.Property(x => x.CreatedAtUtc)
            .IsRequired();

        notification.HasOne<User>()
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        notification.HasOne<Reminder>()
            .WithMany()
            .HasForeignKey(x => x.ReminderId)
            .OnDelete(DeleteBehavior.SetNull);

        notification.HasIndex(x => new { x.UserId, x.DeliveryStatus, x.ScheduledAtUtc })
            .HasDatabaseName("ix_notifications_user_status_scheduled");

        notification.HasIndex(x => new { x.UserId, x.CreatedAtUtc })
            .HasDatabaseName("ix_notifications_user_created");

        var idempotencyRecord = modelBuilder.Entity<IdempotencyRecord>();

        idempotencyRecord.ToTable("idempotency_records");

        idempotencyRecord.HasKey(x => x.Id);

        idempotencyRecord.Property(x => x.Key)
            .HasMaxLength(128)
            .IsRequired();

        idempotencyRecord.Property(x => x.RequestMethod)
            .HasMaxLength(16)
            .IsRequired();

        idempotencyRecord.Property(x => x.RequestPath)
            .HasMaxLength(256)
            .IsRequired();

        idempotencyRecord.Property(x => x.RequestHash)
            .HasMaxLength(64)
            .IsRequired();

        idempotencyRecord.Property(x => x.ResponseStatusCode)
            .IsRequired();

        idempotencyRecord.Property(x => x.ResponseBody)
            .IsRequired();

        idempotencyRecord.Property(x => x.CreatedAtUtc)
            .IsRequired();

        idempotencyRecord.Property(x => x.ExpiresAtUtc)
            .IsRequired();

        idempotencyRecord.HasOne<User>()
            .WithMany()
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        idempotencyRecord.HasIndex(x => new { x.UserId, x.Key })
            .IsUnique()
            .HasDatabaseName("ux_idempotency_records_user_key");

        idempotencyRecord.HasIndex(x => x.ExpiresAtUtc)
            .HasDatabaseName("ix_idempotency_records_expires_at");
    }
}