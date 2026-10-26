import { motion } from 'framer-motion'
import { AlertTriangle, Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom'
import { useAuth } from '../AuthContext'
import { LogoMark } from '../../components/ui/Logo'
import { isSupabaseConfigured } from '../../lib/supabase'
import { Btn } from '../components/ui'

export default function Login() {
  const { session, isAdmin, loading, signIn } = useAuth()
  const navigate = useNavigate()
  const location = useLocation()
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  if (!loading && session && isAdmin) return <Navigate to="/admin" replace />

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    const err = await signIn(email, password)
    setBusy(false)
    if (err) setError(err)
    else navigate((location.state as { from?: string } | null)?.from ?? '/admin', { replace: true })
  }

  return (
    <div className="relative grid min-h-screen place-items-center overflow-hidden bg-void px-4">
      <div className="pointer-events-none absolute inset-0 grid-bg opacity-30 [mask-image:radial-gradient(ellipse_at_center,black,transparent_70%)]" />
      <div className="pointer-events-none absolute left-1/4 top-1/4 h-80 w-80 rounded-full bg-cyan/15 blur-[120px]" />
      <div className="pointer-events-none absolute bottom-1/4 right-1/4 h-80 w-80 rounded-full bg-magenta/15 blur-[120px]" />
      <motion.form
        onSubmit={submit}
        initial={{ opacity: 0, y: 24, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
        className="glass relative w-full max-w-md p-8 md:p-10"
      >
        <div className="flex flex-col items-center text-center">
          <LogoMark size={64} />
          <h1 className="mt-5 font-display text-2xl font-black uppercase tracking-tight text-white">Command Center</h1>
          <p className="mt-1 text-sm text-mute">SHAKTI X ARENA · Admin access only</p>
        </div>

        {!isSupabaseConfigured && (
          <p className="mt-6 rounded-xl border border-amber-400/40 bg-amber-400/10 p-3 text-xs text-amber-100">
            Supabase isn’t configured yet. Add your keys to <code>.env</code> and restart — see README.
          </p>
        )}

        <div className="mt-8 space-y-4">
          <label className="block">
            <span className="label">Email</span>
            <span className="relative block">
              <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-mute" />
              <input type="email" required autoComplete="username" value={email} onChange={(e) => setEmail(e.target.value)} className="field !pl-10" placeholder="admin@example.com" />
            </span>
          </label>
          <label className="block">
            <span className="label">Password</span>
            <span className="relative block">
              <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-mute" />
              <input type={show ? 'text' : 'password'} required autoComplete="current-password" value={password} onChange={(e) => setPassword(e.target.value)} className="field !px-10" placeholder="••••••••" />
              <button type="button" onClick={() => setShow((s) => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-mute hover:text-white" aria-label={show ? 'Hide password' : 'Show password'}>
                {show ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </span>
          </label>
        </div>

        {error && (
          <p role="alert" className="mt-4 flex items-start gap-2 rounded-xl border border-magenta/50 bg-magenta/10 p-3 text-sm text-white">
            <AlertTriangle size={16} className="mt-0.5 shrink-0 text-magenta" /> {error}
          </p>
        )}

        <Btn type="submit" loading={busy} className="mt-6 w-full !py-3">
          Sign in
        </Btn>
        <Link to="/" className="mt-6 block text-center text-xs text-mute hover:text-cyan">
          ← Back to website
        </Link>
      </motion.form>
    </div>
  )
}
