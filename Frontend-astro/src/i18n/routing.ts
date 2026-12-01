import { defaultLang, type Lang } from './ui'

export const langFromPath = (_pathname?: string): Lang => defaultLang
export const stripLang = (pathname: string) => pathname

//los enlaces son los mismos porque ya viaja en una galleta
export function localePath(path: string, _lang?: Lang): string {
  return path.startsWith('/') ? path : `/${path}`
}