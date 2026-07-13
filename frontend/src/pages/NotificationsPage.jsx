import { useEffect, useState } from 'react'
import { Bell, CheckCheck } from 'lucide-react'
import api, { getErrorMessage } from '../api/client'
import EmptyState from '../components/EmptyState'
import LoadingSpinner from '../components/LoadingSpinner'
import PageHeader from '../components/PageHeader'

export default function NotificationsPage() {
  const [items, setItems] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('')
  const load = async () => { setLoading(true); try { const { data } = await api.get('/notifications'); setItems(data); setError('') } catch (e) { setError(getErrorMessage(e)) } finally { setLoading(false) } }
  useEffect(() => { load() }, [])
  const read = async (id) => { await api.post(`/notifications/${id}/read`); setItems((old) => old.map((x) => x.id === id ? { ...x, isRead: true } : x)) }
  const readAll = async () => { await api.post('/notifications/read-all'); setItems((old) => old.map((x) => ({ ...x, isRead: true }))) }
  return <>
    <PageHeader title="Notifications" description="Due date and return reminders." action={<button className="btn-secondary" onClick={readAll}><CheckCheck size={18} />Mark all read</button>} />
    {error && <div className="mb-5 rounded-xl bg-red-50 p-4 text-red-700">{error}</div>}
    <div className="card divide-y">{loading ? <LoadingSpinner /> : !items.length ? <EmptyState title="No notifications" /> : items.map((x) => <button key={x.id} onClick={() => !x.isRead && read(x.id)} className={`flex w-full gap-4 p-5 text-left transition hover:bg-slate-50 ${x.isRead ? 'opacity-65' : ''}`}><div className={`mt-1 rounded-xl p-2.5 ${x.isRead ? 'bg-slate-100 text-slate-500' : 'bg-indigo-100 text-indigo-600'}`}><Bell size={19} /></div><div className="flex-1"><div className="flex items-start justify-between gap-3"><h3 className="font-semibold">{x.title}</h3><span className="text-xs text-slate-400">{new Date(x.createdAt).toLocaleString()}</span></div><p className="mt-1 text-sm text-slate-600">{x.message}</p><span className="mt-2 inline-block text-xs font-semibold text-indigo-600">{x.type}</span></div>{!x.isRead && <span className="mt-2 h-2.5 w-2.5 rounded-full bg-indigo-600" />}</button>)}</div>
  </>
}
