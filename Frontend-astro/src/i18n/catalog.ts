import type { Lang } from './ui'

const categories: Record<string, { name: string; description?: string }> = {
  Figuras: { name: 'Figures', description: 'Plush figures, ideal for gifts or colections.' },
  Llaveros: { name: 'Keychains', description: 'Small pieces for backpack, bag or keys.' },
  Decoración: { name: 'Decoration', description: 'Pieces for drawers, desk or walls.' },
}

export function localizeCategory<T extends { name: string; description?: string }>(category: T, lang: Lang): T {
  if (lang === 'es') return category
  const tr = categories[category.name]
  return {
    ...category,
    name: tr?.name ?? category.name,
    description: tr?.description ?? category.description,
  }
}