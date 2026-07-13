namespace LibraryManagementSystem.Api.Models;

public class Fine
{
    public int Id { get; set; }
    public int BorrowRecordId { get; set; }
    public BorrowRecord? BorrowRecord { get; set; }
    public decimal Amount { get; set; }
    public FineStatus Status { get; set; } = FineStatus.Unpaid;
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime? PaidAt { get; set; }
}
