import React, { useEffect, useMemo, useRef, useState } from 'react'
import { useAuth } from '../../stores/auth'
import { useCartStore } from '../../stores/cart'
import Dashboard from './Dashboard.jsx'
import Products from './Products.jsx'
import Categories from './Categories.jsx'
import Orders from './Orders.jsx'
import Graphs from './Graphs.jsx'
import Inventory from './Inventory.jsx'

import LanguageSwitcher from '../../components/LanguageSwitcher.jsx'

import { localePath } from '../../i18n/routing.js'
import { getT } from '../../i18n/ui'

const links = [
  ['dashboard', 'adminapp.dash'],
  ['products', 'adminapp.prod'],
  ['categories', 'adminapp.cat'],
  ['orders', 'adminapp.ord'],
  ['graphs', 'adminapp.grap'],
  ['inventory', 'adminapp.inv'],
]

export default function AdminApp({ lang = 'es'}) {
  const t = getT(lang)
  const user = useAuth((s) => s.user)
  const logout = useAuth((s) => s.logout)
  const clearCart = useCartStore((s) => s.clearCart)
  const [section, setSection] = useState('dashboard')
  const saliendo = useRef(false)

  const esAdmin = user?.rol === 'Admin'

  useEffect(() => {
    if (saliendo.current) return
    if (!user) window.location.href = '/login'
    else if (!esAdmin) window.location.href = '/'
  }, [user, esAdmin])

  //const current = useMemo(() => t(links.find((x) => x[0] === section)?.[1] || 'Dashboard'), [section, lang])
  const currentKey = links.find(([id]) => id === section)?.[1]
  const current = t(currentKey || 'adminapp.dash')

  if (!esAdmin) return null

  function handleLogout() {
    saliendo.current = true
    logout()
    clearCart()
    window.location.href = '/'
  }

  return (
    <div className="admin-shell">
      <aside className="sidebar">
        <div className="brand">Hilo y Alma <span> <br></br>{t('auth.admin')}</span></div>
        <nav className="nav">
          {links.map(([id, key]) => (
            <a href={`#${id}`} className={section === id ? 'active' : ''} onClick={(e) => { e.preventDefault(); setSection(id) }} key={id}>{t(key)}</a>
          ))}
        </nav>
      </aside>
      <main className="main">
        <div className="mobile-nav">
          {links.map(([id, key]) => (
            <button className="btn secondary" onClick={() => setSection(id)} key={id}>{t(key)}</button>
          ))}
        </div>
        <div className="topbar">
          <h1>{current}</h1>
          <LanguageSwitcher lang={lang}/>
          <a href="/" className="btn secondary">{t('adminapp.store')}</a>
          <button className="btn secondary" onClick={handleLogout}>{t('adminapp.log')}</button>
        </div>
        {section === 'dashboard' && <Dashboard lang={lang} />}
        {section === 'products' && <Products lang={lang} />}
        {section === 'categories' && <Categories lang={lang} />}
        {section === 'orders' && <Orders lang={lang} />}
        {section === 'graphs' && <Graphs lang={lang} />}
        {section === 'inventory' && <Inventory lang={lang} />}
      </main>
    </div>
  )
}