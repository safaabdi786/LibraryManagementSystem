using LibraryManagementSystem.Api.Contracts;
using LibraryManagementSystem.Api.Data;
using LibraryManagementSystem.Api.Models;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using BC = BCrypt.Net.BCrypt;

namespace LibraryManagementSystem.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
[Authorize(Roles = Roles.Admin + "," + Roles.Librarian)]
public class MembersController(ApplicationDbContext db) : ControllerBase
{
    [HttpGet]
    public async Task<IActionResult> GetAll([FromQuery] string? search)
    {
        var query = db.Users.Where(x => x.Role == Roles.Member).AsQueryable();
        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = search.Trim();
            query = query.Where(x => x.FullName.Contains(term) || x.Email.Contains(term) || (x.Phone ?? "").Contains(term));
        }

        return Ok(await query.OrderByDescending(x => x.CreatedAt).Select(x => new
        {
            x.Id,
            x.FullName,
            x.Email,
            x.Phone,
            x.Address,
            x.IsActive,
            x.CreatedAt,
            activeBorrows = x.BorrowRecords.Count(b => b.ReturnedAt == null),
            totalBorrows = x.BorrowRecords.Count
        }).ToListAsync());
    }

    [HttpGet("{id:int}")]
    public async Task<IActionResult> GetById(int id)
    {
        var member = await db.Users.Where(x => x.Id == id && x.Role == Roles.Member)
            .Select(x => new
            {
                x.Id,
                x.FullName,
                x.Email,
                x.Phone,
                x.Address,
                x.IsActive,
                x.CreatedAt,
                borrows = x.BorrowRecords.OrderByDescending(b => b.BorrowedAt).Select(b => new
                {
                    b.Id,
                    bookTitle = b.Book!.Title,
                    b.BorrowedAt,
                    b.DueAt,
                    b.ReturnedAt,
                    status = b.Status.ToString(),
                    fineAmount = b.Fine == null ? 0 : b.Fine.Amount,
                    fineStatus = b.Fine == null ? null : b.Fine.Status.ToString()
                })
            }).FirstOrDefaultAsync();
        return member is null ? NotFound(new { message = "Member not found." }) : Ok(member);
    }

    [HttpPost]
    public async Task<IActionResult> Create(MemberCreateRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        if (await db.Users.AnyAsync(x => x.Email == email))
            return Conflict(new { message = "Email is already registered." });

        var member = new User
        {
            FullName = request.FullName.Trim(),
            Email = email,
            PasswordHash = BC.HashPassword(request.Password),
            Phone = request.Phone?.Trim(),
            Address = request.Address?.Trim(),
            Role = Roles.Member
        };
        db.Users.Add(member);
        await db.SaveChangesAsync();
        return CreatedAtAction(nameof(GetById), new { id = member.Id }, new { member.Id });
    }

    [HttpPut("{id:int}")]
    public async Task<IActionResult> Update(int id, MemberUpdateRequest request)
    {
        var member = await db.Users.FirstOrDefaultAsync(x => x.Id == id && x.Role == Roles.Member);
        if (member is null) return NotFound(new { message = "Member not found." });
        member.FullName = request.FullName.Trim();
        member.Phone = request.Phone?.Trim();
        member.Address = request.Address?.Trim();
        member.IsActive = request.IsActive;
        await db.SaveChangesAsync();
        return Ok(new { message = "Member updated successfully." });
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> Delete(int id)
    {
        var member = await db.Users.Include(x => x.BorrowRecords).FirstOrDefaultAsync(x => x.Id == id && x.Role == Roles.Member);
        if (member is null) return NotFound(new { message = "Member not found." });
        if (member.BorrowRecords.Any(x => x.ReturnedAt == null))
            return BadRequest(new { message = "Member has active borrowed books." });
        if (member.BorrowRecords.Count > 0)
        {
            member.IsActive = false;
            await db.SaveChangesAsync();
            return Ok(new { message = "Member deactivated because borrow history exists." });
        }
        db.Users.Remove(member);
        await db.SaveChangesAsync();
        return NoContent();
    }
}
