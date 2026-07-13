const styles = {
  Borrowed: 'bg-blue-100 text-blue-700',
  Returned: 'bg-emerald-100 text-emerald-700',
  Overdue: 'bg-red-100 text-red-700',
  Pending: 'bg-amber-100 text-amber-700',
  Approved: 'bg-emerald-100 text-emerald-700',
  Rejected: 'bg-red-100 text-red-700',
  Paid: 'bg-emerald-100 text-emerald-700',
  Unpaid: 'bg-amber-100 text-amber-700',
  Active: 'bg-emerald-100 text-emerald-700',
  Inactive: 'bg-slate-200 text-slate-600',
}

export default function StatusBadge({ value }) {
  return <span className={`badge ${styles[value] || 'bg-slate-100 text-slate-700'}`}>{value}</span>
}
