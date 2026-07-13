import { useEffect, useState } from 'react'
import { Edit3, Plus, Save, Trash2, X } from 'lucide-react'
import api, { getErrorMessage } from '../api/client'
import ConfirmButton from './ConfirmButton'
import EmptyState from './EmptyState'
import LoadingSpinner from './LoadingSpinner'
import PageHeader from './PageHeader'
import { useAuth } from '../context/AuthContext'

export default function SimpleCrudPage({ title, description, endpoint, primaryLabel, secondaryLabel, secondaryKey }) {
  const entityLabel = title.endsWith('ies') ? `${title.slice(0, -3)}y` : title.slice(0, -1)
  const { user } = useAuth()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState({ name: '', [secondaryKey]: '' })
  const [saving, setSaving] = useState(false)

  const load = async () => {
    setLoading(true)
    try { const { data } = await api.get(endpoint); setItems(data); setError('') }
    catch (e) { setError(getErrorMessage(e)) }
    finally { setLoading(false) }
  }
  useEffect(() => { load() }, [])

  const openNew = () => { setEditing('new'); setForm({ name: '', [secondaryKey]: '' }) }
  const openEdit = (item) => { setEditing(item.id); setForm({ name: item.name, [secondaryKey]: item[secondaryKey] || '' }) }
  const save = async (e) => {
    e.preventDefault(); setSaving(true); setError('')
    try {
      if (editing === 'new') await api.post(endpoint, form)
      else await api.put(`${endpoint}/${editing}`, form)
      setEditing(null); await load()
    } catch (e) { setError(getErrorMessage(e)) } finally { setSaving(false) }
  }
  const remove = async (id) => { try { await api.delete(`${endpoint}/${id}`); await load() } catch (e) { alert(getErrorMessage(e)) } }

  return <>
    <PageHeader title={title} description={description} action={<button className="btn-primary" onClick={openNew}><Plus size={18} />Add {entityLabel}</button>} />
    {error && <div className="mb-5 rounded-xl bg-red-50 p-4 text-red-700">{error}</div>}
    {editing && <form onSubmit={save} className="card mb-6 p-5"><div className="mb-4 flex items-center justify-between"><h2 className="font-bold">{editing === 'new' ? `Add ${entityLabel}` : `Edit ${entityLabel}`}</h2><button type="button" onClick={() => setEditing(null)}><X size={20} /></button></div><div className="grid gap-4 md:grid-cols-2"><div><label className="label">{primaryLabel}</label><input className="input" required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div><div><label className="label">{secondaryLabel}</label><textarea className="input min-h-24" value={form[secondaryKey]} onChange={(e) => setForm({ ...form, [secondaryKey]: e.target.value })} /></div></div><button className="btn-primary mt-4" disabled={saving}><Save size={18} />{saving ? 'Saving...' : 'Save'}</button></form>}
    <div className="card overflow-hidden">{loading ? <LoadingSpinner /> : !items.length ? <EmptyState title={`No ${title.toLowerCase()} found`} /> : <div className="overflow-x-auto"><table className="min-w-full text-sm"><thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">{primaryLabel}</th><th className="px-5 py-3">{secondaryLabel}</th><th className="px-5 py-3">Books</th><th className="px-5 py-3 text-right">Actions</th></tr></thead><tbody className="divide-y">{items.map((item) => <tr key={item.id}><td className="px-5 py-4 font-semibold">{item.name}</td><td className="max-w-xl px-5 py-4 text-slate-500">{item[secondaryKey] || '—'}</td><td className="px-5 py-4">{item.bookCount}</td><td className="px-5 py-4"><div className="flex justify-end gap-2"><button className="btn-secondary px-3 py-2" onClick={() => openEdit(item)}><Edit3 size={16} /></button>{user.role === 'Admin' && <ConfirmButton className="btn-danger px-3 py-2" onConfirm={() => remove(item.id)}><Trash2 size={16} /></ConfirmButton>}</div></td></tr>)}</tbody></table></div>}</div>
  </>
}
