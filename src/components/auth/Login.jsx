
import { useState } from 'react'
import { supabase } from '../../supabaseClient'

export default function Login({ onSignUp }) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

 
async function handleSubmit(e) {
  e.preventDefault()
  setError('')
  setLoading(true)

  try {
    const { data, error } = await supabase.auth.signInWithPassword({
      email,
      password,
    })

    if (error) throw error

    const pendingAvatar = localStorage.getItem('pendingAvatar')
    const pendingEmail = localStorage.getItem('pendingAvatarEmail')

    if (
      pendingAvatar &&
      pendingEmail === email.trim().toLowerCase()
    ) {
      const response = await fetch(pendingAvatar)
      if (!response.ok) throw new Error('Could not read saved avatar.')

      const blob = await response.blob()
      const extension = blob.type.split('/')[1] || 'png'
      const filePath = `${data.user.id}/avatar.${extension}`

      const { error: uploadError } = await supabase.storage
        .from('Avatars')
        .upload(filePath, blob, {
          upsert: true,
          contentType: blob.type,
        })

      if (uploadError) throw uploadError

      const { error: updateError } = await supabase.auth.updateUser({
        data: { avatar_path: filePath },
      })

      if (updateError) throw updateError

      localStorage.removeItem('pendingAvatar')
      localStorage.removeItem('pendingAvatarEmail')
    }
  } catch (err) {
    setError(err.message)
  } finally {
    setLoading(false)
  }
}

  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>
        <div className="auth-heading">
          <h1>HUSTLE<span>CHESS</span></h1>
          <p>Welcome back. Your next move awaits.</p>
        </div>

        <div className="auth-field">
          <label>Email address</label>
          <input
            type="email"
            placeholder="you@example.com"
            value={email}
            onChange={e => setEmail(e.target.value)}
            required
          />
        </div>

        <div className="auth-field">
          <label>Password</label>
          <input
            type="password"
            placeholder="Your password"
            value={password}
            onChange={e => setPassword(e.target.value)}
            required
          />
        </div>

        {error && <p className="auth-error">{error}</p>}

        <button type="submit" className="auth-submit" disabled={loading}>
          {loading ? 'Signing in...' : 'Sign in'}
        </button>

        <p className="auth-footer">
          New to Hustle Chess?{' '}
          <button type="button" onClick={onSignUp}>
            Create account
          </button>
        </p>
      </form>
    </main>
  )
}
