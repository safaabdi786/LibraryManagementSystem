# Library Management System

The Library Management System is a web application used to manage books, members, borrowing, returns, fines, notifications, and reports.

## Tech Stack

* Frontend: React.js, Vite, and Tailwind CSS
* Backend: ASP.NET Core Web API
* Database: MySQL
* ORM: Entity Framework Core
* Authentication: JWT and BCrypt

## User Roles

* **Admin:** Manages the entire system.
* **Librarian:** Manages books, members, borrow requests, and returns.
* **Member:** Searches for books, sends borrow requests, views borrowing history, renews borrowed books, and returns books assigned to them.

## Main Features

* Login, Registration, and Forgot/Reset Password
* Dashboard statistics
* Books, Categories, and Authors CRUD operations
* Member Management
* Borrow Requests: Pending, Approved, and Rejected
* Borrow, Return, and Renew
* Fine Management
* Notifications
* Reports
* Profile Management and Change Password
* Book cover image upload

## Run the Backend

```Terminal
cd backend\LibraryManagementSystem.Api
dotnet restore
dotnet build
dotnet run --launch-profile http
```

## Run the Frontend

```Terminal
cd frontend
npm install
npm run dev
```

## Database Configuration

Open this file:

```!
backend/LibraryManagementSystem.Api/appsettings.json
```

Replace `YOUR_PASSWORD` with your MySQL password:

```json
"DefaultConnection": "server=localhost;port=3306;database=library_management;user=root;password=YOUR_PASSWORD;"
```

## Demo Accounts

``` !
Admin
Email: admin@library.com
Password: Admin@123

Librarian
Email: librarian@library.com
Password: Librarian@123

Member
Email: 
Password: 
```

## Borrow Workflow

``` !
Member sends a borrow request
→ Admin or Librarian approves or rejects it
→ An approved request creates a borrow record
→ AvailableCopies decreases by one
→ The member receives a notification
```
