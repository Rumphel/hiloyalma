
import React from 'react'
import { languages, getT } from '../i18n/ui'

export default function LanguageSwitcher({ lang = 'es' }) {
  const t = getT(lang)

  const hrefFor = (code) => {
    const url = new URL(window.location.href)
    url.searchParams.set('lang', code)

    return url.pathname + url.search
  }

  return (
    <nav className="lang-switcher" aria-label={t('nav.language')}>
      {Object.entries(languages).map(([code, label]) => (
        <a
          key={code}
          href={hrefFor(code)}
          hrefLang={code}
          lang={code}
          title={label}
          aria-label={label}
          aria-current={code === lang ? 'true' : undefined}
          className={`lang-switcher__link ${code === lang ? 'is-active' : ''}`}
        >
          {code.toUpperCase()}
        </a>
      ))}

      <style>{`
        .lang-switcher {
          display: inline-flex;
          border: 1px solid var(--color-line-strong);
          border-radius: 999px;
          overflow: hidden;
        }

        .lang-switcher__link {
          min-width: 40px;
          padding: 8px 12px;
          text-align: center;
          font-size: 13px;
          font-weight: 700;
          text-decoration: none;
          color: var(--color-ink-soft);
        }

        .lang-switcher__link.is-active {
          background: var(--color-thread);
          color: var(--color-paper-soft);
        }
      `}</style>
    </nav>
  )
}