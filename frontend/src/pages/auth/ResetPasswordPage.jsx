import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import AuthShell from '../../components/AuthShell'
import api, { getErrorMessage } from '../../api/client'

export default function ResetPasswordPage() {
  const [params] = useSearchParams()
  const { register, handleSubmit } = useForm({ defaultValues: { token: params.get('token') || '' } })
  const [message, setMessage] = useState('')
  const [error, setError] = useState('')
  const submit = async (values) => { setError(''); try { const { data } = await api.post('/auth/reset-password', values); setMessage(data.message) } catch (e) { setError(getErrorMessage(e)) } }
  return <AuthShell title="Reset password" subtitle="Enter the token and choose a new password.">
    {message ? <div className="rounded-xl bg-emerald-50 p-4 text-emerald-800">{message}<Link className="btn-primary mt-4 w-full" to="/login">Sign in</Link></div> : <form className="space-y-4" onSubmit={handleSubmit(submit)}>{error && <div className="rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}<div><label className="label">Reset token</label><textarea className="input min-h-24" {...register('token', { required: true })} /></div><div><label className="label">New password</label><input className="input" type="password" {...register('newPassword', { required: true, minLength: 6 })} /></div><button className="btn-primary w-full">Reset password</button></form>}
  </AuthShell>
}
