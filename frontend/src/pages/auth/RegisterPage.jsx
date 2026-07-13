import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { UserPlus } from 'lucide-react'
import AuthShell from '../../components/AuthShell'
import { useAuth } from '../../context/AuthContext'
import { getErrorMessage } from '../../api/client'

export default function RegisterPage() {
  const { register, handleSubmit, watch, formState: { errors } } = useForm()
  const { register: registerUser, loading } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const password = watch('password')

  const submit = async (values) => {
    setError('')
    try {
      await registerUser({ fullName: values.fullName, email: values.email, phone: values.phone, password: values.password })
      navigate('/dashboard')
    } catch (e) { setError(getErrorMessage(e)) }
  }

  return (
    <AuthShell title="Member registration" subtitle="Create your library member account.">
      {error && <div className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <form className="space-y-4" onSubmit={handleSubmit(submit)}>
        <div><label className="label">Full name</label><input className="input" {...register('fullName', { required: 'Full name is required' })} />{errors.fullName && <p className="mt-1 text-xs text-red-600">{errors.fullName.message}</p>}</div>
        <div><label className="label">Email</label><input className="input" type="email" {...register('email', { required: 'Email is required' })} /></div>
        <div><label className="label">Phone</label><input className="input" {...register('phone')} /></div>
        <div className="grid gap-4 sm:grid-cols-2"><div><label className="label">Password</label><input className="input" type="password" {...register('password', { required: true, minLength: 6 })} /></div><div><label className="label">Confirm</label><input className="input" type="password" {...register('confirmPassword', { validate: (v) => v === password || 'Passwords do not match' })} />{errors.confirmPassword && <p className="mt-1 text-xs text-red-600">{errors.confirmPassword.message}</p>}</div></div>
        <button className="btn-primary w-full" disabled={loading}><UserPlus size={18} />{loading ? 'Creating...' : 'Create account'}</button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">Already registered? <Link className="font-semibold text-indigo-600" to="/login">Sign in</Link></p>
    </AuthShell>
  )
}
