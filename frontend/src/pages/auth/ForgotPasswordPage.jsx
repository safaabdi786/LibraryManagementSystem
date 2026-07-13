import { useState } from 'react'
import { Link } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import AuthShell from '../../components/AuthShell'
import api, { getErrorMessage } from '../../api/client'

export default function ForgotPasswordPage() {
  const { register, handleSubmit } = useForm()
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')
  const submit = async (values) => {
    setError('')
    try { const { data } = await api.post('/auth/forgot-password', values); setResult(data) } catch (e) { setError(getErrorMessage(e)) }
  }
  return <AuthShell title="Forgot password" subtitle="Generate a password reset token.">
    {error && <div className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}
    {result ? <div className="space-y-4"><div className="rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800">{result.message}</div>{result.resetToken && <div><label className="label">Development reset token</label><textarea className="input min-h-24" readOnly value={result.resetToken} /><Link className="btn-primary mt-3 w-full" to={`/reset-password?token=${result.resetToken}`}>Continue to reset</Link></div>}</div> : <form className="space-y-4" onSubmit={handleSubmit(submit)}><div><label className="label">Email</label><input className="input" type="email" {...register('email', { required: true })} /></div><button className="btn-primary w-full">Generate reset token</button></form>}
    <p className="mt-6 text-center text-sm"><Link className="font-semibold text-indigo-600" to="/login">Back to login</Link></p>
  </AuthShell>
}
