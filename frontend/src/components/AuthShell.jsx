import { Library } from 'lucide-react'

export default function AuthShell({ title, subtitle, children }) {
  return (
    <div className="min-h-screen bg-slate-950 p-4 sm:p-8">
      <div className="mx-auto grid min-h-[calc(100vh-4rem)] max-w-6xl overflow-hidden rounded-3xl bg-white shadow-2xl lg:grid-cols-2">
        <div className="relative hidden overflow-hidden bg-gradient-to-br from-indigo-700 via-indigo-600 to-violet-700 p-12 text-white lg:flex lg:flex-col lg:justify-between">
          <div className="absolute -right-24 -top-24 h-72 w-72 rounded-full bg-white/10" />
          <div className="absolute -bottom-32 -left-20 h-80 w-80 rounded-full bg-violet-300/20" />
          <div className="relative flex items-center gap-3"><div className="rounded-2xl bg-white/15 p-3"><Library /></div><span className="text-xl font-bold">Library Management System</span></div>
          <div className="relative">
            <p className="max-w-md text-4xl font-bold leading-tight">Manage books, members, borrowing and reports in one place.</p>
            <p className="mt-5 max-w-md text-indigo-100">A role-based workspace built with React, ASP.NET Core, Entity Framework Core, MySQL and JWT.</p>
          </div>
          <p className="relative text-sm text-indigo-200">Admin • Librarian • Member</p>
        </div>
        <div className="flex items-center justify-center p-6 sm:p-12">
          <div className="w-full max-w-md">
            <div className="mb-8 lg:hidden"><div className="inline-flex rounded-xl bg-indigo-600 p-2.5 text-white"><Library /></div></div>
            <h1 className="text-3xl font-bold tracking-tight">{title}</h1>
            <p className="mt-2 text-slate-500">{subtitle}</p>
            <div className="mt-8">{children}</div>
          </div>
        </div>
      </div>
    </div>
  )
}
