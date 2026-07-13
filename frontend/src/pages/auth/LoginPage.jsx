import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { Eye, EyeOff, LogIn } from 'lucide-react'
import AuthShell from '../../components/AuthShell'
import { useAuth } from '../../context/AuthContext'
import { getErrorMessage } from '../../api/client'

export default function LoginPage() {
  const { register, handleSubmit, formState: { errors } } = useForm({ defaultValues: { email: 'admin@library.com', password: 'Admin@123' } })
  const { login, loading } = useAuth()
  const navigate = useNavigate()
  const [error, setError] = useState('')
  const [show, setShow] = useState(false)

  const submit = async (values) => {
    setError('')
    try { await login(values); navigate('/dashboard') } catch (e) { setError(getErrorMessage(e)) }
  }

  return (
    <AuthShell title="Sign in" subtitle="Access your library workspace.">
      {error && <div className="mb-4 rounded-xl bg-red-50 p-3 text-sm text-red-700">{error}</div>}
      <form className="space-y-4" onSubmit={handleSubmit(submit)}>
        <div><label className="label">Email</label><input className="input" type="email" {...register('email', { required: 'Email is required' })} />{errors.email && <p className="mt-1 text-xs text-red-600">{errors.email.message}</p>}</div>
        <div><div className="flex items-center justify-between"><label className="label">Password</label><Link className="mb-1.5 text-xs font-semibold text-indigo-600" to="/forgot-password">Forgot password?</Link></div><div className="relative"><input className="input pr-11" type={show ? 'text' : 'password'} {...register('password', { required: 'Password is required' })} /><button type="button" className="absolute right-3 top-2.5 text-slate-400" onClick={() => setShow(!show)}>{show ? <EyeOff size={19} /> : <Eye size={19} />}</button></div></div>
        <button className="btn-primary w-full" disabled={loading}><LogIn size={18} />{loading ? 'Signing in...' : 'Sign in'}</button>
      </form>
      <p className="mt-6 text-center text-sm text-slate-500">New member? <Link className="font-semibold text-indigo-600" to="/register">Create an account</Link></p>
      <div className="mt-6 rounded-xl bg-slate-50 p-3 text-xs text-slate-500"><strong>Demo Admin:</strong> admin@library.com / Admin@123</div>
    </AuthShell>
  )
}
