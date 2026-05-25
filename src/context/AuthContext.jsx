import { createContext, useContext, useState, useEffect } from 'react'
import { supabase } from '../lib/supabase.js'
import { queryClient } from '../lib/queryClient.js'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  async function loadProfile(userId) {
    const { data, error } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', userId)
      .single()

    if (data) { setProfile(data); return }

    // No row — user signed up before trigger was active, create one now
    if (error?.code === 'PGRST116') {
      const { data: { user } } = await supabase.auth.getUser()
      const { data: newProfile } = await supabase
        .from('profiles')
        .insert({
          id:        userId,
          email:     user?.email ?? '',
          full_name: user?.user_metadata?.full_name ?? '',
          role:      'crew',
        })
        .select()
        .single()
      setProfile(newProfile ?? null)
    }
    // Any other error: leave profile as-is rather than wiping it
  }

  // onAuthStateChange only sets session — no async data calls inside the callback
  useEffect(() => {
    const timeout = setTimeout(() => setLoading(false), 5000)

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      setSession(session)
      if (!session) {
        setProfile(null)
        queryClient.clear()
      }
      if (event === 'INITIAL_SESSION' || event === 'SIGNED_IN') {
        clearTimeout(timeout)
        setLoading(false)
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  // Load profile separately whenever the logged-in user changes
  useEffect(() => {
    if (session?.user?.id) loadProfile(session.user.id)
  }, [session?.user?.id])

  async function signIn(email, password) {
    const res = await supabase.auth.signInWithPassword({ email, password })
    return res
  }

  async function signUp(email, password, fullName) {
    const res = await supabase.auth.signUp({
      email,
      password,
      options: { data: { full_name: fullName } },
    })
    return res
  }

  async function refreshProfile() {
    if (session?.user?.id) await loadProfile(session.user.id)
  }

  async function signOut() {
    setSession(null)
    setProfile(null)
    queryClient.clear()
    try { await supabase.auth.signOut({ scope: 'local' }) } catch {}
    Object.keys(localStorage)
      .filter(k => k.startsWith('sb-') && k.endsWith('-auth-token'))
      .forEach(k => localStorage.removeItem(k))
  }

  const role      = profile?.role ?? 'crew'
  const isAdmin   = role === 'admin'
  const isForeman = role === 'admin' || role === 'foreman'

  return (
    <AuthContext.Provider value={{
      user: session?.user ?? null,
      profile,
      role,
      isAdmin,
      isForeman,
      loading,
      signIn,
      signUp,
      signOut,
      refreshProfile,
    }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  return useContext(AuthContext)
}
