using Microsoft.EntityFrameworkCore;
using Stellora.Api.Models;

namespace Stellora.Api.Data;

public sealed class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public DbSet<FocusSession> FocusSessions => Set<FocusSession>();
    public DbSet<MemoryEntry> Memories => Set<MemoryEntry>();
    public DbSet<Reminder> Reminders => Set<Reminder>();
    public DbSet<Notification> Notifications => Set<Notification>();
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

        user.Property(x => x.GoogleSubject).HasMaxLength(255);
        user.HasIndex(x => x.GoogleSubject).IsUnique().HasDatabaseName("ux_users_google_subject");
        user.Property(x => x.PasswordResetHash).HasMaxLength(64);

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
                SortOrder = 60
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
                SortOrder = 40
            },
            new Category
            {
                Id = 7,
                Code = "hobby",
                Name = "Хобі",
                SortOrder = 80
            },
            new Category
            {
                Id = 8,
                Code = "home",
                Name = "Побут",
                SortOrder = 70
            },
            new Category
            {
                Id = 9,
                Code = "harmony",
                Name = "Гармонія",
                SortOrder = 90
            }
        );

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
                Name = "Здоров’я",
                SortOrder = 1,
                StarCount = 30,
                StarCoordinates = "[{\"x\":0.5509,\"y\":0.1779},{\"x\":0.5041,\"y\":0.284},{\"x\":0.6664,\"y\":0.2091},{\"x\":0.5009,\"y\":0.3683},{\"x\":0.3886,\"y\":0.2403},{\"x\":0.8443,\"y\":0.181},{\"x\":0.4042,\"y\":0.2777},{\"x\":0.5977,\"y\":0.2777},{\"x\":0.8443,\"y\":0.2715},{\"x\":0.2544,\"y\":0.2965},{\"x\":0.7475,\"y\":0.2996},{\"x\":0.1264,\"y\":0.2216},{\"x\":0.167,\"y\":0.4432},{\"x\":0.8318,\"y\":0.4432},{\"x\":0.2044,\"y\":0.6086},{\"x\":0.7943,\"y\":0.6086},{\"x\":0.3355,\"y\":0.7615},{\"x\":0.6664,\"y\":0.7615},{\"x\":0.9129,\"y\":0.774},{\"x\":0.5009,\"y\":0.8864},{\"x\":0.4292,\"y\":0.4151},{\"x\":0.3792,\"y\":0.6492},{\"x\":0.4885,\"y\":0.7178},{\"x\":0.3324,\"y\":0.5274},{\"x\":0.5415,\"y\":0.4993},{\"x\":0.2918,\"y\":0.5805},{\"x\":0.5758,\"y\":0.5805},{\"x\":0.0452,\"y\":0.5836},{\"x\":0.9566,\"y\":0.5805},{\"x\":0.0983,\"y\":0.8302}]",
                StarLines = "[[0,1],[0,2],[1,3],[1,4],[2,5],[3,6],[3,7],[5,8],[6,9],[7,10],[9,11],[9,12],[10,13],[12,14],[13,15],[14,16],[15,17],[15,18],[16,19],[17,19],[20,21],[20,22],[21,23],[22,24],[23,25],[24,26],[25,27],[26,28],[27,29]]"
            },
            new Constellation
            {
                Id = 3,
                CategoryId = 2,
                Code = "study-1",
                Name = "Навчання",
                SortOrder = 1,
                StarCount = 30,
                StarCoordinates = "[{\"x\":0.7341,\"y\":0.0636},{\"x\":0.8223,\"y\":0.2477},{\"x\":0.5059,\"y\":0.1336},{\"x\":0.6071,\"y\":0.2892},{\"x\":0.397,\"y\":0.1647},{\"x\":0.6149,\"y\":0.1647},{\"x\":0.5059,\"y\":0.1984},{\"x\":0.1921,\"y\":0.2347},{\"x\":0.5526,\"y\":0.3022},{\"x\":0.4593,\"y\":0.3022},{\"x\":0.5059,\"y\":0.3618},{\"x\":0.6174,\"y\":0.367},{\"x\":0.3944,\"y\":0.367},{\"x\":0.5059,\"y\":0.52},{\"x\":0.6486,\"y\":0.52},{\"x\":0.3633,\"y\":0.52},{\"x\":0.5059,\"y\":0.7093},{\"x\":0.6071,\"y\":0.6626},{\"x\":0.4048,\"y\":0.6626},{\"x\":0.5059,\"y\":0.7508},{\"x\":0.5059,\"y\":0.8856},{\"x\":0.6927,\"y\":0.7093},{\"x\":0.3192,\"y\":0.7093},{\"x\":0.5059,\"y\":0.9557},{\"x\":0.6927,\"y\":0.839},{\"x\":0.3192,\"y\":0.839},{\"x\":0.8794,\"y\":0.7352},{\"x\":0.1351,\"y\":0.7352},{\"x\":0.8923,\"y\":0.8649},{\"x\":0.1195,\"y\":0.8649}]",
                StarLines = "[[0,1],[0,2],[1,3],[2,4],[2,5],[3,5],[4,6],[4,7],[5,6],[6,8],[6,9],[8,10],[8,11],[9,10],[9,12],[10,13],[11,14],[12,15],[13,16],[14,17],[15,18],[16,17],[16,18],[16,19],[19,20],[19,21],[19,22],[20,23],[20,24],[20,25],[21,26],[22,27],[24,28],[25,29],[26,28],[27,29]]"
            },
            new Constellation
            {
                Id = 5,
                CategoryId = 3,
                Code = "work-1",
                Name = "Робота",
                SortOrder = 1,
                StarCount = 30,
                StarCoordinates = "[{\"x\":0.7552,\"y\":0.0683},{\"x\":0.8415,\"y\":0.1712},{\"x\":0.5193,\"y\":0.0982},{\"x\":0.9312,\"y\":0.3174},{\"x\":0.589,\"y\":0.231},{\"x\":0.4462,\"y\":0.231},{\"x\":0.5193,\"y\":0.3772},{\"x\":0.8116,\"y\":0.4935},{\"x\":0.609,\"y\":0.437},{\"x\":0.2867,\"y\":0.251},{\"x\":0.4263,\"y\":0.437},{\"x\":0.5924,\"y\":0.6264},{\"x\":0.2236,\"y\":0.1912},{\"x\":0.2236,\"y\":0.3141},{\"x\":0.4429,\"y\":0.6264},{\"x\":0.0907,\"y\":0.5533},{\"x\":0.6754,\"y\":0.7294},{\"x\":0.1605,\"y\":0.251},{\"x\":0.3598,\"y\":0.7294},{\"x\":0.5591,\"y\":0.6729},{\"x\":0.9445,\"y\":0.6264},{\"x\":0.4761,\"y\":0.6729},{\"x\":0.5558,\"y\":0.7593},{\"x\":0.4794,\"y\":0.7593},{\"x\":0.5193,\"y\":0.8623},{\"x\":0.5193,\"y\":0.932},{\"x\":0.6588,\"y\":0.8689},{\"x\":0.3764,\"y\":0.8689},{\"x\":0.7552,\"y\":0.8789},{\"x\":0.2801,\"y\":0.8789}]",
                StarLines = "[[0,1],[0,2],[1,3],[2,4],[2,5],[2,6],[3,7],[4,6],[4,8],[5,6],[5,9],[5,10],[7,8],[8,11],[9,12],[9,13],[10,14],[10,15],[11,16],[12,17],[13,17],[14,18],[16,19],[16,20],[18,21],[19,21],[19,22],[21,23],[22,23],[22,24],[23,24],[24,25],[25,26],[25,27],[26,28],[27,29]]"
            },
            new Constellation
            {
                Id = 7,
                CategoryId = 4,
                Code = "finance-1",
                Name = "Фінанси",
                SortOrder = 1,
                StarCount = 30,
                StarCoordinates = "[{\"x\":0.1171,\"y\":0.0737},{\"x\":0.1447,\"y\":0.4982},{\"x\":0.1724,\"y\":0.3636},{\"x\":0.1724,\"y\":0.6363},{\"x\":0.2483,\"y\":0.2497},{\"x\":0.2483,\"y\":0.7502},{\"x\":0.3622,\"y\":0.1738},{\"x\":0.3622,\"y\":0.8261},{\"x\":0.5002,\"y\":0.1462},{\"x\":0.5002,\"y\":0.8537},{\"x\":0.6348,\"y\":0.1738},{\"x\":0.6348,\"y\":0.8261},{\"x\":0.7487,\"y\":0.2497},{\"x\":0.7487,\"y\":0.7502},{\"x\":0.8247,\"y\":0.3636},{\"x\":0.8247,\"y\":0.6363},{\"x\":0.9109,\"y\":0.9296},{\"x\":0.8523,\"y\":0.4982},{\"x\":0.5002,\"y\":0.2394},{\"x\":0.6107,\"y\":0.3636},{\"x\":0.5106,\"y\":0.3222},{\"x\":0.4243,\"y\":0.3981},{\"x\":0.514,\"y\":0.4879},{\"x\":0.6003,\"y\":0.5845},{\"x\":0.659,\"y\":0.4879},{\"x\":0.3415,\"y\":0.4879},{\"x\":0.5071,\"y\":0.6708},{\"x\":0.3863,\"y\":0.619},{\"x\":0.3415,\"y\":0.5396},{\"x\":0.659,\"y\":0.5396}]",
                StarLines = "[[0,1],[1,2],[1,3],[2,4],[3,5],[4,6],[5,7],[6,8],[7,9],[8,10],[9,11],[10,12],[11,13],[12,14],[13,15],[13,16],[14,17],[15,17],[18,19],[19,20],[20,21],[21,22],[22,23],[22,24],[22,25],[23,26],[26,27],[28,29]]"
            },
            new Constellation
            {
                Id = 9,
                CategoryId = 5,
                Code = "relations-1",
                Name = "Стосунки",
                SortOrder = 1,
                StarCount = 30,
                StarCoordinates = "[{\"x\":0.4074,\"y\":0.2552},{\"x\":0.4626,\"y\":0.2912},{\"x\":0.2658,\"y\":0.3464},{\"x\":0.501,\"y\":0.368},{\"x\":0.2442,\"y\":0.4761},{\"x\":0.5394,\"y\":0.2912},{\"x\":0.6235,\"y\":0.344},{\"x\":0.3786,\"y\":0.344},{\"x\":0.3042,\"y\":0.6369},{\"x\":0.5946,\"y\":0.2552},{\"x\":0.6547,\"y\":0.5673},{\"x\":0.3474,\"y\":0.5673},{\"x\":0.3906,\"y\":0.6345},{\"x\":0.4074,\"y\":0.7281},{\"x\":0.7363,\"y\":0.3464},{\"x\":0.5946,\"y\":0.7281},{\"x\":0.285,\"y\":0.6393},{\"x\":0.501,\"y\":0.7905},{\"x\":0.7579,\"y\":0.4761},{\"x\":0.6139,\"y\":0.6345},{\"x\":0.6979,\"y\":0.6369},{\"x\":0.2082,\"y\":0.7113},{\"x\":0.4458,\"y\":0.8313},{\"x\":0.5562,\"y\":0.8313},{\"x\":0.7171,\"y\":0.6393},{\"x\":0.0522,\"y\":0.6897},{\"x\":0.1602,\"y\":0.8337},{\"x\":0.8419,\"y\":0.8337},{\"x\":0.7939,\"y\":0.7113},{\"x\":0.9499,\"y\":0.6897}]",
                StarLines = "[[0,1],[0,2],[1,3],[2,4],[3,5],[3,6],[3,7],[4,8],[5,9],[6,10],[7,11],[8,12],[8,13],[9,14],[10,15],[11,13],[12,13],[12,16],[13,17],[14,18],[15,17],[15,19],[15,20],[16,21],[17,22],[17,23],[18,20],[19,24],[21,25],[22,26],[23,27],[24,28],[25,26],[27,29],[28,29]]"
            },
            new Constellation
            {
                Id = 11,
                CategoryId = 6,
                Code = "growth-1",
                Name = "Саморозвиток",
                SortOrder = 1,
                StarCount = 30,
                StarCoordinates = "[{\"x\":0.5017,\"y\":0.0655},{\"x\":0.5387,\"y\":0.1198},{\"x\":0.4622,\"y\":0.1198},{\"x\":0.4992,\"y\":0.1913},{\"x\":0.588,\"y\":0.2234},{\"x\":0.4992,\"y\":0.3048},{\"x\":0.593,\"y\":0.3344},{\"x\":0.4079,\"y\":0.3344},{\"x\":0.4992,\"y\":0.4134},{\"x\":0.7139,\"y\":0.2555},{\"x\":0.6349,\"y\":0.5071},{\"x\":0.7805,\"y\":0.4109},{\"x\":0.287,\"y\":0.2555},{\"x\":0.3685,\"y\":0.5096},{\"x\":0.2204,\"y\":0.4134},{\"x\":0.4992,\"y\":0.5195},{\"x\":0.8742,\"y\":0.1716},{\"x\":0.82,\"y\":0.5713},{\"x\":0.9211,\"y\":0.4553},{\"x\":0.9532,\"y\":0.2999},{\"x\":0.1267,\"y\":0.1741},{\"x\":0.1809,\"y\":0.5713},{\"x\":0.0798,\"y\":0.4553},{\"x\":0.0477,\"y\":0.2999},{\"x\":0.4992,\"y\":0.6256},{\"x\":0.7287,\"y\":0.48},{\"x\":0.2722,\"y\":0.48},{\"x\":0.5683,\"y\":0.7588},{\"x\":0.4351,\"y\":0.7588},{\"x\":0.5017,\"y\":0.9315}]",
                StarLines = "[[0,1],[0,2],[1,3],[2,3],[3,4],[3,5],[5,6],[5,7],[5,8],[6,9],[6,10],[6,11],[7,12],[7,13],[7,14],[8,15],[9,16],[10,15],[10,17],[11,18],[11,19],[12,20],[13,15],[13,21],[14,22],[14,23],[15,24],[16,19],[17,25],[18,25],[20,23],[21,26],[22,26],[24,27],[24,28],[24,29],[27,29],[28,29]]"
            },
            new Constellation
            {
                Id = 13,
                CategoryId = 7,
                Code = "hobby-1",
                Name = "Хобі",
                SortOrder = 1,
                StarCount = 30,
                StarCoordinates = "[{\"x\":0.4878,\"y\":0.2289},{\"x\":0.6922,\"y\":0.2774},{\"x\":0.2188,\"y\":0.3312},{\"x\":0.8348,\"y\":0.4038},{\"x\":0.1327,\"y\":0.5194},{\"x\":0.8778,\"y\":0.5221},{\"x\":0.2834,\"y\":0.4468},{\"x\":0.2565,\"y\":0.74},{\"x\":0.7352,\"y\":0.463},{\"x\":0.7783,\"y\":0.662},{\"x\":0.3856,\"y\":0.3607},{\"x\":0.286,\"y\":0.7965},{\"x\":0.4152,\"y\":0.7239},{\"x\":0.4447,\"y\":0.8368},{\"x\":0.6465,\"y\":0.3688},{\"x\":0.7137,\"y\":0.6808},{\"x\":0.6169,\"y\":0.7239},{\"x\":0.5174,\"y\":0.3338},{\"x\":0.0789,\"y\":0.8853},{\"x\":0.633,\"y\":0.8261},{\"x\":0.8697,\"y\":0.3419},{\"x\":0.8375,\"y\":0.0864},{\"x\":0.7164,\"y\":0.1402},{\"x\":0.9558,\"y\":0.1402},{\"x\":0.7944,\"y\":0.2424},{\"x\":0.8778,\"y\":0.2424},{\"x\":0.1892,\"y\":0.0568},{\"x\":0.087,\"y\":0.0837},{\"x\":0.1677,\"y\":0.2316},{\"x\":0.0682,\"y\":0.2047}]",
                StarLines = "[[0,1],[0,2],[1,3],[2,4],[3,5],[4,6],[4,7],[5,8],[5,9],[6,10],[7,11],[7,12],[7,13],[8,14],[9,15],[9,16],[10,17],[11,18],[12,13],[12,16],[13,16],[14,17],[15,19],[15,20],[21,22],[21,23],[21,24],[21,25],[22,24],[23,25],[24,25],[26,27],[26,28],[27,29],[28,29]]"
            },
            new Constellation
            {
                Id = 15,
                CategoryId = 8,
                Code = "home-1",
                Name = "Побут",
                SortOrder = 1,
                StarCount = 30,
                StarCoordinates = "[{\"x\":0.2398,\"y\":0.0938},{\"x\":0.1163,\"y\":0.157},{\"x\":0.3489,\"y\":0.203},{\"x\":0.504,\"y\":0.3293},{\"x\":0.6418,\"y\":0.358},{\"x\":0.504,\"y\":0.5074},{\"x\":0.2254,\"y\":0.559},{\"x\":0.7825,\"y\":0.559},{\"x\":0.6591,\"y\":0.2432},{\"x\":0.3719,\"y\":0.6854},{\"x\":0.6361,\"y\":0.6854},{\"x\":0.2714,\"y\":0.5619},{\"x\":0.7366,\"y\":0.5619},{\"x\":0.6131,\"y\":0.1829},{\"x\":0.504,\"y\":0.6998},{\"x\":0.2714,\"y\":0.8692},{\"x\":0.7366,\"y\":0.8721},{\"x\":0.6734,\"y\":0.1312},{\"x\":0.458,\"y\":0.8692},{\"x\":0.5499,\"y\":0.8692},{\"x\":0.1307,\"y\":0.8778},{\"x\":0.3949,\"y\":0.8003},{\"x\":0.771,\"y\":0.8376},{\"x\":0.1307,\"y\":0.7687},{\"x\":0.8141,\"y\":0.7888},{\"x\":0.2082,\"y\":0.6854},{\"x\":0.0531,\"y\":0.6854},{\"x\":0.8773,\"y\":0.7802},{\"x\":0.1307,\"y\":0.5906},{\"x\":0.9405,\"y\":0.7888}]",
                StarLines = "[[0,1],[0,2],[2,3],[3,4],[3,5],[3,6],[3,7],[4,8],[5,9],[5,10],[6,11],[7,12],[8,13],[9,14],[10,14],[11,12],[11,15],[12,16],[13,17],[14,18],[14,19],[15,18],[15,20],[15,21],[16,19],[16,22],[18,19],[18,21],[20,23],[22,24],[23,25],[23,26],[24,27],[25,28],[26,28],[27,29]]"
            },
            new Constellation
            {
                Id = 16,
                CategoryId = 9,
                Code = "harmony-1",
                Name = "Гармонія",
                SortOrder = 1,
                StarCount = 30,
                StarCoordinates = "[{\"x\":0.5987,\"y\":0.1243},{\"x\":0.7219,\"y\":0.2627},{\"x\":0.4352,\"y\":0.2325},{\"x\":0.395,\"y\":0.1595},{\"x\":0.7748,\"y\":0.2325},{\"x\":0.82,\"y\":0.3431},{\"x\":0.3472,\"y\":0.4588},{\"x\":0.6918,\"y\":0.4714},{\"x\":0.2415,\"y\":0.3205},{\"x\":0.8502,\"y\":0.2274},{\"x\":0.82,\"y\":0.5997},{\"x\":0.405,\"y\":0.6399},{\"x\":0.9483,\"y\":0.4714},{\"x\":0.0831,\"y\":0.4287},{\"x\":0.2497,\"y\":0.6118},{\"x\":0.903,\"y\":0.2601},{\"x\":0.7773,\"y\":0.7933},{\"x\":0.5685,\"y\":0.7632},{\"x\":0.3044,\"y\":0.6575},{\"x\":0.8326,\"y\":0.8537},{\"x\":0.6716,\"y\":0.7632},{\"x\":0.5434,\"y\":0.7858},{\"x\":0.405,\"y\":0.7405},{\"x\":0.2441,\"y\":0.6248},{\"x\":0.815,\"y\":0.9015},{\"x\":0.4629,\"y\":0.8336},{\"x\":0.1585,\"y\":0.6299},{\"x\":0.654,\"y\":0.9015},{\"x\":0.4729,\"y\":0.8889},{\"x\":0.0982,\"y\":0.6651}]",
                StarLines = "[[0,1],[0,2],[0,3],[1,4],[1,5],[2,6],[2,7],[3,8],[4,9],[5,10],[6,11],[7,12],[8,13],[8,14],[9,15],[10,16],[11,17],[14,18],[16,19],[16,20],[17,21],[17,22],[18,22],[18,23],[19,24],[20,21],[21,25],[23,26],[24,27],[25,28],[26,29],[27,28]]"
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
        focusSession.ToTable("focus_sessions");
        focusSession.HasKey(x => x.Id);
        focusSession.HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        focusSession.HasIndex(x => x.UserId);
        focusSession.HasIndex(x => x.UserId, "ux_focus_active").HasDatabaseName("ux_focus_active").IsUnique().HasFilter("\"FinishedAtUtc\" IS NULL");
        focusSession.HasIndex(x => new { x.UserId, x.FinishedAtUtc });
        var memoryEntry = modelBuilder.Entity<MemoryEntry>();
        memoryEntry.ToTable("memory_entries");
        memoryEntry.HasKey(x => x.Id);
        memoryEntry.HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        memoryEntry.HasIndex(x => x.UserId);
        memoryEntry.Property(x => x.Title).HasMaxLength(200).IsRequired();
        memoryEntry.Property(x => x.Content).HasMaxLength(4000).IsRequired();
        var reminder = modelBuilder.Entity<Reminder>();
        reminder.ToTable("reminders");
        reminder.HasKey(x => x.Id);
        reminder.HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        reminder.HasIndex(x => x.UserId);
        reminder.HasIndex(x => x.DueAtUtc, "ix_reminders_pending").HasDatabaseName("ix_reminders_pending").HasFilter("\"GeneratedAtUtc\" IS NULL");
        var notification = modelBuilder.Entity<Notification>();
        notification.ToTable("notifications");
        notification.HasKey(x => x.Id);
        notification.HasOne<User>().WithMany().HasForeignKey(x => x.UserId).OnDelete(DeleteBehavior.Cascade);
        notification.HasIndex(x => x.UserId);
        notification.HasIndex(x => x.ReminderId, "ux_notifications_reminder").HasDatabaseName("ux_notifications_reminder").IsUnique();
    }
}