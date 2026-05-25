import { useState, useEffect } from 'react'
import { useAuth } from '../context/AuthContext.jsx'

export default function Login() {
  const { signIn, signUp } = useAuth()
  const [mode,      setMode]      = useState('signin') // 'signin' | 'signup' | 'check_email'
  const [email,     setEmail]     = useState('')
  const [password,  setPassword]  = useState('')
  const [fullName,  setFullName]  = useState('')
  const [error,     setError]     = useState('')

  useEffect(() => {
    const hash = window.location.hash
    if (hash.includes('error=')) {
      const params = new URLSearchParams(hash.replace('#', ''))
      const desc = params.get('error_description')
      if (desc?.includes('expired')) {
        setError('That email link has expired. Request a new one by signing up again.')
      } else if (desc) {
        setError(decodeURIComponent(desc.replace(/\+/g, ' ')))
      }
      window.history.replaceState(null, '', window.location.pathname)
    }
  }, [])
  const [loading,   setLoading]   = useState(false)

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)

    if (mode === 'signup') {
      if (!fullName.trim()) { setError('Full name is required'); setLoading(false); return }
      const { error } = await signUp(email, password, fullName.trim())
      if (error) { setError(error.message); setLoading(false); return }
      setMode('check_email')
    } else {
      const { error } = await signIn(email, password)
      if (error) { setError(error.message); setLoading(false); return }
    }

    setLoading(false)
  }

  return (
    <div style={{
      minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center',
      background: 'var(--bg)', padding: 24,
    }}>
      <div style={{
        width: '100%', maxWidth: 380,
        background: 'var(--s0)', border: '1px solid var(--brd)',
        borderRadius: 'var(--rl)', padding: '36px 32px',
        boxShadow: 'var(--sh)',
      }}>
        {/* Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 32 }}>
          <div style={{ width: 38, height: 38, background: 'linear-gradient(135deg,#4ade80,#16a34a)', borderRadius: 10, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 20 }}>🌿</div>
          <div>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 800, fontSize: 18, letterSpacing: '-.5px' }}>
              Ground<span style={{ color: 'var(--grn)' }}>Work</span>
            </div>
            <div style={{ fontSize: 10, color: 'var(--t2)', fontFamily: "'DM Mono',monospace", letterSpacing: 1, textTransform: 'uppercase' }}>
              Landscape Fleet
            </div>
          </div>
        </div>

        {mode === 'check_email' ? (
          <div style={{ textAlign: 'center' }}>
            <div style={{ fontSize: 36, marginBottom: 16 }}>📬</div>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 16, marginBottom: 8 }}>Check your email</div>
            <div style={{ fontSize: 13, color: 'var(--t1)', lineHeight: 1.6, marginBottom: 24 }}>
              We sent a confirmation link to <strong style={{ color: 'var(--t0)' }}>{email}</strong>. Click it to activate your account.
            </div>
            <button className="btn btn-ghost" style={{ width: '100%', justifyContent: 'center' }} onClick={() => setMode('signin')}>
              Back to sign in
            </button>
          </div>
        ) : (
          <>
            <div style={{ fontFamily: "'Syne',sans-serif", fontWeight: 700, fontSize: 18, marginBottom: 4 }}>
              {mode === 'signup' ? 'Create account' : 'Sign in'}
            </div>
            <div style={{ fontSize: 12, color: 'var(--t1)', marginBottom: 24 }}>
              {mode === 'signup' ? 'Join your team on GroundWork' : 'Welcome back'}
            </div>

            <form onSubmit={handleSubmit}>
              {mode === 'signup' && (
                <div className="form-group" style={{ marginBottom: 12 }}>
                  <label className="form-label">Full Name</label>
                  <input
                    className="form-input" type="text" placeholder="Your name"
                    value={fullName} onChange={e => setFullName(e.target.value)}
                    autoFocus
                  />
                </div>
              )}
              <div className="form-group" style={{ marginBottom: 12 }}>
                <label className="form-label">Email</label>
                <input
                  className="form-input" type="email" placeholder="you@company.com"
                  value={email} onChange={e => setEmail(e.target.value)}
                  autoFocus={mode === 'signin'}
                />
              </div>
              <div className="form-group" style={{ marginBottom: 20 }}>
                <label className="form-label">Password</label>
                <input
                  className="form-input" type="password" placeholder="••••••••"
                  value={password} onChange={e => setPassword(e.target.value)}
                />
              </div>

              {error && (
                <div style={{ background: 'var(--redd)', border: '1px solid rgba(248,113,113,.3)', borderRadius: 'var(--r)', padding: '10px 12px', fontSize: 12, color: 'var(--red)', marginBottom: 16 }}>
                  {error}
                </div>
              )}

              <button
                type="submit"
                className="btn btn-primary"
                style={{ width: '100%', justifyContent: 'center', padding: '10px 16px', fontSize: 14 }}
                disabled={loading}
              >
                {loading ? '…' : mode === 'signup' ? 'Create Account' : 'Sign In'}
              </button>
            </form>

            <div style={{ marginTop: 20, textAlign: 'center', fontSize: 12, color: 'var(--t1)' }}>
              {mode === 'signin' ? "Don't have an account? " : 'Already have an account? '}
              <button
                onClick={() => { setMode(mode === 'signin' ? 'signup' : 'signin'); setError('') }}
                style={{ background: 'none', border: 'none', color: 'var(--grn)', cursor: 'pointer', fontSize: 12, padding: 0, fontWeight: 500 }}
              >
                {mode === 'signin' ? 'Sign up' : 'Sign in'}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
