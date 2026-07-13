using LibraryManagementSystem.Api.Models;
using Microsoft.EntityFrameworkCore;
using BC = BCrypt.Net.BCrypt;

namespace LibraryManagementSystem.Api.Data;

public static class DbSeeder
{
    public static async Task SeedAsync(ApplicationDbContext db)
    {
        if (!await db.Users.AnyAsync())
        {
            db.Users.AddRange(
                new User { FullName = "System Admin", Email = "admin@library.com", PasswordHash = BC.HashPassword("Admin@123"), Role = Roles.Admin },
                new User { FullName = "Main Librarian", Email = "librarian@library.com", PasswordHash = BC.HashPassword("Librarian@123"), Role = Roles.Librarian },
                new User { FullName = "Demo Member", Email = "member@library.com", PasswordHash = BC.HashPassword("Member@123"), Role = Roles.Member }
            );
        }

        if (!await db.Categories.AnyAsync())
        {
            db.Categories.AddRange(
                new Category { Name = "Technology", Description = "Programming, software and information technology." },
                new Category { Name = "Business", Description = "Management, finance and entrepreneurship." },
                new Category { Name = "Literature", Description = "Novels, poetry and literary works." },
                new Category { Name = "Science", Description = "Natural and applied sciences." }
            );
        }

        if (!await db.Authors.AnyAsync())
        {
            db.Authors.AddRange(
                new Author { Name = "Robert C. Martin", Biography = "Software engineer and author." },
                new Author { Name = "Eric Ries", Biography = "Entrepreneur and author." },
                new Author { Name = "George Orwell", Biography = "English novelist and essayist." },
                new Author { Name = "Stephen Hawking", Biography = "Theoretical physicist and author." }
            );
        }

        await db.SaveChangesAsync();

        if (!await db.Books.AnyAsync())
        {
            var technology = await db.Categories.FirstAsync(x => x.Name == "Technology");
            var business = await db.Categories.FirstAsync(x => x.Name == "Business");
            var literature = await db.Categories.FirstAsync(x => x.Name == "Literature");
            var science = await db.Categories.FirstAsync(x => x.Name == "Science");
            var martin = await db.Authors.FirstAsync(x => x.Name == "Robert C. Martin");
            var ries = await db.Authors.FirstAsync(x => x.Name == "Eric Ries");
            var orwell = await db.Authors.FirstAsync(x => x.Name == "George Orwell");
            var hawking = await db.Authors.FirstAsync(x => x.Name == "Stephen Hawking");

            db.Books.AddRange(
            );

            await db.SaveChangesAsync();
        }

        await SeedSomaliDemoBooksAsync(db);
    }

    private static async Task SeedSomaliDemoBooksAsync(ApplicationDbContext db)
    {
        var categoryDefinitions = new Dictionary<string, string>
        {
            ["Technology"] = "Programming, software and information technology.",
            ["Business"] = "Management, finance and entrepreneurship.",
            ["Literature"] = "Novels, poetry and literary works.",
            ["Science"] = "Natural and applied sciences.",
            ["Somali Literature"] = "Sheekooyin, riwaayado iyo suugaan Af-Soomaali ah.",
            ["Somali History"] = "Taariikhda Soomaaliya iyo Geeska Afrika.",
            ["Education"] = "Waxbarasho, af, xirfado iyo horumarinta ardayda.",
            ["Culture"] = "Dhaqanka, hiddaha iyo bulshada Soomaaliyeed.",
            ["Poetry"] = "Gabay, maanso iyo suugaan Soomaaliyeed."
        };

        var existingCategories = (await db.Categories.ToListAsync())
            .ToDictionary(x => x.Name, StringComparer.OrdinalIgnoreCase);
        foreach (var item in categoryDefinitions)
        {
            if (!existingCategories.ContainsKey(item.Key))
            {
                var category = new Category { Name = item.Key, Description = item.Value };
                db.Categories.Add(category);
                existingCategories[item.Key] = category;
            }
        }

        var authorDefinitions = new Dictionary<string, string>
        {
            ["Cabdiraxmaan Maxamed Warsame"] = "Qoraa Soomaali ah oo diiradda saara dhaqanka iyo taariikhda.",
            ["Hodan Axmed Nuur"] = "Qoraa Soomaali ah oo ka qorta waxbarashada iyo tiknoolajiyadda.",
            ["Sahra Cabdi Xasan"] = "Qoraa Soomaali ah oo sameeya sheekooyin carruur iyo qoys.",
            ["Faarax Cabdi Guuleed"] = "Qoraa Soomaali ah oo ka shaqeeya ganacsiga iyo hoggaaminta.",
            ["Ayaanle Xasan Barre"] = "Qoraa Soomaali ah oo ka qorta dhalinyarada iyo bulshada.",
            ["Nimco Yuusuf Aadan"] = "Qoraa Soomaali ah oo ku takhasustay Af-Soomaaliga iyo waxbarashada.",
            ["Bashiir Maxamed Ducaale"] = "Qoraa Soomaali ah oo ka qora sayniska iyo deegaanka.",
            ["Maryan Cabdi Ismaaciil"] = "Qoraa Soomaali ah oo curisa maanso iyo suugaan.",
            ["Cabdiqaadir Nuur Jaamac"] = "Qoraa Soomaali ah oo ka shaqeeya horumarinta xirfadaha.",
            ["Ifraax Cali Maxamuud"] = "Qoraa Soomaali ah oo sameeya riwaayado iyo sheekooyin casri ah."
        };

        var existingAuthors = (await db.Authors.ToListAsync())
            .ToDictionary(x => x.Name, StringComparer.OrdinalIgnoreCase);
        foreach (var item in authorDefinitions)
        {
            if (!existingAuthors.ContainsKey(item.Key))
            {
                var author = new Author { Name = item.Key, Biography = item.Value };
                db.Authors.Add(author);
                existingAuthors[item.Key] = author;
            }
        }

        await db.SaveChangesAsync();

        var demoBooks = new[]
        {
            new { Title = "Safarkii Xeebta", Isbn = "9781000000023", Description = "Sheeko xiiso leh oo ku saabsan safar dhalinyaro ay ku marayaan xeebaha Soomaaliya.", Publisher = "Horyaal Publishing", Year = 2022, Copies = 6, Category = "Somali Literature", Author = "Cabdiraxmaan Maxamed Warsame" },
            new { Title = "Maamulka Ganacsiga Yar", Isbn = "9781000000078", Description = "Talooyin ku saabsan bilaabidda, maamulidda iyo kobcinta ganacsi yar.", Publisher = "Horumar Media", Year = 2023, Copies = 7, Category = "Business", Author = "Faarax Cabdi Guuleed" },
            new { Title = "Codka Dhalinyarada", Isbn = "9781000000092", Description = "Sheekooyin iyo fikrado ka tarjumaya rajooyinka iyo caqabadaha dhalinyarada Soomaaliyeed.", Publisher = "Ifiye Books", Year = 2024, Copies = 8, Category = "Somali Literature", Author = "Ayaanle Xasan Barre" },
            new { Title = "Deegaanka iyo Ilaalintiisa", Isbn = "9781000000146", Description = "Buug ka hadlaya ilaalinta biyaha, dhirta, xoolaha iyo nadaafadda deegaanka.", Publisher = "Aqoon Press", Year = 2021, Copies = 6, Category = "Science", Author = "Bashiir Maxamed Ducaale" },
            new { Title = "Gabayadii Nabadda", Isbn = "9781000000153", Description = "Ururin maansooyin dhiirrigelinaya nabadda, wadajirka iyo dib-u-heshiisiinta.", Publisher = "Sahan Books", Year = 2020, Copies = 8, Category = "Poetry", Author = "Maryan Cabdi Ismaaciil" },
            new { Title = "Dareenka Hooyo", Isbn = "9781000000160", Description = "Maansooyin iyo qoraallo gaagaaban oo ka hadlaya jacaylka hooyada iyo qoyska.", Publisher = "Sahan Books", Year = 2022, Copies = 7, Category = "Poetry", Author = "Maryan Cabdi Ismaaciil" },
            new { Title = "Xirfadaha Shaqada", Isbn = "9781000000177", Description = "Hagitaan ku saabsan diyaarinta CV-ga, wareysiga shaqada iyo anshaxa goobta shaqada.", Publisher = "Himilada Press", Year = 2024, Copies = 9, Category = "Education", Author = "Cabdiqaadir Nuur Jaamac" },
            new { Title = "Guusha Ardayga", Isbn = "9781000000184", Description = "Talooyin la tijaabiyey oo ku saabsan qorshaynta waqtiga, akhriska iyo diyaarinta imtixaanka.", Publisher = "Himilada Press", Year = 2023, Copies = 11, Category = "Education", Author = "Cabdiqaadir Nuur Jaamac" },
            new { Title = "Riyada Ardayga", Isbn = "9781000000191", Description = "Sheeko dhiirrigelin leh oo ku saabsan arday dadaal badan oo ka gudbaya caqabado waxbarasho.", Publisher = "Dayax Books", Year = 2025, Copies = 8, Category = "Somali Literature", Author = "Ifraax Cali Maxamuud" },
            new { Title = "Geesinimada Gabadh Soomaaliyeed", Isbn = "9781000000207", Description = "Riwaayad ka hadlaysa gabadh Soomaaliyeed oo hoggaamisa isbeddel bulsho iyo waxbarasho.", Publisher = "Dayax Books", Year = 2025, Copies = 6, Category = "Somali Literature", Author = "Ifraax Cali Maxamuud" }
        };

        var existingIsbns = (await db.Books.Select(x => x.Isbn).ToListAsync())
            .ToHashSet(StringComparer.OrdinalIgnoreCase);
        foreach (var item in demoBooks)
        {
            if (existingIsbns.Contains(item.Isbn))
            {
                continue;
            }

            var category = existingCategories[item.Category];
            var author = existingAuthors[item.Author];

            db.Books.Add(new Book
            {
                Title = item.Title,
                Isbn = item.Isbn,
                Description = item.Description,
                Publisher = item.Publisher,
                PublicationYear = item.Year,
                TotalCopies = item.Copies,
                AvailableCopies = item.Copies,
                CategoryId = category.Id,
                AuthorId = author.Id
            });
        }

        await db.SaveChangesAsync();
    }
}
