import { useEffect, useState } from 'react'
import { CreditCard } from 'lucide-react'
import api, { getErrorMessage } from '../api/client'
import EmptyState from '../components/EmptyState'
import LoadingSpinner from '../components/LoadingSpinner'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'

export default function FinesPage() {
  const { user } = useAuth(); const [items, setItems] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('')
  const load = async () => { setLoading(true); try { const { data } = await api.get('/fines'); setItems(data); setError('') } catch (e) { setError(getErrorMessage(e)) } finally { setLoading(false) } }
  useEffect(() => { load() }, [])
  const pay = async (id) => { if (!window.confirm('Record this fine as paid?')) return; try { await api.post(`/fines/${id}/pay`); load() } catch (e) { alert(getErrorMessage(e)) } }
  const unpaid = items.filter((x) => x.status === 'Unpaid').reduce((sum, x) => sum + Number(x.amount), 0)
  return <>
    <PageHeader title={user.role === 'Member' ? 'My Fines' : 'Fine Management'} description="Track overdue charges and payment history." />
    <div className="card mb-6 flex items-center justify-between p-5"><div><p className="text-sm text-slate-500">Outstanding amount</p><p className="mt-1 text-3xl font-bold">${unpaid.toFixed(2)}</p></div><div className="rounded-2xl bg-amber-100 p-4 text-amber-700"><CreditCard size={26} /></div></div>
    {error && <div className="mb-5 rounded-xl bg-red-50 p-4 text-red-700">{error}</div>}
    <div className="card overflow-hidden">{loading ? <LoadingSpinner /> : !items.length ? <EmptyState title="No fines found" /> : <div className="overflow-x-auto"><table className="min-w-full text-sm"><thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Book</th>{user.role !== 'Member' && <th className="px-5 py-3">Member</th>}<th className="px-5 py-3">Amount</th><th className="px-5 py-3">Created</th><th className="px-5 py-3">Paid</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Action</th></tr></thead><tbody className="divide-y">{items.map((x) => <tr key={x.id}><td className="px-5 py-4 font-semibold">{x.bookTitle}</td>{user.role !== 'Member' && <td className="px-5 py-4">{x.memberName}</td>}<td className="px-5 py-4 font-bold">${Number(x.amount).toFixed(2)}</td><td className="px-5 py-4">{new Date(x.createdAt).toLocaleDateString()}</td><td className="px-5 py-4">{x.paidAt ? new Date(x.paidAt).toLocaleDateString() : '—'}</td><td className="px-5 py-4"><StatusBadge value={x.status} /></td><td className="px-5 py-4 text-right">{x.status === 'Unpaid' && <button className="btn-primary px-3 py-2 text-xs" onClick={() => pay(x.id)}><CreditCard size={15} />Pay Fine</button>}</td></tr>)}</tbody></table></div>}</div>
  </>
}
