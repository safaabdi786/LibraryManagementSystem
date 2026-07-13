import { useEffect, useState } from 'react'
import { ArrowLeft, Mail, MapPin, Phone, User } from 'lucide-react'
import { Link, useParams } from 'react-router-dom'
import api, { getErrorMessage } from '../../api/client'
import EmptyState from '../../components/EmptyState'
import LoadingSpinner from '../../components/LoadingSpinner'
import StatusBadge from '../../components/StatusBadge'

export default function MemberProfilePage() {
  const { id } = useParams(); const [member, setMember] = useState(null); const [error, setError] = useState('')
  useEffect(() => { api.get(`/members/${id}`).then((r) => setMember(r.data)).catch((e) => setError(getErrorMessage(e))) }, [id])
  if (!member && !error) return <LoadingSpinner />
  if (error) return <div className="rounded-xl bg-red-50 p-4 text-red-700">{error}</div>
  return <div className="mx-auto max-w-5xl"><Link className="mb-5 inline-flex items-center gap-2 font-semibold text-indigo-600" to="/members"><ArrowLeft size={17} />Back to members</Link><div className="card p-6"><div className="flex flex-col gap-5 sm:flex-row sm:items-center"><div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-indigo-100 text-indigo-600"><User size={36} /></div><div><h1 className="text-2xl font-bold">{member.fullName}</h1><div className="mt-2"><StatusBadge value={member.isActive ? 'Active' : 'Inactive'} /></div></div></div><div className="mt-6 grid gap-4 sm:grid-cols-3"><Info icon={Mail} value={member.email} /><Info icon={Phone} value={member.phone || 'No phone'} /><Info icon={MapPin} value={member.address || 'No address'} /></div></div><div className="card mt-6 overflow-hidden"><div className="border-b px-5 py-4"><h2 className="font-bold">Borrow history</h2></div>{!member.borrows?.length ? <EmptyState title="No borrow history" /> : <div className="overflow-x-auto"><table className="min-w-full text-sm"><thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Book</th><th className="px-5 py-3">Borrowed</th><th className="px-5 py-3">Due</th><th className="px-5 py-3">Returned</th><th className="px-5 py-3">Status</th><th className="px-5 py-3">Fine</th></tr></thead><tbody className="divide-y">{member.borrows.map((b) => <tr key={b.id}><td className="px-5 py-4 font-semibold">{b.bookTitle}</td><td className="px-5 py-4">{new Date(b.borrowedAt).toLocaleDateString()}</td><td className="px-5 py-4">{new Date(b.dueAt).toLocaleDateString()}</td><td className="px-5 py-4">{b.returnedAt ? new Date(b.returnedAt).toLocaleDateString() : '—'}</td><td className="px-5 py-4"><StatusBadge value={b.status} /></td><td className="px-5 py-4">${Number(b.fineAmount).toFixed(2)} {b.fineStatus && <StatusBadge value={b.fineStatus} />}</td></tr>)}</tbody></table></div>}</div></div>
}
function Info({ icon: Icon, value }) { return <div className="flex items-center gap-3 rounded-xl bg-slate-50 p-4"><Icon size={19} className="text-indigo-600" /><span className="text-sm">{value}</span></div> }
