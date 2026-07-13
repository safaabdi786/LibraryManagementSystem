using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem.Api.Models;

public class Author
{
    public int Id { get; set; }

    [MaxLength(120)]
    public string Name { get; set; } = string.Empty;

    [MaxLength(1000)]
    public string? Biography { get; set; }

    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public ICollection<Book> Books { get; set; } = new List<Book>();
}
