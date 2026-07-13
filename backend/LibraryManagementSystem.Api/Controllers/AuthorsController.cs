using LibraryManagementSystem.Api.Contracts;
using LibraryManagementSystem.Api.Data;
using LibraryManagementSystem.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;

namespace LibraryManagementSystem.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize]
public class AuthorsController(ApplicationDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll() => Ok(await db.Authors
        .OrderBy(x => x.Name)
        .Select(x => new { x.Id, x.Name, x.Biography, bookCount = x.Books.Count })
        .ToListAsync());

    [HttpPost]
    [Authorize(Roles = Roles.Admin + "," + Roles.Librarian)]
    public async Task<IActionResult> Create(AuthorRequest request)
    {
        var name = request.Name.Trim();
        if (await db.Authors.AnyAsync(x => x.Name == name))
            return Conflict(new { message = "Author already exists." });

        var author = new Author { Name = name, Biography = request.Biography?.Trim() };
        db.Authors.Add(author);
        await db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetAll), new { author.Id }, author);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = Roles.Admin + "," + Roles.Librarian)]
    public async Task<IActionResult> Update(int id, AuthorRequest request)
    {
        var author = await db.Authors.FindAsync(id);
        if (author is null) return NotFound(new { message = "Author not found." });
        var name = request.Name.Trim();
        if (await db.Authors.AnyAsync(x => x.Name == name && x.Id != id))
            return Conflict(new { message = "Author already exists." });

        author.Name = name;
        author.Biography = request.Biography?.Trim();
        await db.SaveChangesAsync();
        return Ok(author);
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Delete(int id)
    {
        var author = await db.Authors.Include(x => x.Books).FirstOrDefaultAsync(x => x.Id == id);
        if (author is null) return NotFound(new { message = "Author not found." });
        if (author.Books.Count > 0) return BadRequest(new { message = "Cannot delete an author that has books." });
        db.Authors.Remove(author);
        await db.SaveChangesAsync();
        return NoContent();
    }
}
