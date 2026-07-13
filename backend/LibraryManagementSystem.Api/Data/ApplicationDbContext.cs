using LibraryManagementSystem.Api.Models;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem.Api.Data;

public class ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Book> Books => Set<Book>();
    public DbSet<Category> Categories => Set<Category>();
    public DbSet<Author> Authors => Set<Author>();
    public DbSet<BorrowRecord> BorrowRecords => Set<BorrowRecord>();
    public DbSet<BorrowRequestEntity> BorrowRequests => Set<BorrowRequestEntity>();
    public DbSet<Fine> Fines => Set<Fine>();
    public DbSet<Notification> Notifications => Set<Notification>();
    public DbSet<PasswordResetToken> PasswordResetTokens => Set<PasswordResetToken>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>().HasIndex(x => x.Email).IsUnique();
        modelBuilder.Entity<Book>().HasIndex(x => x.Isbn).IsUnique();
        modelBuilder.Entity<Category>().HasIndex(x => x.Name).IsUnique();
        modelBuilder.Entity<Author>().HasIndex(x => x.Name).IsUnique();

        modelBuilder.Entity<Book>()
            .HasOne(x => x.Category)
            .WithMany(x => x.Books)
            .HasForeignKey(x => x.CategoryId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Book>()
            .HasOne(x => x.Author)
            .WithMany(x => x.Books)
            .HasForeignKey(x => x.AuthorId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<BorrowRecord>()
            .HasOne(x => x.Member)
            .WithMany(x => x.BorrowRecords)
            .HasForeignKey(x => x.MemberId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<BorrowRecord>()
            .HasOne(x => x.Book)
            .WithMany(x => x.BorrowRecords)
            .HasForeignKey(x => x.BookId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<BorrowRequestEntity>(entity =>
        {
            entity.HasIndex(x => new { x.MemberId, x.BookId, x.Status });
            entity.Property(x => x.RejectionReason).HasMaxLength(500);

            entity.HasOne(x => x.Book)
                .WithMany()
                .HasForeignKey(x => x.BookId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.Member)
                .WithMany()
                .HasForeignKey(x => x.MemberId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasOne(x => x.ReviewedByUser)
                .WithMany()
                .HasForeignKey(x => x.ReviewedByUserId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<Fine>()
            .HasOne(x => x.BorrowRecord)
            .WithOne(x => x.Fine)
            .HasForeignKey<Fine>(x => x.BorrowRecordId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Fine>().Property(x => x.Amount).HasPrecision(10, 2);
    }
}
