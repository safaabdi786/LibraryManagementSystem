using System.Security.Cryptography;
using LibraryManagementSystem.Api.Contracts;
using LibraryManagementSystem.Api.Data;
using LibraryManagementSystem.Api.Models;
using LibraryManagementSystem.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using BC = BCrypt.Net.BCrypt;

namespace LibraryManagementSystem.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController(ApplicationDbContext db, JwtService jwtService, IWebHostEnvironment environment) : ControllerBase
{
    [HttpPost("login")]
    public async Task<IActionResult> Login(LoginRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await db.Users.FirstOrDefaultAsync(x => x.Email == email);
        if (user is null || !user.IsActive || !BC.Verify(request.Password, user.PasswordHash))
            return Unauthorized(new { message = "Invalid email or password." });

        return Ok(CreateAuthResponse(user));
    }

    [HttpPost("register")]
    public async Task<IActionResult> Register(RegisterRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        if (await db.Users.AnyAsync(x => x.Email == email))
            return Conflict(new { message = "Email is already registered." });

        var user = new User
        {
            FullName = request.FullName.Trim(),
            Email = email,
            PasswordHash = BC.HashPassword(request.Password),
            Phone = request.Phone?.Trim(),
            Role = Roles.Member
        };

        db.Users.Add(user);
        await db.SaveChangesAsync();
        return Created(string.Empty, CreateAuthResponse(user));
    }

    [HttpPost("forgot-password")]
    public async Task<IActionResult> ForgotPassword(ForgotPasswordRequest request)
    {
        var email = request.Email.Trim().ToLowerInvariant();
        var user = await db.Users.FirstOrDefaultAsync(x => x.Email == email);

        if (user is null)
            return Ok(new { message = "If the account exists, reset instructions have been generated." });

        var token = Convert.ToHexString(RandomNumberGenerator.GetBytes(32));
        db.PasswordResetTokens.Add(new PasswordResetToken
        {
            UserId = user.Id,
            Token = token,
            ExpiresAt = DateTime.UtcNow.AddMinutes(30)
        });
        await db.SaveChangesAsync();

        if (environment.IsDevelopment())
        {
            return Ok(new
            {
                message = "Development reset token generated. Configure an email provider for production.",
                resetToken = token
            });
        }

        return Ok(new { message = "If the account exists, reset instructions have been sent." });
    }

    [HttpPost("reset-password")]
    public async Task<IActionResult> ResetPassword(ResetPasswordRequest request)
    {
        var record = await db.PasswordResetTokens
            .Include(x => x.User)
            .FirstOrDefaultAsync(x => x.Token == request.Token && !x.IsUsed);

        if (record is null || record.ExpiresAt < DateTime.UtcNow || record.User is null)
            return BadRequest(new { message = "Reset token is invalid or expired." });

        record.User.PasswordHash = BC.HashPassword(request.NewPassword);
        record.IsUsed = true;
        await db.SaveChangesAsync();
        return Ok(new { message = "Password reset successfully." });
    }

    private object CreateAuthResponse(User user) => new
    {
        token = jwtService.CreateToken(user),
        user = new
        {
            user.Id,
            user.FullName,
            user.Email,
            user.Role,
            user.Phone,
            user.Address
        }
    };
}
