using LibraryManagementSystem.Api.Contracts;
using LibraryManagementSystem.Api.Data;
using LibraryManagementSystem.Api.Models;
using LibraryManagementSystem.Api.Services;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class BooksController(ApplicationDbContext db, FileStorageService fileStorage) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? search, [FromQuery] int? categoryId,
        [FromQuery] int page = 1, [FromQuery] int pageSize = 12)
    {
        page = Math.Max(1, page);
        pageSize = Math.Clamp(pageSize, 1, 100);
        var query = db.Books.Include(x => x.Author).Include(x => x.Category).AsQueryable();

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(x => x.Title.Contains(term) || x.Isbn.Contains(term) ||
                                     x.Author!.Name.Contains(term) || x.Category!.Name.Contains(term));
        }

        if (categoryId.HasValue) query = query.Where(x => x.CategoryId == categoryId.Value);
        var total = await query.CountAsync();
        var items = await query.OrderByDescending(x => x.CreatedAt)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(x => new
            {
                x.Id,
                x.Title,
                x.Isbn,
                x.Description,
                x.Publisher,
                x.PublicationYear,
                x.TotalCopies,
                x.AvailableCopies,
                x.CoverImageUrl,
                x.CategoryId,
                categoryName = x.Category!.Name,
                x.AuthorId,
                authorName = x.Author!.Name,
                x.CreatedAt,
                x.UpdatedAt
            }).ToListAsync();

        return Ok(new { items, total, page, pageSize, totalPages = (int)Math.Ceiling(total / (double)pageSize) });
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var book = await db.Books.Include(x => x.Author).Include(x => x.Category)
            .Where(x => x.Id == id)
            .Select(x => new
            {
                x.Id,
                x.Title,
                x.Isbn,
                x.Description,
                x.Publisher,
                x.PublicationYear,
                x.TotalCopies,
                x.AvailableCopies,
                x.CoverImageUrl,
                x.CategoryId,
                categoryName = x.Category!.Name,
                x.AuthorId,
                authorName = x.Author!.Name,
                borrowCount = x.BorrowRecords.Count,
                x.CreatedAt,
                x.UpdatedAt
            }).FirstOrDefaultAsync();
        return book is null ? NotFound(new { message = "Book not found." }) : Ok(book);
    }

    [HttpPost]
    [Authorize(Roles = Roles.Admin + "," + Roles.Librarian)]
    [RequestSizeLimit(6_000_000)]
    public async Task<IActionResult> Create([FromForm] BookUpsertRequest request)
    {
        var isbn = request.Isbn.Trim();
        if (await db.Books.AnyAsync(x => x.Isbn == isbn))
            return Conflict(new { message = "ISBN already exists." });
        if (!await db.Categories.AnyAsync(x => x.Id == request.CategoryId) ||
            !await db.Authors.AnyAsync(x => x.Id == request.AuthorId))
            return BadRequest(new { message = "Select a valid category and author." });

        string? cover;
        try { cover = await fileStorage.SaveBookCoverAsync(request.CoverImage); }
        catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }

        var book = new Book
        {
            Title = request.Title.Trim(),
            Isbn = isbn,
            Description = request.Description?.Trim(),
            Publisher = request.Publisher?.Trim(),
            PublicationYear = request.PublicationYear,
            TotalCopies = request.TotalCopies,
            AvailableCopies = request.TotalCopies,
            CategoryId = request.CategoryId,
            AuthorId = request.AuthorId,
            CoverImageUrl = cover
        };

        db.Books.Add(book);
        await db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = book.Id }, new { book.Id });
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = Roles.Admin + "," + Roles.Librarian)]
    [RequestSizeLimit(6_000_000)]
    public async Task<IActionResult> Update(int id, [FromForm] BookUpsertRequest request)
    {
        var book = await db.Books.FindAsync(id);
        if (book is null) return NotFound(new { message = "Book not found." });
        var isbn = request.Isbn.Trim();
        if (await db.Books.AnyAsync(x => x.Isbn == isbn && x.Id != id))
            return Conflict(new { message = "ISBN already exists." });

        var currentlyBorrowed = book.TotalCopies - book.AvailableCopies;
        if (request.TotalCopies < currentlyBorrowed)
            return BadRequest(new { message = $"Total copies cannot be below {currentlyBorrowed} currently borrowed copies." });

        if (request.CoverImage is not null)
        {
            try
            {
                var newCover = await fileStorage.SaveBookCoverAsync(request.CoverImage);
                fileStorage.DeleteIfLocal(book.CoverImageUrl);
                book.CoverImageUrl = newCover;
            }
            catch (InvalidOperationException ex) { return BadRequest(new { message = ex.Message }); }
        }

        book.Title = request.Title.Trim();
        book.Isbn = isbn;
        book.Description = request.Description?.Trim();
        book.Publisher = request.Publisher?.Trim();
        book.PublicationYear = request.PublicationYear;
        book.AvailableCopies = request.TotalCopies - currentlyBorrowed;
        book.TotalCopies = request.TotalCopies;
        book.CategoryId = request.CategoryId;
        book.AuthorId = request.AuthorId;
        book.UpdatedAt = DateTime.UtcNow;
        await db.SaveChangesAsync();
        return Ok(new { message = "Book updated successfully." });
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Delete(int id)
    {
        var book = await db.Books.Include(x => x.BorrowRecords).FirstOrDefaultAsync(x => x.Id == id);
        if (book is null) return NotFound(new { message = "Book not found." });
        if (book.BorrowRecords.Count > 0)
            return BadRequest(new { message = "A book with borrow history cannot be deleted." });
        fileStorage.DeleteIfLocal(book.CoverImageUrl);
        db.Books.Remove(book);
        await db.SaveChangesAsync();
        return NoContent();
    }
}
