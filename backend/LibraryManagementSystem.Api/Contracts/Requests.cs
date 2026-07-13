using System.ComponentModel.DataAnnotations;

namespace LibraryManagementSystem.Api.Contracts;

public class LoginRequest
{
    [Required, EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required]
    public string Password { get; set; } = string.Empty;
}

public class RegisterRequest
{
    [Required, MaxLength(120)]
    public string FullName { get; set; } = string.Empty;

    [Required, EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required, MinLength(6)]
    public string Password { get; set; } = string.Empty;

    public string? Phone { get; set; }
}

public class ForgotPasswordRequest
{
    [Required, EmailAddress]
    public string Email { get; set; } = string.Empty;
}

public class ResetPasswordRequest
{
    [Required]
    public string Token { get; set; } = string.Empty;

    [Required, MinLength(6)]
    public string NewPassword { get; set; } = string.Empty;
}

public class CategoryRequest
{
    [Required, MaxLength(100)]
    public string Name { get; set; } = string.Empty;
    public string? Description { get; set; }
}

public class AuthorRequest
{
    [Required, MaxLength(120)]
    public string Name { get; set; } = string.Empty;
    public string? Biography { get; set; }
}

public class BookUpsertRequest
{
    [Required, MaxLength(200)]
    public string Title { get; set; } = string.Empty;

    [Required, MaxLength(30)]
    public string Isbn { get; set; } = string.Empty;

    public string? Description { get; set; }
    public string? Publisher { get; set; }
    public int PublicationYear { get; set; }

    [Range(1, int.MaxValue)]
    public int TotalCopies { get; set; }

    [Range(1, int.MaxValue)]
    public int CategoryId { get; set; }

    [Range(1, int.MaxValue)]
    public int AuthorId { get; set; }

    public IFormFile? CoverImage { get; set; }
}

public class MemberCreateRequest
{
    [Required, MaxLength(120)]
    public string FullName { get; set; } = string.Empty;

    [Required, EmailAddress]
    public string Email { get; set; } = string.Empty;

    [Required, MinLength(6)]
    public string Password { get; set; } = string.Empty;

    public string? Phone { get; set; }
    public string? Address { get; set; }
}

public class MemberUpdateRequest
{
    [Required, MaxLength(120)]
    public string FullName { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string? Address { get; set; }
    public bool IsActive { get; set; } = true;
}

public class BorrowRequest
{
    [Range(1, int.MaxValue)]
    public int BookId { get; set; }

    [Range(1, int.MaxValue)]
    public int MemberId { get; set; }

    [Range(1, 60)]
    public int Days { get; set; } = 14;
}

public class RejectBorrowRequestRequest
{
    [MaxLength(500)]
    public string? Reason { get; set; }
}

public class UpdateProfileRequest
{
    [Required, MaxLength(120)]
    public string FullName { get; set; } = string.Empty;
    public string? Phone { get; set; }
    public string? Address { get; set; }
}

public class ChangePasswordRequest
{
    [Required]
    public string CurrentPassword { get; set; } = string.Empty;

    [Required, MinLength(6)]
    public string NewPassword { get; set; } = string.Empty;
}
