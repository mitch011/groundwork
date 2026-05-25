import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '../lib/supabase.js'
import { useAuth } from '../context/AuthContext.jsx'
import { useToast } from '../components/Toast.jsx'

const ROLE_COLOR = { admin: '#c084fc', foreman: '#38bdf8', crew: '#4ade80' }
const ROLE_BG    = { admin: 'rgba(192,132,252,.12)', foreman: 'rgba(56,189,248,.12)', crew: 'rgba(74,222,128,.12)' }

async function fetchProfiles() {
  const { data, error } = await supabase
    .from('profiles').select('*').order('created_at', { ascending: true })
  if (error) throw error
  return data
}

export default function Users() {
  const { user: me } = useAuth()
  const toast        = useToast()
  const queryClient  = useQueryClient()

  const { data: profiles = [], isLoading } = useQuery({
    queryKey: ['profiles'],
    queryFn:  fetchProfiles,
  })

  const updateRoleMut = useMutation({
    mutationFn: async ({ id, role }) => {
      const { error } = await supabase.from('profiles').update({ role }).eq('id', id)
      if (error) throw error
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['profiles'] })
      toast('Role updated', 'success')
    },
    onError: () => toast('Failed to update role — check RLS policy', 'error'),
  })

  if (isLoading) return (
    <div style={{ textAlign: 'center', padding: 60, color: 'var(--t1)', fontFamily: "'DM Mono',monospace", fontSize: 13 }}>
      Loading users…
    </div>
  )

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'baseline', gap: 12, marginBottom: 6 }}>
        <div style={{ fontFamily: "'Syne',sans-serif", fontSize: 16, fontWeight: 700 }}>Users & Roles</div>
        <div style={{ fontFamily: "'DM Mono',monospace", fontSize: 10, color: 'var(--t2)', background: 'var(--s1)', border: '1px solid var(--brd)', borderRadius: 20, padding: '2px 9px' }}>
          {profiles.length} member{profiles.length !== 1 ? 's' : ''}
        </div>
      </div>
      <div style={{ fontSize: 12, color: 'var(--t1)', marginBottom: 22 }}>
        Role changes take effect on next sign-in for active sessions.
      </div>

      <div className="table-wrap">
        <table>
          <thead>
            <tr>
              <th>User</th>
              <th>Email</th>
              <th>Role</th>
              <th>Joined</th>
            </tr>
          </thead>
          <tbody>
            {profiles.map(p => {
              const isSelf = p.id === me?.id
              const color  = ROLE_COLOR[p.role] ?? 'var(--t1)'
              const bg     = ROLE_BG[p.role]    ?? 'var(--s1)'
              return (
                <tr key={p.id} style={isSelf ? { background: 'rgba(74,222,128,.04)' } : {}}>
                  <td>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                      <div style={{ width: 34, height: 34, borderRadius: '50%', background: bg, border: `1px solid ${color}44`, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 14, color, fontWeight: 700, flexShrink: 0 }}>
                        {(p.full_name || p.email || '?')[0].toUpperCase()}
                      </div>
                      <div>
                        <div style={{ fontWeight: 500, fontSize: 13, color: 'var(--t0)' }}>
                          {p.full_name ?? <span style={{ color: 'var(--t2)', fontStyle: 'italic' }}>No name set</span>}
                        </div>
                        {isSelf && (
                          <div style={{ fontSize: 10, color: 'var(--grn)', fontFamily: "'DM Mono',monospace", letterSpacing: .5 }}>you</div>
                        )}
                      </div>
                    </div>
                  </td>
                  <td style={{ fontSize: 12, color: 'var(--t1)', fontFamily: "'DM Mono',monospace" }}>{p.email}</td>
                  <td>
                    {isSelf ? (
                      <span style={{ fontSize: 11, fontFamily: "'DM Mono',monospace", fontWeight: 700, padding: '3px 10px', borderRadius: 20, background: bg, color, border: `1px solid ${color}33` }}>
                        {p.role}
                      </span>
                    ) : (
                      <select
                        className="form-select"
                        style={{ fontSize: 12, padding: '5px 10px', color, width: 'auto', minWidth: 110 }}
                        value={p.role}
                        onChange={e => updateRoleMut.mutate({ id: p.id, role: e.target.value })}
                        disabled={updateRoleMut.isPending}
                      >
                        <option value="admin">Admin</option>
                        <option value="foreman">Foreman</option>
                        <option value="crew">Crew</option>
                      </select>
                    )}
                  </td>
                  <td style={{ fontSize: 11, color: 'var(--t2)', fontFamily: "'DM Mono',monospace" }}>
                    {new Date(p.created_at).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })}
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
