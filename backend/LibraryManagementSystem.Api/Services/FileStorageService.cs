namespace LibraryManagementSystem.Api.Services;

public class FileStorageService(IWebHostEnvironment environment)
{
    private static readonly string[] AllowedExtensions = [".jpg", ".jpeg", ".png", ".webp"];

    public async Task<string?> SaveBookCoverAsync(IFormFile? file)
    {
        if (file is null || file.Length == 0) return null;
        if (file.Length > 5 * 1024 * 1024) throw new InvalidOperationException("Cover image must be 5 MB or smaller.");

        var extension = Path.GetExtension(file.FileName).ToLowerInvariant();
        if (!AllowedExtensions.Contains(extension))
            throw new InvalidOperationException("Only JPG, PNG and WEBP images are allowed.");

        var folder = Path.Combine(environment.WebRootPath ?? Path.Combine(environment.ContentRootPath, "wwwroot"), "uploads", "books");
        Directory.CreateDirectory(folder);
        var fileName = $"{Guid.NewGuid():N}{extension}";
        var path = Path.Combine(folder, fileName);

        await using var stream = File.Create(path);
        await file.CopyToAsync(stream);
        return $"/uploads/books/{fileName}";
    }

    public void DeleteIfLocal(string? url)
    {
        if (string.IsNullOrWhiteSpace(url) || !url.StartsWith("/uploads/")) return;
        var relative = url.TrimStart('/').Replace('/', Path.DirectorySeparatorChar);
        var root = environment.WebRootPath ?? Path.Combine(environment.ContentRootPath, "wwwroot");
        var path = Path.Combine(root, relative);
        if (File.Exists(path)) File.Delete(path);
    }
}
