import React, { useEffect, useState } from 'react'

import { localePath } from '../../i18n/routing.js'
import { getT } from '../../i18n/ui'

import {
  createCategory,
  deleteCategory,
  getCategories,
  updateCategory,
} from '../api/admin'

export default function Categories({ lang = 'es'}) {
  const t = getT(lang)

  const [items, setItems] = useState([])
  const [edit, setEdit] = useState(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const blank = { slug: '', name: '', description: '' }
  const [form, setForm] = useState(blank)

  async function load() {
    try {
      setItems(await getCategories())
    } catch (e) {
      setError(e.message)
    }
  }

  useEffect(() => {
    load()
  }, [])

  function open(c) {
    setEdit(c || null)
    setForm(
      c ? { slug: c.slug, name: c.name, description: c.description || '' } : blank
    )
  }

  async function save(e) {
    e.preventDefault()
    setBusy(true)
    try {
      if (edit) {
        await updateCategory(edit.id, {
          name: form.name,
          description: form.description,
        })
      } else {
        await createCategory(form)
      }
      open(null)
      load()
    } catch (e) {
      setError(e.message)
    } finally {
      setBusy(false)
    }
  }

  async function remove(c) {
    if (!confirm(`¿Eliminar ${c.name}?`)) return
    try {
      await deleteCategory(c.id)
      load()
    } catch (e) {
      setError(e.message)
    }
  }

  return (
    <div className="grid grid-2">
      <div className="card">
        <h2>{edit ? `${t('dashboard.edit')}` : `${t('dashboard.new')}`}</h2>
        {error && <div className="alert">{error}</div>}

        <form className="form" onSubmit={save}>
          <div className="field">
            <label>Slug</label>
            <input
              value={form.slug}
              disabled={!!edit}
              onChange={(e) => setForm({ ...form, slug: e.target.value })}
              required
            />
          </div>

          <div className="field">
            <label>{t('dashboard.name')}</label>
            <input
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              required
            />
          </div>

          <div className="field">
            <label>{t('dashboard.description')}</label>
            <textarea
              value={form.description}
              onChange={(e) =>
                setForm({ ...form, description: e.target.value })
              }
            />
          </div>

          <div className="actions">
            <button className="btn" disabled={busy}>
              {busy ? `${t('dashboard.saving')}` : `${t('dashboard.save')}`}
            </button>
            {edit && (
              <button
                type="button"
                className="btn secondary"
                onClick={() => open(null)}
              >
                {t('dashboard.cancel')}
              </button>
            )}
          </div>
        </form>
      </div>

      <div className="card table-wrap">
        <h2>{t('dashboard.cats')}</h2>
        <table className="table">
          <thead>
            <tr>
              <th>{t('dashboard.name')}</th>
              <th>Slug</th>
              <th>{t('dashboard.actions')}</th>
            </tr>
          </thead>
          <tbody>
            {items.map((c) => (
              <tr key={c.id}>
                <td>{c.name}</td>
                <td>{c.slug}</td>
                <td>
                  <div className="actions">
                    <button
                      className="btn secondary"
                      onClick={() => open(c)}
                    >
                      {t('dashboard.e')}
                    </button>
                    <button
                      className="btn danger"
                      onClick={() => remove(c)}
                    >
                      {t('dashboard.delete')}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}