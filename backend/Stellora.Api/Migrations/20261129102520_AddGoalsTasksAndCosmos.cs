using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

#pragma warning disable CA1814 // Prefer jagged arrays over multidimensional

namespace Stellora.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddGoalsTasksAndCosmos : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "constellations",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false),
                    CategoryId = table.Column<int>(type: "integer", nullable: false),
                    Code = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    Name = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    SortOrder = table.Column<int>(type: "integer", nullable: false),
                    StarCount = table.Column<int>(type: "integer", nullable: false),
                    StarCoordinates = table.Column<string>(type: "text", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_constellations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_constellations_categories_CategoryId",
                        column: x => x.CategoryId,
                        principalTable: "categories",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            migrationBuilder.CreateTable(
                name: "goals",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    CategoryId = table.Column<int>(type: "integer", nullable: false),
                    Title = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    Description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    DeadlineUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    Status = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    Progress = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                    CompletedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_goals", x => x.Id);
                    table.CheckConstraint("ck_goals_progress", "\"Progress\" BETWEEN 0 AND 100");
                    table.ForeignKey(
                        name: "FK_goals_categories_CategoryId",
                        column: x => x.CategoryId,
                        principalTable: "categories",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_goals_users_UserId",
                        column: x => x.UserId,
                        principalTable: "users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "personal_cosmos",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    ProgressData = table.Column<string>(type: "text", nullable: false, defaultValue: "{}"),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_personal_cosmos", x => x.Id);
                    table.ForeignKey(
                        name: "FK_personal_cosmos_users_UserId",
                        column: x => x.UserId,
                        principalTable: "users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "tasks",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    CategoryId = table.Column<int>(type: "integer", nullable: false),
                    GoalId = table.Column<Guid>(type: "uuid", nullable: true),
                    Title = table.Column<string>(type: "character varying(150)", maxLength: 150, nullable: false),
                    Description = table.Column<string>(type: "character varying(2000)", maxLength: 2000, nullable: true),
                    DeadlineUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    Status = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false),
                    Progress = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                    CompletedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    UpdatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_tasks", x => x.Id);
                    table.CheckConstraint("ck_tasks_progress", "\"Progress\" BETWEEN 0 AND 100");
                    table.ForeignKey(
                        name: "FK_tasks_categories_CategoryId",
                        column: x => x.CategoryId,
                        principalTable: "categories",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_tasks_goals_GoalId",
                        column: x => x.GoalId,
                        principalTable: "goals",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                    table.ForeignKey(
                        name: "FK_tasks_users_UserId",
                        column: x => x.UserId,
                        principalTable: "users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.CreateTable(
                name: "cosmos_constellations",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    CosmosId = table.Column<Guid>(type: "uuid", nullable: false),
                    ConstellationId = table.Column<int>(type: "integer", nullable: false),
                    ProgressValue = table.Column<int>(type: "integer", nullable: false, defaultValue: 0),
                    VisualState = table.Column<string>(type: "text", nullable: false, defaultValue: "{}"),
                    Status = table.Column<string>(type: "character varying(32)", maxLength: 32, nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_cosmos_constellations", x => x.Id);
                    table.ForeignKey(
                        name: "FK_cosmos_constellations_constellations_ConstellationId",
                        column: x => x.ConstellationId,
                        principalTable: "constellations",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_cosmos_constellations_personal_cosmos_CosmosId",
                        column: x => x.CosmosId,
                        principalTable: "personal_cosmos",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.InsertData(
                table: "constellations",
                columns: new[] { "Id", "CategoryId", "Code", "Name", "SortOrder", "StarCoordinates", "StarCount" },
                values: new object[,]
                {
                    { 1, 1, "health-1", "Фенікс Життя", 1, "[]", 5 },
                    { 2, 1, "health-2", "Джерело Сили", 2, "[]", 7 },
                    { 3, 2, "learning-1", "Компас Знань", 1, "[]", 5 },
                    { 4, 2, "learning-2", "Сузір'я Мудрості", 2, "[]", 8 },
                    { 5, 3, "work-1", "Полярна Зірка", 1, "[]", 5 },
                    { 6, 3, "work-2", "Корона Майстра", 2, "[]", 7 },
                    { 7, 4, "finance-1", "Золотий Стрілець", 1, "[]", 5 },
                    { 8, 4, "finance-2", "Терези Достатку", 2, "[]", 6 },
                    { 9, 5, "relationships-1", "Сузір'я Близнюків", 1, "[]", 5 },
                    { 10, 5, "relationships-2", "Міст Гармонії", 2, "[]", 6 },
                    { 11, 6, "self-dev-1", "Внутрішній Оріон", 1, "[]", 5 },
                    { 12, 6, "self-dev-2", "Сходження Ліри", 2, "[]", 8 },
                    { 13, 7, "leisure-1", "Тиха Гавань", 1, "[]", 5 },
                    { 14, 7, "leisure-2", "Зоряний Вітрильник", 2, "[]", 6 }
                });

            migrationBuilder.CreateIndex(
                name: "IX_constellations_CategoryId",
                table: "constellations",
                column: "CategoryId");

            migrationBuilder.CreateIndex(
                name: "ux_constellations_code",
                table: "constellations",
                column: "Code",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_cosmos_constellations_ConstellationId",
                table: "cosmos_constellations",
                column: "ConstellationId");

            migrationBuilder.CreateIndex(
                name: "ux_cosmos_constellations_cosmos_template",
                table: "cosmos_constellations",
                columns: new[] { "CosmosId", "ConstellationId" },
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_goals_CategoryId",
                table: "goals",
                column: "CategoryId");

            migrationBuilder.CreateIndex(
                name: "IX_goals_UserId_DeadlineUtc",
                table: "goals",
                columns: new[] { "UserId", "DeadlineUtc" });

            migrationBuilder.CreateIndex(
                name: "ux_personal_cosmos_user_id",
                table: "personal_cosmos",
                column: "UserId",
                unique: true);

            migrationBuilder.CreateIndex(
                name: "IX_tasks_CategoryId",
                table: "tasks",
                column: "CategoryId");

            migrationBuilder.CreateIndex(
                name: "IX_tasks_GoalId",
                table: "tasks",
                column: "GoalId");

            migrationBuilder.CreateIndex(
                name: "IX_tasks_UserId_DeadlineUtc",
                table: "tasks",
                columns: new[] { "UserId", "DeadlineUtc" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "cosmos_constellations");

            migrationBuilder.DropTable(
                name: "tasks");

            migrationBuilder.DropTable(
                name: "constellations");

            migrationBuilder.DropTable(
                name: "personal_cosmos");

            migrationBuilder.DropTable(
                name: "goals");
        }
    }
}
