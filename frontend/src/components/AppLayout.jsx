import { useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  Bell, BookOpen, BookPlus, ChevronRight, CircleDollarSign, ClipboardList,
  FolderTree, History, LayoutDashboard, Library, LogOut, Menu, PenTool,
  PieChart, UserCircle, Users, X
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const common = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { to: '/books', label: 'Books', icon: BookOpen },
]
const staff = [
  { to: '/books/new', label: 'Add Book', icon: BookPlus },
  { to: '/categories', label: 'Categories', icon: FolderTree },
  { to: '/authors', label: 'Authors', icon: PenTool },
  { to: '/members', label: 'Members', icon: Users },
  { to: '/borrow-requests', label: 'Borrow Requests', icon: ClipboardList },
  { to: '/borrows', label: 'Borrow & Return', icon: History },
  { to: '/fines', label: 'Fines', icon: CircleDollarSign },
  { to: '/reports', label: 'Reports', icon: PieChart },
]
const member = [
  { to: '/borrow-requests', label: 'My Requests', icon: ClipboardList },
  { to: '/borrows', label: 'My Borrows', icon: History },
  { to: '/fines', label: 'My Fines', icon: CircleDollarSign },
]
const end = [
  { to: '/notifications', label: 'Notifications', icon: Bell },
  { to: '/profile', label: 'Profile', icon: UserCircle },
]

export default function AppLayout() {
  const { user, logout } = useAuth()
  const [open, setOpen] = useState(false)
  const location = useLocation()
  const links = [...common, ...(user.role === 'Member' ? member : staff), ...end]

  const sidebar = (
    <div className="flex h-full flex-col bg-slate-950 text-white">
      <div className="flex h-20 items-center gap-3 border-b border-white/10 px-5">
        <div className="rounded-xl bg-indigo-600 p-2.5"><Library size={24} /></div>
        <div>
          <p className="font-bold leading-tight">Library Management</p>
          <p className="text-xs text-slate-400">Smart library workspace</p>
        </div>
        <button className="ml-auto lg:hidden" onClick={() => setOpen(false)}><X size={22} /></button>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto p-3">
        {links.map(({ to, label, icon: Icon }) => (
          <NavLink
            key={to}
            to={to}
            onClick={() => setOpen(false)}
            className={({ isActive }) => `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition ${isActive ? 'bg-indigo-600 text-white' : 'text-slate-300 hover:bg-white/10 hover:text-white'}`}
          >
            <Icon size={19} /><span>{label}</span><ChevronRight size={15} className="ml-auto opacity-50" />
          </NavLink>
        ))}
      </nav>
      <div className="border-t border-white/10 p-4">
        <div className="mb-3 rounded-xl bg-white/5 p-3">
          <p className="truncate text-sm font-semibold">{user.fullName}</p>
          <p className="truncate text-xs text-slate-400">{user.email}</p>
          <span className="mt-2 inline-flex rounded-full bg-indigo-500/20 px-2 py-1 text-xs text-indigo-200">{user.role}</span>
        </div>
        <button onClick={logout} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm text-slate-300 hover:bg-red-500/15 hover:text-red-300">
          <LogOut size={18} /> Logout
        </button>
      </div>
    </div>
  )

  const currentLabel = links.find((x) => location.pathname === x.to || (x.to !== '/dashboard' && location.pathname.startsWith(x.to)))?.label || 'Library Management'

  return (
    <div className="min-h-screen bg-slate-50">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-72 lg:block">{sidebar}</aside>
      {open && <div className="fixed inset-0 z-50 lg:hidden"><button aria-label="Close menu" className="absolute inset-0 bg-slate-950/50" onClick={() => setOpen(false)} /><aside className="relative h-full w-72">{sidebar}</aside></div>}
      <div className="lg:pl-72">
        <header className="sticky top-0 z-30 flex h-20 items-center border-b border-slate-200 bg-white/90 px-4 backdrop-blur sm:px-6 lg:px-8">
          <button className="mr-3 rounded-xl border p-2 lg:hidden" onClick={() => setOpen(true)}><Menu size={21} /></button>
          <div>
            <p className="font-semibold text-slate-900">{currentLabel}</p>
            <p className="text-xs text-slate-500">Welcome back, {user.fullName?.split(' ')[0]}</p>
          </div>
          <div className="ml-auto flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 font-bold text-white">
            {user.fullName?.charAt(0)?.toUpperCase() || 'U'}
          </div>
        </header>
        <main className="p-4 sm:p-6 lg:p-8"><Outlet /></main>
      </div>
    </div>
  )
}
