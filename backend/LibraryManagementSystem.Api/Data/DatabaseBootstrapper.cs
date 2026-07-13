using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem.Api.Data;

public static class DatabaseBootstrapper
{
    public static async Task EnsureFeatureTablesAsync(ApplicationDbContext db)
    {
        const string sql = """
            CREATE TABLE IF NOT EXISTS `BorrowRequests` (
                `Id` int NOT NULL AUTO_INCREMENT,
                `BookId` int NOT NULL,
                `MemberId` int NOT NULL,
                `Status` int NOT NULL,
                `RequestedAt` datetime(6) NOT NULL,
                `ReviewedAt` datetime(6) NULL,
                `ReviewedByUserId` int NULL,
                `RejectionReason` varchar(500) CHARACTER SET utf8mb4 NULL,
                CONSTRAINT `PK_BorrowRequests` PRIMARY KEY (`Id`),
                CONSTRAINT `FK_BorrowRequests_Books_BookId`
                    FOREIGN KEY (`BookId`) REFERENCES `Books` (`Id`) ON DELETE RESTRICT,
                CONSTRAINT `FK_BorrowRequests_Users_MemberId`
                    FOREIGN KEY (`MemberId`) REFERENCES `Users` (`Id`) ON DELETE RESTRICT,
                CONSTRAINT `FK_BorrowRequests_Users_ReviewedByUserId`
                    FOREIGN KEY (`ReviewedByUserId`) REFERENCES `Users` (`Id`) ON DELETE SET NULL,
                INDEX `IX_BorrowRequests_BookId` (`BookId`),
                INDEX `IX_BorrowRequests_MemberId_BookId_Status` (`MemberId`, `BookId`, `Status`),
                INDEX `IX_BorrowRequests_ReviewedByUserId` (`ReviewedByUserId`)
            ) CHARACTER SET=utf8mb4;
            """;

        await db.Database.ExecuteSqlRawAsync(sql);
    }
}
