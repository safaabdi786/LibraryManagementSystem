import { useEffect, useState } from 'react'
import { Check, Send, Trash2, X } from 'lucide-react'
import api, { FILE_BASE_URL, getErrorMessage } from '../api/client'
import EmptyState from '../components/EmptyState'
import LoadingSpinner from '../components/LoadingSpinner'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'
import { useAuth } from '../context/AuthContext'

function Cover({ item }) {
  if (item.coverImageUrl) {
    return <img className="h-14 w-11 rounded-lg object-cover" src={`${FILE_BASE_URL}${item.coverImageUrl}`} alt={item.bookTitle} />
  }

  return <div className="flex h-14 w-11 items-center justify-center rounded-lg bg-indigo-100 text-indigo-700"><Send size={17} /></div>
}

export default function BorrowRequestsPage() {
  const { user } = useAuth()
  const staff = user.role !== 'Member'
  const [items, setItems] = useState([])
  const [filter, setFilter] = useState(staff ? 'Pending' : '')
  const [loading, setLoading] = useState(true)
  const [busyId, setBusyId] = useState(null)
  const [error, setError] = useState('')

  const load = async () => {
    setLoading(true)
    setError('')
    try {
      const { data } = staff
        ? await api.get('/borrow-requests', { params: { status: filter || undefined } })
        : await api.get('/borrow-requests/my')
      setItems(data)
    } catch (e) {
      setError(getErrorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [filter, staff])

  const approve = async (id) => {
    setBusyId(id)
    try {
      await api.post(`/borrow-requests/${id}/approve`)
      await load()
    } catch (e) {
      alert(getErrorMessage(e))
    } finally {
      setBusyId(null)
    }
  }

  const reject = async (id) => {
    const reason = window.prompt('Enter the rejection reason:')
    if (reason === null) return

    setBusyId(id)
    try {
      await api.post(`/borrow-requests/${id}/reject`, { reason })
      await load()
    } catch (e) {
      alert(getErrorMessage(e))
    } finally {
      setBusyId(null)
    }
  }

  const cancel = async (id) => {
    if (!window.confirm('Cancel this pending borrow request?')) return

    setBusyId(id)
    try {
      await api.delete(`/borrow-requests/${id}`)
      await load()
    } catch (e) {
      alert(getErrorMessage(e))
    } finally {
      setBusyId(null)
    }
  }

  return <>
    <PageHeader
      title={staff ? 'Borrow Requests' : 'My Borrow Requests'}
      description={staff
        ? 'Approve or reject requests sent by members.'
        : 'Track pending, approved and rejected book requests.'}
    />

    {error && <div className="mb-5 rounded-xl bg-red-50 p-4 text-red-700">{error}</div>}

    {staff && <div className="mb-4 flex justify-end">
      <select className="input max-w-52" value={filter} onChange={(e) => setFilter(e.target.value)}>
        <option value="">All statuses</option>
        <option value="Pending">Pending</option>
        <option value="Approved">Approved</option>
        <option value="Rejected">Rejected</option>
      </select>
    </div>}

    <div className="card overflow-hidden">
      {loading ? <LoadingSpinner text="Loading requests..." /> : !items.length ? (
        <EmptyState
          title="No borrow requests found"
          description={staff ? 'New member requests will appear here.' : 'Open Books and send a request for an available title.'}
        />
      ) : <div className="overflow-x-auto">
        <table className="min-w-full text-sm">
          <thead className="bg-slate-50 text-left text-xs uppercase text-slate-500">
            <tr>
              <th className="px-5 py-3">Book</th>
              {staff && <th className="px-5 py-3">Member</th>}
              <th className="px-5 py-3">Requested</th>
              <th className="px-5 py-3">Status</th>
              <th className="px-5 py-3">Details</th>
              <th className="px-5 py-3 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {items.map((item) => <tr key={item.id}>
              <td className="px-5 py-4">
                <div className="flex items-center gap-3">
                  <Cover item={item} />
                  <div>
                    <p className="font-semibold text-slate-900">{item.bookTitle}</p>
                    {staff && <p className="text-xs text-slate-500">{item.availableCopies} available</p>}
                  </div>
                </div>
              </td>
              {staff && <td className="px-5 py-4">
                <p className="font-medium">{item.memberName}</p>
                <p className="text-xs text-slate-500">{item.memberEmail}</p>
              </td>}
              <td className="px-5 py-4">{new Date(item.requestedAt).toLocaleString()}</td>
              <td className="px-5 py-4"><StatusBadge value={item.status} /></td>
              <td className="max-w-xs px-5 py-4 text-slate-500">
                {item.status === 'Rejected'
                  ? item.rejectionReason || 'No reason provided.'
                  : item.reviewedAt
                    ? `Reviewed ${new Date(item.reviewedAt).toLocaleDateString()}${item.reviewedBy ? ` by ${item.reviewedBy}` : ''}`
                    : 'Waiting for review'}
              </td>
              <td className="px-5 py-4">
                <div className="flex justify-end gap-2">
                  {staff && item.status === 'Pending' && <>
                    <button disabled={busyId === item.id} className="btn-primary px-3 py-2 text-xs" onClick={() => approve(item.id)}>
                      <Check size={15} />Approve
                    </button>
                    <button disabled={busyId === item.id} className="btn-danger px-3 py-2 text-xs" onClick={() => reject(item.id)}>
                      <X size={15} />Reject
                    </button>
                  </>}
                  {!staff && item.status === 'Pending' && <button disabled={busyId === item.id} className="btn-danger px-3 py-2 text-xs" onClick={() => cancel(item.id)}>
                    <Trash2 size={15} />Cancel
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
