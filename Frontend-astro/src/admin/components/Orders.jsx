import React, { useEffect, useState } from 'react'
import { getAdminOrders, updateOrderStatus } from '../api/admin'
import { ORDER_STATUSES, STATUS_LABELS } from '../lib/config'

import { localePath } from '../../i18n/routing.js'
import { getT } from '../../i18n/ui'

export default function Orders({ lang = "es" }) {
  const t = getT(lang)

  const [orders, setOrders] = useState([])
  const [error, setError] = useState('')

  async function load() {
    try {
      setOrders(await getAdminOrders())
    } catch (e) {
      setError(e.message)
    }
  }

  useEffect(() => {
    load()
  }, [])

  async function change(o, status) {
    if (status === o.status) return
    try {
      await updateOrderStatus(o.id, status)
      load()
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <div className="grid">
      {error && <div className="alert">{error}</div>}

      <div className="card table-wrap">
        <table className="table">
          <thead>
            <tr>
              <th>{t('orders.client')}</th>
              <th>{t('orders.date')}</th>
              <th>{t('orders.total')}</th>
              <th>{t('orders.state')}</th>
              <th>{t('orders.product')}</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((o) => (
              <tr key={o.id}>
                <td>{o.customerEmail || o.customerName || 'Sin correo'}</td>
                <td>{new Date(o.createdAt).toLocaleString('es-MX')}</td>
                <td>{o.total}</td>
                <td>
                  <select className={'status-select status-${o.status.toLowerCase()}'}
                    value={o.status}
                    onChange={(e) => change(o, e.target.value)}
                  >
                    {ORDER_STATUSES.map((s) => (
                      <option key={s} value={s}>{STATUS_LABELS[s] || s}</option>
                    ))}
                  </select>
                </td>
                <td>{o.items?.map((i) => `${i.name} x${i.quantity}`).join(', ') || '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>

        {!orders.length && <div className="empty">No hay órdenes.</div>}
      </div>
    </div>
  )
}