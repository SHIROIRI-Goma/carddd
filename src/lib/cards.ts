export type Card = {
  title: string
  body: string
  created: string
  updated: string
}

/** コードブロック/インラインコードを除いた本文（リンク抽出用） */
function stripCode(s: string): string {
  return s.replace(/```[\s\S]*?```/g, '').replace(/`[^`\n]*`/g, '')
}

export function extractLinks(body: string): string[] {
  const out = new Set<string>()
  for (const m of stripCode(body).matchAll(/\[\[([^\]\n]+)\]\]/g)) {
    const t = m[1].split('|')[0].trim().normalize('NFC')
    if (t) out.add(t)
  }
  return [...out]
}

export type Graph = {
  /** カード → そのカードが張っているリンク先（存在するカードのみ） */
  outgoing: Map<string, string[]>
  /** カード → そのカードを参照しているカード */
  backlinks: Map<string, string[]>
}

export function buildGraph(cards: Card[]): Graph {
  const titles = new Set(cards.map((c) => c.title))
  const outgoing = new Map<string, string[]>()
  const backlinks = new Map<string, string[]>()
  for (const c of cards) {
    const links = extractLinks(c.body).filter((t) => titles.has(t) && t !== c.title)
    outgoing.set(c.title, links)
    for (const t of links) {
      const list = backlinks.get(t) ?? []
      list.push(c.title)
      backlinks.set(t, list)
    }
  }
  return { outgoing, backlinks }
}

export function preview(body: string, max = 140): string {
  const text = body
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/\[\[([^\]|\n]+)\|([^\]\n]+)\]\]/g, '$2')
    .replace(/\[\[([^\]\n]+)\]\]/g, '$1')
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+\.)\s+/gm, '')
    .replace(/[*_`~]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
  return text.length > max ? text.slice(0, max) + '…' : text
}

/** タイトルとして使えるか。問題があればメッセージを返す */
export function validateTitle(title: string): string | null {
  const t = title.trim()
  if (!t) return 'Enter a title'
  if (/[\\/:*?"<>|\[\]#]/.test(t)) return 'Title contains a forbidden character: \\ / : * ? " < > | [ ] #'
  if (t.startsWith('.')) return 'Title cannot start with a dot'
  if (t.length > 100) return 'Title is too long (max 100 characters)'
  return null
}

export function fmtDate(iso: string): string {
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}.${p(d.getMonth() + 1)}.${p(d.getDate())}`
}
