import { useEffect, useState } from 'react'
import api, { getErrorMessage } from '../api/client'
import EmptyState from '../components/EmptyState'
import LoadingSpinner from '../components/LoadingSpinner'
import PageHeader from '../components/PageHeader'
import StatusBadge from '../components/StatusBadge'

const tabs = [
  { id: 'borrows', label: 'Borrow Report' },
  { id: 'overdue', label: 'Overdue Report' },
  { id: 'active-members', label: 'Active Members' },
  { id: 'most-borrowed', label: 'Most Borrowed Books' },
]

export default function ReportsPage() {
  const [tab, setTab] = useState('borrows'); const [rows, setRows] = useState([]); const [loading, setLoading] = useState(true); const [error, setError] = useState('')
  useEffect(() => { setLoading(true); api.get(`/reports/${tab}`).then((r) => { setRows(r.data); setError('') }).catch((e) => setError(getErrorMessage(e))).finally(() => setLoading(false)) }, [tab])
  return <>
    <PageHeader title="Reports" description="Operational reports for library activity." />
    <div className="mb-5 flex flex-wrap gap-2">{tabs.map((x) => <button key={x.id} onClick={() => setTab(x.id)} className={tab === x.id ? 'btn-primary' : 'btn-secondary'}>{x.label}</button>)}</div>
    {error && <div className="mb-5 rounded-xl bg-red-50 p-4 text-red-700">{error}</div>}
    <div className="card overflow-hidden">{loading ? <LoadingSpinner /> : !rows.length ? <EmptyState title="No report data" /> : <ReportTable tab={tab} rows={rows} />}</div>
  </>
}

function ReportTable({ tab, rows }) {
  if (tab === 'borrows') return <Table headers={['Book','Member','Borrowed','Due','Returned','Status']} rows={rows.map((x) => [x.bookTitle,x.memberName,date(x.borrowedAt),date(x.dueAt),x.returnedAt ? date(x.returnedAt) : '—',<StatusBadge value={x.status} />])} />
  if (tab === 'overdue') return <Table headers={['Book','Member','Email','Due','Overdue Days']} rows={rows.map((x) => [x.bookTitle,x.memberName,x.memberEmail,date(x.dueAt),x.overdueDays])} />
  if (tab === 'active-members') return <Table headers={['Member','Email','Phone','Total Borrows','Active Borrows']} rows={rows.map((x) => [x.fullName,x.email,x.phone || '—',x.totalBorrows,x.activeBorrows])} />
  return <Table headers={['Book','Author','Borrow Count','Available','Total']} rows={rows.map((x) => [x.title,x.authorName,x.borrowCount,x.availableCopies,x.totalCopies])} />
}
function Table({ headers, rows }) { return <div className="overflow-x-auto"><table className="min-w-full text-sm"><thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr>{headers.map((h) => <th key={h} className="px-5 py-3">{h}</th>)}</tr></thead><tbody className="divide-y">{rows.map((row, i) => <tr key={i}>{row.map((cell, j) => <td key={j} className={`px-5 py-4 ${j === 0 ? 'font-semibold' : ''}`}>{cell}</td>)}</tr>)}</tbody></table></div> }
const date = (value) => new Date(value).toLocaleDateString()
