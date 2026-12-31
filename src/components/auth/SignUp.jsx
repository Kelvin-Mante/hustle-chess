
import { useState } from 'react'
import { supabase } from '../../supabaseClient'

export default function SignUp({ onLogin }) {
  const [username, setUsername] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [avatar, setAvatar] = useState(null)
  const [preview, setPreview] = useState(null)
  const [error, setError] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [showConfirm, setShowConfirm] = useState(false)
const [loading, setLoading] = useState(false)
const [message, setMessage] = useState('')
  const usernameValid = /^[a-zA-Z0-9_]{3,20}$/.test(username)

  const checks = [
    password.length >= 8,
    /[A-Z]/.test(password),
    /[a-z]/.test(password),
    /[0-9]/.test(password),
    /[^A-Za-z0-9]/.test(password),
  ]

  const strength = checks.filter(Boolean).length

  const strengthLabel = [
    'Enter a password',
    'Very weak',
    'Weak',
    'Fair',
    'Good',
    'Strong',
  ][strength]

  function handleAvatar(e) {
    const file = e.target.files?.[0]
    if (!file) return

    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image.')
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setError('Image must be smaller than 5MB.')
      return
    }

    setAvatar(file)
    setPreview(URL.createObjectURL(file))
    setError('')
  }

async function handleSubmit(e) {
  e.preventDefault()
  setError('')
  setMessage('')

  if (!usernameValid) {
    setError('Username must be 3–20 characters and contain only letters, numbers or underscores.')
    return
  }

  if (strength < 4) {
    setError('Please create a stronger password.')
    return
  }

  if (password !== confirmPassword) {
    setError('Passwords do not match.')
    return
  }
  if (avatar) {
    localStorage.setItem('pendingAvatar', await new Promise((resolve, reject) => {
      const reader = new FileReader()
      reader.onload = () => resolve(reader.result)
      reader.onerror = reject
      reader.readAsDataURL(avatar)
    }))

    localStorage.setItem('pendingAvatarEmail', email.trim().toLowerCase())
  }
  setLoading(true)

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
   options: {
  emailRedirectTo: 'https://hustlechess.netlify.app',
  data: {
    username: username.trim(),
  },
},
  })

  setLoading(false)

  if (error) {
    setError(error.message)
    return
  }

  setMessage(
    data.session
      ? 'Account created successfully!'
      : 'Account created! Check your email to verify your account.'
  )
}
  return (
    <main className="auth-page">
      <form className="auth-card" onSubmit={handleSubmit}>

        <div className="auth-heading">
          <h1>HUSTLE<span>CHESS</span></h1>
          <p>Build your legacy. One move at a time.</p>
        </div>

        <label className="avatar-picker">
          {preview ? (
            <img src={preview} alt="Profile preview" />
          ) : (
            <span>+</span>
          )}
          <small>{preview ? 'Change photo' : 'Add profile picture'}</small>
          <input
            type="file"
            accept="image/png,image/jpeg,image/webp"
            onChange={handleAvatar}
            hidden
          />
        </label>

        <div className="auth-field">
          <label>Username</label>
          <input
            type="text"
            placeholder="Choose your chess identity"
            value={username}
            maxLength={20}
            onChange={e => setUsername(e.target.value.replace(/\s/g, ''))}
            required
          />
          {username && (
            <small className={usernameValid ? 'valid-text' : 'auth-error'}>
              {usernameValid
                ? '✓ Username format looks good'
                : '3–20 characters. Letters, numbers and underscores only.'}
            </small>
          )}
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
          <div className="password-wrap">
            <input
              type={showPassword ? 'text' : 'password'}
              placeholder="Create a strong password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowPassword(!showPassword)}
            >
              {showPassword ? 'Hide' : 'Show'}
            </button>
          </div>

          {password && (
            <div className={`strength-container strength-${strength}`}>
              <div className="strength-bars">
                {[1, 2, 3, 4, 5].map(n => (
                  <span
                    key={n}
                    className={n <= strength ? `strength-${strength}` : ''}
                  />
                ))}
              </div>
              <small>
                Password strength: <strong>{strengthLabel}</strong>
              </small>

              <div className="password-rules">
                <small>{checks[0] ? '✓' : '○'} 8+ characters</small>
                <small>{checks[1] ? '✓' : '○'} Uppercase letter</small>
                <small>{checks[2] ? '✓' : '○'} Lowercase letter</small>
                <small>{checks[3] ? '✓' : '○'} Number</small>
                <small>{checks[4] ? '✓' : '○'} Special character</small>
              </div>
            </div>
          )}
        </div>

        <div className="auth-field">
          <label>Confirm password</label>
          <div className="password-wrap">
            <input
              type={showConfirm ? 'text' : 'password'}
              placeholder="Repeat your password"
              value={confirmPassword}
              onChange={e => setConfirmPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="password-toggle"
              onClick={() => setShowConfirm(!showConfirm)}
            >
              {showConfirm ? 'Hide' : 'Show'}
            </button>
          </div>

          {confirmPassword && (
            <small className={
              password === confirmPassword ? 'valid-text' : 'auth-error'
            }>
              {password === confirmPassword
                ? '✓ Passwords match'
                : 'Passwords do not match'}
            </small>
          )}
        </div>

        {error && <p className="auth-error">{error}</p>}

        <button type="submit" className="auth-submit" disabled={loading}>
  {loading ? 'Creating account...' : 'Create account'}
</button>
{message && <p className="valid-text">{message}</p>}
        <p className="auth-footer">
          Already have an account?{' '}
          <button type="button" onClick={onLogin}>
            Sign in
          </button>
        </p>

      </form>
    </main>
  )
}
