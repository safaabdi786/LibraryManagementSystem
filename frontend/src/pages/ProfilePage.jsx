import { useEffect, useState } from 'react'
import { KeyRound, Save, UserCircle } from 'lucide-react'
import api, { getErrorMessage } from '../api/client'
import LoadingSpinner from '../components/LoadingSpinner'
import PageHeader from '../components/PageHeader'
import { useAuth } from '../context/AuthContext'

export default function ProfilePage() {
  const { updateLocalUser } = useAuth()
  const [profile, setProfile] = useState(null); const [password, setPassword] = useState({ currentPassword: '', newPassword: '' }); const [message, setMessage] = useState(''); const [error, setError] = useState('')
  useEffect(() => { api.get('/profile').then((r) => setProfile(r.data)).catch((e) => setError(getErrorMessage(e))) }, [])
  if (!profile && !error) return <LoadingSpinner />
  const saveProfile = async (e) => { e.preventDefault(); setError(''); try { const { data } = await api.put('/profile', { fullName: profile.fullName, phone: profile.phone, address: profile.address }); updateLocalUser({ fullName: profile.fullName, phone: profile.phone, address: profile.address }); setMessage(data.message) } catch (e) { setError(getErrorMessage(e)) } }
  const changePassword = async (e) => { e.preventDefault(); setError(''); try { const { data } = await api.post('/profile/change-password', password); setMessage(data.message); setPassword({ currentPassword: '', newPassword: '' }) } catch (e) { setError(getErrorMessage(e)) } }
  return <>
    <PageHeader title="User Profile" description="Update your personal information and password." />
    {message && <div className="mb-5 rounded-xl bg-emerald-50 p-4 text-emerald-700">{message}</div>}{error && <div className="mb-5 rounded-xl bg-red-50 p-4 text-red-700">{error}</div>}
    <div className="grid gap-6 xl:grid-cols-2"><form className="card p-6" onSubmit={saveProfile}><div className="mb-5 flex items-center gap-3"><div className="rounded-xl bg-indigo-100 p-3 text-indigo-600"><UserCircle /></div><div><h2 className="font-bold">Profile Information</h2><p className="text-sm text-slate-500">Role: {profile.role}</p></div></div><div className="space-y-4"><div><label className="label">Full name</label><input className="input" required value={profile.fullName} onChange={(e) => setProfile({ ...profile, fullName: e.target.value })} /></div><div><label className="label">Email</label><input className="input bg-slate-100" disabled value={profile.email} /></div><div><label className="label">Phone</label><input className="input" value={profile.phone || ''} onChange={(e) => setProfile({ ...profile, phone: e.target.value })} /></div><div><label className="label">Address</label><textarea className="input min-h-24" value={profile.address || ''} onChange={(e) => setProfile({ ...profile, address: e.target.value })} /></div></div><button className="btn-primary mt-5"><Save size={18} />Update Profile</button></form><form className="card h-fit p-6" onSubmit={changePassword}><div className="mb-5 flex items-center gap-3"><div className="rounded-xl bg-violet-100 p-3 text-violet-600"><KeyRound /></div><div><h2 className="font-bold">Change Password</h2><p className="text-sm text-slate-500">Use at least six characters.</p></div></div><div className="space-y-4"><div><label className="label">Current password</label><input className="input" type="password" required value={password.currentPassword} onChange={(e) => setPassword({ ...password, currentPassword: e.target.value })} /></div><div><label className="label">New password</label><input className="input" type="password" minLength="6" required value={password.newPassword} onChange={(e) => setPassword({ ...password, newPassword: e.target.value })} /></div></div><button className="btn-primary mt-5"><KeyRound size={18} />Change Password</button></form></div>
  </>
}
