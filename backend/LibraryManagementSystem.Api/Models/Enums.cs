namespace LibraryManagementSystem.Api.Models;

public static class Roles
{
    public const string Admin = "Admin";
    public const string Librarian = "Librarian";
    public const string Member = "Member";
    public const string Staff = Admin + "," + Librarian;
}

public enum BorrowStatus
{
    Borrowed,
    Returned,
    Overdue
}

public enum BorrowRequestStatus
{
    Pending,
    Approved,
    Rejected
}

public enum FineStatus
{
    Unpaid,
    Paid
}
