import { useState } from 'react'
import { login } from '../api/auth'
import { useAuth } from '../stores/auth'
import { useCartStore } from '../stores/cart'
import GoogleButton from './GoogleButton.jsx'
import '../styles/Auth.css'

import { localePath } from '../i18n/routing'
import { getT } from '../i18n/ui'

export default function LoginForm({ lang = 'es'}) {
  const t = getT(lang)

  const setUser = useAuth((s) => s.setUser)
  const [form, setForm] = useState({ email: '', password: '' })
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)

  function handleChange(e) {
    const { name, value } = e.target
    setForm((prev) => ({ ...prev, [name]: value }))
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const user = await login(form.email, form.password)
      setUser(user)
      await useCartStore.getState().loadFromServer()
      window.location.href = user.rol === 'Admin' ? '/admin' : '/'
    } catch (err) {
      setError(err.message || 'No se pudo iniciar sesión')
      setLoading(false)
    }
  }

  return (
    <div className="container auth-page">
      <h1 className="auth-page__title">{t('login.login')}</h1>

      <form className="auth-form" onSubmit={handleSubmit}>
        <div className="auth-form__field">
          <label htmlFor="email">{t('login.email')}</label>
          <input id="email" name="email" type="email" required autoComplete="email" value={form.email} onChange={handleChange} />
        </div>
        <div className="auth-form__field">
          <label htmlFor="password">{t('login.pswd')}</label>
          <input id="password" name="password" type="password" required autoComplete="current-password" value={form.password} onChange={handleChange} />
        </div>

        {error && <p className="auth-form__error" role="alert">{error}</p>}

        <button type="submit" className="btn btn-primary auth-form__submit" disabled={loading}>
          {loading ? `${t('login.goIn')}`: `${t('login.ent')}`}
        </button>
      </form>

      <p className="auth-page__divider">{t('login.or')}</p>
      <GoogleButton lang={lang} />

      <p className="auth-page__switch">
        {t('login.noAc')} <a href={localePath('/registro', lang)}>{t('login.reg')}</a>
      </p>
    </div>
  )
}