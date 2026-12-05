export const DOC_COLORS = [
  { id: 'marine', label: 'Marine', side: '#2b2f45', accent: '#2b2f45' },
  { id: 'bordeaux', label: 'Bordeaux', side: '#4a1d2f', accent: '#8c2f4b' },
  { id: 'emeraude', label: 'Émeraude', side: '#123b36', accent: '#1f7a6b' },
  { id: 'violet', label: 'Violet', side: '#2d1f52', accent: '#6d4ad6' },
  { id: 'ardoise', label: 'Ardoise', side: '#1f2933', accent: '#d9480f' },
]
export type DocColor = (typeof DOC_COLORS)[number]
