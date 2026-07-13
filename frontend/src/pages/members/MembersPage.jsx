import { useEffect, useState } from 'react'
import { Edit3, Eye, Plus, Search, Save, Trash2, X } from 'lucide-react'
import { Link } from 'react-router-dom'
import api, { getErrorMessage } from '../../api/client'
import ConfirmButton from '../../components/ConfirmButton'
import EmptyState from '../../components/EmptyState'
import LoadingSpinner from '../../components/LoadingSpinner'
import PageHeader from '../../components/PageHeader'
import StatusBadge from '../../components/StatusBadge'

const emptyForm = { fullName: '', email: '', password: '', phone: '', address: '', isActive: true }

export default function MembersPage() {
  const [members, setMembers] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null)
  const [form, setForm] = useState(emptyForm)
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const load = async () => { setLoading(true); try { const { data } = await api.get('/members', { params: { search: search || undefined } }); setMembers(data); setError('') } catch (e) { setError(getErrorMessage(e)) } finally { setLoading(false) } }
  useEffect(() => { load() }, [])
  const openNew = () => { setEditing('new'); setForm(emptyForm) }
  const openEdit = (m) => { setEditing(m.id); setForm({ fullName: m.fullName, phone: m.phone || '', address: m.address || '', isActive: m.isActive }) }
  const save = async (e) => { e.preventDefault(); setSaving(true); try { if (editing === 'new') await api.post('/members', form); else await api.put(`/members/${editing}`, form); setEditing(null); await load() } catch (e) { setError(getErrorMessage(e)) } finally { setSaving(false) } }
  const remove = async (id) => { try { await api.delete(`/members/${id}`); await load() } catch (e) { alert(getErrorMessage(e)) } }

  return <>
    <PageHeader title="Members" description="Register members and manage their library accounts." action={<button className="btn-primary" onClick={openNew}><Plus size={18} />Register Member</button>} />
    <form className="card mb-6 flex gap-3 p-4" onSubmit={(e) => { e.preventDefault(); load() }}><div className="relative flex-1"><Search size={18} className="absolute left-3 top-3 text-slate-400" /><input className="input pl-10" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search members..." /></div><button className="btn-secondary">Search</button></form>
    {error && <div className="mb-5 rounded-xl bg-red-50 p-4 text-red-700">{error}</div>}
    {editing && <form className="card mb-6 p-5" onSubmit={save}><div className="mb-4 flex justify-between"><h2 className="font-bold">{editing === 'new' ? 'Register Member' : 'Edit Member'}</h2><button type="button" onClick={() => setEditing(null)}><X size={20} /></button></div><div className="grid gap-4 md:grid-cols-2"><div><label className="label">Full name</label><input className="input" required value={form.fullName} onChange={(e) => setForm({ ...form, fullName: e.target.value })} /></div>{editing === 'new' && <><div><label className="label">Email</label><input className="input" type="email" required value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div><div><label className="label">Temporary password</label><input className="input" type="password" minLength="6" required value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div></>}<div><label className="label">Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div><div className="md:col-span-2"><label className="label">Address</label><input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>{editing !== 'new' && <label className="flex items-center gap-2 text-sm font-medium"><input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} /> Active account</label>}</div><button className="btn-primary mt-5" disabled={saving}><Save size={18} />{saving ? 'Saving...' : 'Save Member'}</button></form>}
    <div className="card overflow-hidden">{loading ? <LoadingSpinner /> : !members.length ? <EmptyState title="No members found" /> : <div className="overflow-x-auto"><table className="min-w-full text-sm"><thead className="bg-slate-50 text-left text-xs uppercase text-slate-500"><tr><th className="px-5 py-3">Member</th><th className="px-5 py-3">Phone</th><th className="px-5 py-3">Borrows</th><th className="px-5 py-3">Status</th><th className="px-5 py-3 text-right">Actions</th></tr></thead><tbody className="divide-y">{members.map((m) => <tr key={m.id}><td className="px-5 py-4"><p className="font-semibold">{m.fullName}</p><p className="text-xs text-slate-500">{m.email}</p></td><td className="px-5 py-4">{m.phone || '—'}</td><td className="px-5 py-4">{m.activeBorrows} active / {m.totalBorrows} total</td><td className="px-5 py-4"><StatusBadge value={m.isActive ? 'Active' : 'Inactive'} /></td><td className="px-5 py-4"><div className="flex justify-end gap-2"><Link className="btn-secondary px-3 py-2" to={`/members/${m.id}`}><Eye size={16} /></Link><button className="btn-secondary px-3 py-2" onClick={() => openEdit(m)}><Edit3 size={16} /></button><ConfirmButton className="btn-danger px-3 py-2" onConfirm={() => remove(m.id)}><Trash2 size={16} /></ConfirmButton></div></td></tr>)}</tbody></table></div>}</div>
  </>
}
