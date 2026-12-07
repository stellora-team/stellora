using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Migrations;
using Stellora.Api.Data;
namespace Stellora.Api.Migrations;
[DbContext(typeof(AppDbContext))]
[Migration("20261207010000_AddSprint4")]
public sealed class AddSprint4 : Migration
{
    protected override void Up(MigrationBuilder migrationBuilder) => migrationBuilder.Sql("""
CREATE TABLE focus_sessions ("Id" uuid NOT NULL, "UserId" uuid NOT NULL, "TaskId" uuid, "GoalId" uuid, "CategoryId" integer, "StartedAtUtc" timestamp with time zone NOT NULL, "RunningSinceUtc" timestamp with time zone, "FinishedAtUtc" timestamp with time zone, "ElapsedSeconds" bigint NOT NULL, CONSTRAINT "PK_focus_sessions" PRIMARY KEY ("Id"), CONSTRAINT "FK_focus_sessions_users_UserId" FOREIGN KEY ("UserId") REFERENCES users ("Id") ON DELETE CASCADE);
CREATE INDEX "IX_focus_sessions_UserId" ON focus_sessions ("UserId");
CREATE UNIQUE INDEX "ux_focus_active" ON focus_sessions ("UserId") WHERE "FinishedAtUtc" IS NULL;
CREATE INDEX "IX_focus_sessions_UserId_FinishedAtUtc" ON focus_sessions ("UserId", "FinishedAtUtc");
CREATE TABLE memory_entries ("Id" uuid NOT NULL, "UserId" uuid NOT NULL, "Title" character varying(200) NOT NULL, "Content" character varying(4000) NOT NULL, "OccurredOn" date NOT NULL, CONSTRAINT "PK_memory_entries" PRIMARY KEY ("Id"), CONSTRAINT "FK_memory_entries_users_UserId" FOREIGN KEY ("UserId") REFERENCES users ("Id") ON DELETE CASCADE);
CREATE INDEX "IX_memory_entries_UserId" ON memory_entries ("UserId");
CREATE TABLE reminders ("Id" uuid NOT NULL, "UserId" uuid NOT NULL, "TaskId" uuid, "GoalId" uuid, "HabitId" uuid, "DueAtUtc" timestamp with time zone NOT NULL, "GeneratedAtUtc" timestamp with time zone, CONSTRAINT "PK_reminders" PRIMARY KEY ("Id"), CONSTRAINT "FK_reminders_users_UserId" FOREIGN KEY ("UserId") REFERENCES users ("Id") ON DELETE CASCADE);
CREATE INDEX "IX_reminders_UserId" ON reminders ("UserId");
CREATE INDEX "ix_reminders_pending" ON reminders ("DueAtUtc") WHERE "GeneratedAtUtc" IS NULL;
CREATE TABLE notifications ("TaskId" uuid, "GoalId" uuid, "HabitId" uuid, "Id" uuid NOT NULL, "UserId" uuid NOT NULL, "ReminderId" uuid NOT NULL, "CreatedAtUtc" timestamp with time zone NOT NULL, "ReadAtUtc" timestamp with time zone, CONSTRAINT "PK_notifications" PRIMARY KEY ("Id"), CONSTRAINT "FK_notifications_users_UserId" FOREIGN KEY ("UserId") REFERENCES users ("Id") ON DELETE CASCADE);
CREATE INDEX "IX_notifications_UserId" ON notifications ("UserId");
CREATE UNIQUE INDEX "ux_notifications_reminder" ON notifications ("ReminderId");
""");
    protected override void Down(MigrationBuilder migrationBuilder) => migrationBuilder.Sql("""
DELETE FROM point_accruals WHERE "EventType" = 'FocusCompleted';
DROP TABLE notifications;
DROP TABLE reminders;
DROP TABLE memory_entries;
DROP TABLE focus_sessions;
""");
}
