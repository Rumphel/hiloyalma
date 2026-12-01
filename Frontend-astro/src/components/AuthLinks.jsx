import { useEffect } from 'react'
import { useAuth } from '../stores/auth'
import { useCartStore } from '../stores/cart'
import { getMe } from '../api/auth'

import { localePath } from '../i18n/routing'
import { getT } from '../i18n/ui'

export default function AuthLinks({ lang = 'es'}) {
  const t = getT(lang)

  const user = useAuth((s) => s.user)
  const logout = useAuth((s) => s.logout)
  const clearCart = useCartStore((s) => s.clearCart)

  function handleLogout() {
    logout()
    clearCart()
  }

  useEffect(() => {
    if (!user?.token) return
    getMe(user.token)
      .then((me) => {
        if (me === null) handleLogout()
      })
      .catch(() => {})
  }, [])

  if (!user) {
    return (
      <div className="topbar__auth">
        <a href="/login" className="topbar__nav-link">{t('auth.login')}</a>
        <a href="/ordenes" className="topbar__nav-link">{t('auth.myOrders')}</a>
        <a href="/registro" className="topbar__nav-link">{t('auth.register')}</a>
      </div>
    )
  }

  return (
    <div className="topbar__auth">
      <span className="topbar__user">{t('auth.heyThere')} {user.username}</span>
      <a href="/ordenes" className="topbar__nav-link">{t('auth.myOrders')}</a>
      {user?.rol === 'Admin' && (
        <a href="/admin" className="topbar__nav-link">{t('auth.admin')}</a>
        )}
      <button type="button" className="topbar__logout" onClick={handleLogout}>{t('auth.out')}</button>
    </div>
  )
}