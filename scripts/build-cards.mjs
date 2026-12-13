// cards/*.md を読み、public/cards.json を生成する。
// 形式: [{ title, body, created, updated, pinned }]  （リンク/バックリンクは実行時にブラウザ側で計算）
import { readdirSync, readFileSync, statSync, writeFileSync, mkdirSync } from 'node:fs'
import { join, basename } from 'node:path'

const dir = 'cards'
mkdirSync('public', { recursive: true })

function parse(raw) {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw)
  if (!m) return { meta: {}, body: raw }
  const meta = {}
  for (const line of m[1].split(/\r?\n/)) {
    const kv = /^([A-Za-z_][\w-]*):\s*(.*)$/.exec(line)
    if (kv) meta[kv[1]] = kv[2].trim().replace(/^["']|["']$/g, '')
  }
  return { meta, body: m[2] }
}

const cards = []
for (const f of readdirSync(dir)) {
  if (!f.endsWith('.md')) continue
  const path = join(dir, f)
  const { meta, body } = parse(readFileSync(path, 'utf8'))
  if (meta.draft === 'true') continue
  const mtime = statSync(path).mtime.toISOString()
  cards.push({
    title: basename(f, '.md').normalize('NFC'),
    body: body.replace(/^\s+/, ''),
    created: meta.created || mtime,
    updated: meta.updated || meta.created || mtime,
    pinned: meta.pinned === 'true',
  })
}
cards.sort((a, b) => b.updated.localeCompare(a.updated))
writeFileSync('public/cards.json', JSON.stringify(cards))
console.log(`cards.json: ${cards.length} cards`)
