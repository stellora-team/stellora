using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace Stellora.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddPointsLedgerAndConstellationTemplates : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "StarLines",
                table: "constellations",
                type: "text",
                nullable: false,
                defaultValue: "");

            migrationBuilder.CreateTable(
                name: "point_accruals",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "uuid", nullable: false),
                    UserId = table.Column<Guid>(type: "uuid", nullable: false),
                    CategoryId = table.Column<int>(type: "integer", nullable: true),
                    EventType = table.Column<string>(type: "character varying(50)", maxLength: 50, nullable: false),
                    ReferenceId = table.Column<Guid>(type: "uuid", nullable: false),
                    Points = table.Column<int>(type: "integer", nullable: false),
                    Description = table.Column<string>(type: "character varying(250)", maxLength: 250, nullable: true),
                    CreatedAtUtc = table.Column<DateTime>(type: "timestamp with time zone", nullable: false)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_point_accruals", x => x.Id);
                    table.CheckConstraint("ck_point_accruals_points", "\"Points\" > 0");
                    table.ForeignKey(
                        name: "FK_point_accruals_categories_CategoryId",
                        column: x => x.CategoryId,
                        principalTable: "categories",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_point_accruals_users_UserId",
                        column: x => x.UserId,
                        principalTable: "users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                });

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 1,
                columns: new[] { "StarCoordinates", "StarLines" },
                values: new object[] { "[{\"x\":0.20,\"y\":0.70},{\"x\":0.38,\"y\":0.48},{\"x\":0.52,\"y\":0.25},{\"x\":0.68,\"y\":0.48},{\"x\":0.82,\"y\":0.72}]", "[[0,1],[1,2],[2,3],[3,4],[1,3]]" });

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 2,
                columns: new[] { "StarCoordinates", "StarCount", "StarLines" },
                values: new object[] { "[{\"x\":0.25,\"y\":0.30},{\"x\":0.50,\"y\":0.18},{\"x\":0.75,\"y\":0.30},{\"x\":0.75,\"y\":0.65},{\"x\":0.50,\"y\":0.82},{\"x\":0.25,\"y\":0.65}]", 6, "[[0,1],[1,2],[2,3],[3,4],[4,5],[5,0],[1,4]]" });

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 3,
                columns: new[] { "StarCoordinates", "StarLines" },
                values: new object[] { "[{\"x\":0.50,\"y\":0.15},{\"x\":0.78,\"y\":0.50},{\"x\":0.50,\"y\":0.85},{\"x\":0.22,\"y\":0.50},{\"x\":0.50,\"y\":0.50}]", "[[0,1],[1,2],[2,3],[3,0],[0,4],[2,4]]" });

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 4,
                columns: new[] { "StarCoordinates", "StarCount", "StarLines" },
                values: new object[] { "[{\"x\":0.15,\"y\":0.60},{\"x\":0.30,\"y\":0.35},{\"x\":0.48,\"y\":0.25},{\"x\":0.65,\"y\":0.40},{\"x\":0.82,\"y\":0.28},{\"x\":0.72,\"y\":0.68},{\"x\":0.42,\"y\":0.72}]", 7, "[[0,1],[1,2],[2,3],[3,4],[3,5],[5,6],[6,1]]" });

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 5,
                columns: new[] { "StarCoordinates", "StarLines" },
                values: new object[] { "[{\"x\":0.50,\"y\":0.18},{\"x\":0.35,\"y\":0.45},{\"x\":0.65,\"y\":0.45},{\"x\":0.28,\"y\":0.78},{\"x\":0.72,\"y\":0.78}]", "[[0,1],[0,2],[1,2],[1,3],[2,4]]" });

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 6,
                columns: new[] { "StarCoordinates", "StarCount", "StarLines" },
                values: new object[] { "[{\"x\":0.18,\"y\":0.35},{\"x\":0.34,\"y\":0.55},{\"x\":0.50,\"y\":0.25},{\"x\":0.66,\"y\":0.55},{\"x\":0.82,\"y\":0.35},{\"x\":0.50,\"y\":0.78}]", 6, "[[0,1],[1,2],[2,3],[3,4],[1,5],[3,5]]" });

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 7,
                columns: new[] { "StarCoordinates", "StarLines" },
                values: new object[] { "[{\"x\":0.20,\"y\":0.75},{\"x\":0.45,\"y\":0.55},{\"x\":0.75,\"y\":0.25},{\"x\":0.55,\"y\":0.25},{\"x\":0.75,\"y\":0.45}]", "[[0,1],[1,2],[3,2],[4,2]]" });

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 8,
                columns: new[] { "StarCoordinates", "StarLines" },
                values: new object[] { "[{\"x\":0.50,\"y\":0.22},{\"x\":0.22,\"y\":0.42},{\"x\":0.78,\"y\":0.42},{\"x\":0.22,\"y\":0.72},{\"x\":0.78,\"y\":0.72},{\"x\":0.50,\"y\":0.82}]", "[[1,0],[0,2],[1,3],[2,4],[0,5]]" });

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 9,
                columns: new[] { "StarCoordinates", "StarCount", "StarLines" },
                values: new object[] { "[{\"x\":0.32,\"y\":0.25},{\"x\":0.68,\"y\":0.25},{\"x\":0.32,\"y\":0.55},{\"x\":0.68,\"y\":0.55},{\"x\":0.28,\"y\":0.82},{\"x\":0.72,\"y\":0.82}]", 6, "[[0,1],[0,2],[1,3],[2,3],[2,4],[3,5]]" });

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 10,
                columns: new[] { "StarCoordinates", "StarCount", "StarLines" },
                values: new object[] { "[{\"x\":0.15,\"y\":0.68},{\"x\":0.32,\"y\":0.42},{\"x\":0.50,\"y\":0.32},{\"x\":0.68,\"y\":0.42},{\"x\":0.85,\"y\":0.68}]", 5, "[[0,1],[1,2],[2,3],[3,4]]" });

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 11,
                columns: new[] { "StarCoordinates", "StarCount", "StarLines" },
                values: new object[] { "[{\"x\":0.30,\"y\":0.20},{\"x\":0.70,\"y\":0.22},{\"x\":0.42,\"y\":0.50},{\"x\":0.50,\"y\":0.48},{\"x\":0.58,\"y\":0.46},{\"x\":0.28,\"y\":0.80},{\"x\":0.72,\"y\":0.78}]", 7, "[[0,2],[1,4],[2,3],[3,4],[2,5],[4,6]]" });

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 12,
                columns: new[] { "StarCoordinates", "StarCount", "StarLines" },
                values: new object[] { "[{\"x\":0.50,\"y\":0.18},{\"x\":0.32,\"y\":0.42},{\"x\":0.68,\"y\":0.42},{\"x\":0.36,\"y\":0.76},{\"x\":0.64,\"y\":0.76}]", 5, "[[0,1],[0,2],[1,3],[2,4],[3,4]]" });

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 13,
                columns: new[] { "StarCoordinates", "StarLines" },
                values: new object[] { "[{\"x\":0.20,\"y\":0.45},{\"x\":0.38,\"y\":0.30},{\"x\":0.62,\"y\":0.30},{\"x\":0.80,\"y\":0.45},{\"x\":0.50,\"y\":0.75}]", "[[0,1],[1,2],[2,3],[3,4],[4,0]]" });

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 14,
                columns: new[] { "StarCoordinates", "StarLines" },
                values: new object[] { "[{\"x\":0.50,\"y\":0.18},{\"x\":0.50,\"y\":0.62},{\"x\":0.78,\"y\":0.58},{\"x\":0.22,\"y\":0.65},{\"x\":0.35,\"y\":0.80},{\"x\":0.68,\"y\":0.80}]", "[[0,1],[0,2],[1,2],[3,4],[4,5],[5,2]]" });

            migrationBuilder.CreateIndex(
                name: "IX_point_accruals_CategoryId",
                table: "point_accruals",
                column: "CategoryId");

            migrationBuilder.CreateIndex(
                name: "IX_point_accruals_UserId_CreatedAtUtc",
                table: "point_accruals",
                columns: new[] { "UserId", "CreatedAtUtc" });

            migrationBuilder.CreateIndex(
                name: "ux_point_accruals_user_event_ref",
                table: "point_accruals",
                columns: new[] { "UserId", "EventType", "ReferenceId" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "point_accruals");

            migrationBuilder.DropColumn(
                name: "StarLines",
                table: "constellations");

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 1,
                column: "StarCoordinates",
                value: "[]");

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 2,
                columns: new[] { "StarCoordinates", "StarCount" },
                values: new object[] { "[]", 7 });

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 3,
                column: "StarCoordinates",
                value: "[]");

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 4,
                columns: new[] { "StarCoordinates", "StarCount" },
                values: new object[] { "[]", 8 });

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 5,
                column: "StarCoordinates",
                value: "[]");

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 6,
                columns: new[] { "StarCoordinates", "StarCount" },
                values: new object[] { "[]", 7 });

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 7,
                column: "StarCoordinates",
                value: "[]");

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 8,
                column: "StarCoordinates",
                value: "[]");

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 9,
                columns: new[] { "StarCoordinates", "StarCount" },
                values: new object[] { "[]", 5 });

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 10,
                columns: new[] { "StarCoordinates", "StarCount" },
                values: new object[] { "[]", 6 });

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 11,
                columns: new[] { "StarCoordinates", "StarCount" },
                values: new object[] { "[]", 5 });

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 12,
                columns: new[] { "StarCoordinates", "StarCount" },
                values: new object[] { "[]", 8 });

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 13,
                column: "StarCoordinates",
                value: "[]");

            migrationBuilder.UpdateData(
                table: "constellations",
                keyColumn: "Id",
                keyValue: 14,
                column: "StarCoordinates",
                value: "[]");
        }
    }
}
