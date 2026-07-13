export default function StatCard({ title, value, icon: Icon, note }) {
  return (
    <div className="card p-5">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{title}</p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{value ?? 0}</p>
          {note && <p className="mt-2 text-xs text-slate-400">{note}</p>}
        </div>
        <div className="rounded-2xl bg-indigo-50 p-3 text-indigo-600"><Icon size={22} /></div>
      </div>
    </div>
  )
}
