import { useEffect, useState } from 'react'
import { BookCheck, BookOpen, CircleDollarSign, Clock3, LibraryBig, Users } from 'lucide-react'
import api, { getErrorMessage } from '../api/client'
import EmptyState from '../components/EmptyState'
import LoadingSpinner from '../components/LoadingSpinner'
import PageHeader from '../components/PageHeader'
import StatCard from '../components/StatCard'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'

export default function DashboardPage() {
  const { user } = useAuth()
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => { api.get('/dashboard').then((r) => setData(r.data)).catch((e) => setError(getErrorMessage(e))) }, [])
  if (!data && !error) return <LoadingSpinner text="Loading dashboard..." />

  const stats = [
    ['Total Books', data?.totalBooks, LibraryBig, 'All physical copies'],
    ['Total Members', data?.totalMembers, Users, 'Active registered members'],
    ['Borrowed Books', data?.borrowedBooks, BookOpen, user.role === 'Member' ? 'Your active borrows' : 'Currently borrowed'],
    ['Available Books', data?.availableBooks, BookCheck, 'Copies ready to borrow'],
    ['Overdue Books', data?.overdueBooks, Clock3, 'Require follow-up'],
    ['Unpaid Fines', `$${Number(data?.unpaidFines || 0).toFixed(2)}`, CircleDollarSign, 'Outstanding amount'],
  ]

  return <>
    <PageHeader title="Dashboard" description="Library activity and current statistics." />
    {error && <div className="mb-5 rounded-xl bg-red-50 p-4 text-red-700">{error}</div>}
    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{stats.map(([title, value, icon, note]) => <StatCard key={title} title={title} value={value} icon={icon} note={note} />)}</div>
    <section className="card mt-6 overflow-hidden">
      <div className="border-b px-5 py-4"><h2 className="font-bold">Recent borrow activity</h2><p className="text-sm text-slate-500">Latest borrowing records.</p></div>
      {!data?.recentBorrows?.length ? <EmptyState title="No borrowing activity" /> : <div className="overflow-x-auto"><table className="min-w-full text-sm"><thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Book</th>{user.role !== 'Member' && <th className="px-5 py-3">Member</th>}<th className="px-5 py-3">Borrowed</th><th className="px-5 py-3">Due</th><th className="px-5 py-3">Status</th></tr></thead><tbody className="divide-y">{data.recentBorrows.map((item) => <tr key={item.id} className="hover:bg-slate-50"><td className="px-5 py-4 font-semibold">{item.bookTitle}</td>{user.role !== 'Member' && <td className="px-5 py-4">{item.memberName}</td>}<td className="px-5 py-4">{new Date(item.borrowedAt).toLocaleDateString()}</td><td className="px-5 py-4">{new Date(item.dueAt).toLocaleDateString()}</td><td className="px-5 py-4"><StatusBadge value={item.status} /></td></tr>)}</tbody></table></div>}
    </section>
  </>
}
