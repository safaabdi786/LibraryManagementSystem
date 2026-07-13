namespace LibraryManagementSystem.Api.Models;

public class BorrowRecord
{
    public int Id { get; set; }
    public int BookId { get; set; }
    public Book? Book { get; set; }
    public int MemberId { get; set; }
    public User? Member { get; set; }
    public DateTime BorrowedAt { get; set; } = DateTime.UtcNow;
    public DateTime DueAt { get; set; }
    public DateTime? ReturnedAt { get; set; }
    public int RenewalCount { get; set; }
    public BorrowStatus Status { get; set; } = BorrowStatus.Borrowed;
    public Fine? Fine { get; set; }
}
