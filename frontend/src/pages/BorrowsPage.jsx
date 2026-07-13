import { useEffect, useState } from 'react'
import { BookCheck, RefreshCw, RotateCcw } from 'lucide-react'
import api, { getErrorMessage } from '../api/client'
import EmptyState from '../components/EmptyState'
import LoadingSpinner from '../components/LoadingSpinner'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'

export default function BorrowsPage() {
  const { user } = useAuth()
  const staff = user.role !== 'Member'
  const [records, setRecords] = useState([])
  const [books, setBooks] = useState([])
  const [members, setMembers] = useState([])
  const [form, setForm] = useState({ bookId: '', memberId: '', days: 14 })
  const [filter, setFilter] = useState('')
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const requests = [api.get('/borrows', { params: { status: filter || undefined } })]
      if (staff) requests.push(api.get('/books', { params: { pageSize: 100 } }), api.get('/members'))
      const results = await Promise.all(requests)
      setRecords(results[0].data)
      if (staff) {
        setBooks(results[1].data.items.filter((x) => x.availableCopies > 0))
        setMembers(results[2].data.filter((x) => x.isActive))
      }
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [filter])

  const borrow = async (e) => {
    e.preventDefault()
    setSaving(true)
    try {
      await api.post('/borrows', {
        bookId: Number(form.bookId),
        memberId: Number(form.memberId),
        days: Number(form.days),
      })
      setForm({ bookId: '', memberId: '', days: 14 })
      await load()
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setSaving(false)
    }
  }

  const action = async (url, confirmMessage) => {
    if (confirmMessage && !window.confirm(confirmMessage)) return
    const id = url.split('/')[2]
    setBusyId(id)
    try {
      const { data } = await api.post(url)
      if (data.message) alert(data.message)
      await load()
    } catch (e) {
      alert(getErrorMessage(e))
    } finally {
      setBusyId(null)
    }
  }

  return <>
    <PageHeader
      title={staff ? 'Borrow & Return' : 'My Borrow History'}
      description={staff
        ? 'Issue, return and renew library books.'
        : 'View, renew and return books borrowed under your account.'}
    />

    {error && <div className="mb-5 rounded-xl bg-red-50 p-4 text-red-700">{error}</div>}

    {staff && <form className="card mb-6 p-5" onSubmit={borrow}>
      <h2 className="mb-4 font-bold">Borrow a Book for a Member</h2>
      <div className="grid gap-4 md:grid-cols-[1fr_1fr_130px_auto]">
        <div>
          <label className="label">Book</label>
          <select className="input" required value={form.bookId} onChange={(e) => setForm({ ...form, bookId: e.target.value })}>
            <option value="">Select available book</option>
            {books.map((x) => <option key={x.id} value={x.id}>{x.title} ({x.availableCopies} available)</option>)}
          </select>
        </div>
        <div>
          <label className="label">Member</label>
          <select className="input" required value={form.memberId} onChange={(e) => setForm({ ...form, memberId: e.target.value })}>
            <option value="">Select member</option>
            {members.map((x) => <option key={x.id} value={x.id}>{x.fullName} — {x.email}</option>)}
          </select>
        </div>
        <div>
          <label className="label">Days</label>
          <input className="input" type="number" min="1" max="60" value={form.days} onChange={(e) => setForm({ ...form, days: e.target.value })} />
        </div>
        <button className="btn-primary self-end" disabled={saving}><BookCheck size={18} />{saving ? 'Saving...' : 'Borrow'}</button>
      </div>
    </form>}

    <div className="mb-4 flex justify-end">
      <select className="input max-w-52" value={filter} onChange={(e) => setFilter(e.target.value)}>
        <option value="">All statuses</option>
        <option>Borrowed</option>
        <option>Overdue</option>
        <option>Returned</option>
      </select>
    </div>

    <div className="card overflow-hidden">
      {loading ? <LoadingSpinner /> : !records.length ? <EmptyState title="No borrow records found" /> : <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3">Book</th>
              {staff && <th className="px-5 py-3">Member</th>}
              <th className="px-5 py-3">Borrowed</th>
              <th className="px-5 py-3">Due</th>
              <th className="px-5 py-3">Returned</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Fine</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {records.map((r) => <tr key={r.id}>
              <td className="px-5 py-4 font-semibold">{r.bookTitle}</td>
              {staff && <td className="px-5 py-4">{r.memberName}</td>}
              <td className="px-5 py-4">{new Date(r.borrowedAt).toLocaleDateString()}</td>
              <td className="px-5 py-4">{new Date(r.dueAt).toLocaleDateString()}</td>
              <td className="px-5 py-4">{r.returnedAt ? new Date(r.returnedAt).toLocaleDateString() : '—'}</td>
              <td className="px-5 py-4"><StatusBadge value={r.status} /></td>
              <td className="px-5 py-4">${Number(r.fineAmount).toFixed(2)}</td>
              <td className="px-5 py-4">
                <div className="flex justify-end gap-2">
                  {!r.returnedAt && r.status !== 'Overdue' && r.renewalCount < 2 && <button
                    disabled={String(busyId) === String(r.id)}
                    className="btn-secondary px-3 py-2 text-xs"
                    onClick={() => action(`/borrows/${r.id}/renew`)}
                  >
                    <RefreshCw size={15} />Renew
                  </button>}
                  {!r.returnedAt && <button
                    disabled={String(busyId) === String(r.id)}
                    className="btn-primary px-3 py-2 text-xs"
                    onClick={() => action(`/borrows/${r.id}/return`, `Return '${r.bookTitle}'?`)}
                  >
                    <RotateCcw size={15} />Return
                  </button>}
                </div>
              </td>
            </tr>)}
          </tbody>
        </table>
      </div>}
    </div>
  </>
}
