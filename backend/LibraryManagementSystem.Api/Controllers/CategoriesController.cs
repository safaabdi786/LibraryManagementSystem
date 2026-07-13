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
public class CategoriesController(ApplicationDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll() => Ok(await db.Categories
        .OrderBy(x => x.Name)
        .Select(x => new { x.Id, x.Name, x.Description, bookCount = x.Books.Count })
        .ToListAsync());

    [HttpPost]
    [Authorize(Roles = Roles.Admin + "," + Roles.Librarian)]
    public async Task<IActionResult> Create(CategoryRequest request)
    {
        var name = request.Name.Trim();
        if (await db.Categories.AnyAsync(x => x.Name == name))
            return Conflict(new { message = "Category already exists." });

        var category = new Category { Name = name, Description = request.Description?.Trim() };
        db.Categories.Add(category);
        await db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetAll), new { category.Id }, category);
    }

    [HttpPut("{id:int}")]
    [Authorize(Roles = Roles.Admin + "," + Roles.Librarian)]
    public async Task<IActionResult> Update(int id, CategoryRequest request)
    {
        var category = await db.Categories.FindAsync(id);
        if (category is null) return NotFound(new { message = "Category not found." });
        var name = request.Name.Trim();
        if (await db.Categories.AnyAsync(x => x.Name == name && x.Id != id))
            return Conflict(new { message = "Category already exists." });

        category.Name = name;
        category.Description = request.Description?.Trim();
        await db.SaveChangesAsync();
        return Ok(category);
    }

    [HttpDelete("{id:int}")]
    [Authorize(Roles = Roles.Admin)]
    public async Task<IActionResult> Delete(int id)
    {
        var category = await db.Categories.Include(x => x.Books).FirstOrDefaultAsync(x => x.Id == id);
        if (category is null) return NotFound(new { message = "Category not found." });
        if (category.Books.Count > 0) return BadRequest(new { message = "Cannot delete a category that has books." });
        db.Categories.Remove(category);
        await db.SaveChangesAsync();
        return NoContent();
    }
}
