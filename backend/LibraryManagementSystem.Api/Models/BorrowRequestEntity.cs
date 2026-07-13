using System.ComponentModel.DataAnnotations;
using System.ComponentModel.DataAnnotations.Schema;

namespace LibraryManagementSystem.Api.Models;

[Table("BorrowRequests")]
public class BorrowRequestEntity
{
    public int Id { get; set; }

    public int BookId { get; set; }
    public Book? Book { get; set; }

    public int MemberId { get; set; }
    public User? Member { get; set; }

    public BorrowRequestStatus Status { get; set; } = BorrowRequestStatus.Pending;
    public DateTime RequestedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ReviewedAt { get; set; }

    public int? ReviewedByUserId { get; set; }
    public User? ReviewedByUser { get; set; }

    [MaxLength(500)]
    public string? RejectionReason { get; set; }
}
