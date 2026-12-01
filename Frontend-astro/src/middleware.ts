import { defineMiddleware } from 'astro:middleware'

const LANGS = ['es', 'en'] as const
type Lang = (typeof LANGS)[number]
const isLang = (value: unknown): value is Lang => LANGS.includes(value as Lang)

export const onRequest = defineMiddleware(async (context, next) => {
  const fromQuery = context.url.searchParams.get('lang')
  const fromCookie = context.cookies.get('lang')?.value

  //la prioridad de la flag al español pero pues cambiamos y la madre
  let lang: Lang = 'es'
  if (isLang(fromQuery)) {
    lang = fromQuery
    context.cookies.set('lang', lang, {
      path: '/',
      maxAge: 60 * 60 * 24 * 365,
      sameSite: 'lax',
      secure: context.url.protocol === 'https:',
    })
  } else if (isLang(fromCookie)) {
    lang = fromCookie
  }

  context.locals.lang = lang

  const response = await next()

  //se cambia el html
  try {
    const cacheControl = response.headers.get('Cache-Control')
    if (cacheControl?.includes('public')) {
      response.headers.set('Cache-Control', cacheControl.replace('public', 'private'))
    }
    response.headers.append('Vary', 'Cookie')
  } catch {
    //respuestas con encabezados de solo lectura
  }

  return response
})