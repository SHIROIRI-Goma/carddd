import { readMigrated } from './storage'

export type Settings = { owner: string; repo: string; branch: string; token: string }

const KEY = 'soup.settings'
const OLD_KEY = 'cardnotes.settings'

/** GitHub Pages 上で動いている場合は owner/repo を URL から推測する */
function detectRepo(): Partial<Settings> {
  const m = /^([^.]+)\.github\.io$/.exec(location.hostname)
  const repo = location.pathname.split('/').filter(Boolean)[0]
  return m && repo ? { owner: m[1], repo } : {}
}

export function loadSettings(): Settings {
  const base: Settings = { owner: '', repo: '', branch: 'main', token: '', ...detectRepo() }
  try {
    const saved = JSON.parse(readMigrated(KEY, OLD_KEY) ?? '{}')
    // GitHub Pages 上では URL が正。リポジトリ名を変更しても、保存済みの古い名前に引きずられない
    return { ...base, ...saved, ...detectRepo() }
  } catch {
    return base
  }
}

export function saveSettings(s: Settings) {
  try {
    localStorage.setItem(KEY, JSON.stringify(s))
  } catch {
    /* ストレージが使えない環境では保存しない */
  }
}

export const isConfigured = (s: Settings) => !!(s.owner && s.repo && s.token)

const API = 'https://api.github.com'
const headers = (s: Settings) => ({
  Accept: 'application/vnd.github+json',
  Authorization: `Bearer ${s.token}`,
  'X-GitHub-Api-Version': '2022-11-28',
})
const pathOf = (title: string) => `cards/${encodeURIComponent(title)}.md`
const url = (s: Settings, title: string) =>
  `${API}/repos/${encodeURIComponent(s.owner)}/${encodeURIComponent(s.repo)}/contents/${pathOf(title)}`

function toB64(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) {
    bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  }
  return btoa(bin)
}
function fromB64(b64: string): string {
  const bin = atob(b64.replace(/\s/g, ''))
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}

async function fail(res: Response): Promise<never> {
  let detail = ''
  try {
    detail = (await res.json()).message ?? ''
  } catch { /* noop */ }
  if (res.status === 401) throw new Error('Authentication failed. Check your token.')
  if (res.status === 403 || res.status === 404)
    throw new Error(`Check permissions and repository name (${res.status} ${detail})`)
  if (res.status === 409 || res.status === 422)
    throw new Error(`Conflict while saving. Reload and try again (${res.status} ${detail})`)
  throw new Error(`GitHub API error ${res.status} ${detail}`)
}

export async function testAccess(s: Settings): Promise<string> {
  const res = await fetch(`${API}/repos/${s.owner}/${s.repo}`, { headers: headers(s), cache: 'no-store' })
  if (!res.ok) return fail(res)
  const j = await res.json()
  const canPush = j.permissions?.push
  return canPush === false
    ? `Connected to ${j.full_name}, but no write access`
    : `Connected to ${j.full_name}`
}

export type RemoteFile = { sha: string; text: string }

export async function getFile(s: Settings, title: string): Promise<RemoteFile | null> {
  const res = await fetch(`${url(s, title)}?ref=${encodeURIComponent(s.branch)}`, {
    headers: headers(s),
    cache: 'no-store',
  })
  if (res.status === 404) return null
  if (!res.ok) return fail(res)
  const j = await res.json()
  return { sha: j.sha, text: fromB64(j.content) }
}

export async function putFile(s: Settings, title: string, text: string, sha: string | undefined, message: string) {
  const res = await fetch(url(s, title), {
    method: 'PUT',
    headers: { ...headers(s), 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, content: toB64(text), branch: s.branch, ...(sha ? { sha } : {}) }),
  })
  if (!res.ok) return fail(res)
}

export async function deleteFile(s: Settings, title: string, sha: string, message: string) {
  const res = await fetch(url(s, title), {
    method: 'DELETE',
    headers: { ...headers(s), 'Content-Type': 'application/json' },
    body: JSON.stringify({ message, sha, branch: s.branch }),
  })
  if (!res.ok) return fail(res)
}

/** ファイル内容 → { created, updated, pinned, body } */
export function parseFile(raw: string): { created?: string; updated?: string; pinned: boolean; body: string } {
  const m = /^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/.exec(raw)
  if (!m) return { pinned: false, body: raw }
  const get = (k: string) => new RegExp(`^${k}:\\s*(.+)$`, 'm').exec(m[1])?.[1].trim()
  return {
    created: get('created'),
    updated: get('updated'),
    pinned: get('pinned') === 'true',
    body: m[2].replace(/^\s+/, ''),
  }
}

export function serializeFile(created: string, updated: string, body: string, pinned = false): string {
  const pin = pinned ? 'pinned: true\n' : ''
  return `---\ncreated: ${created}\nupdated: ${updated}\n${pin}---\n\n${body.replace(/\s+$/, '')}\n`
}

/** ピン留めの切り替え。本文と更新日時は変えず、frontmatter の pinned だけを書き換えてコミットする */
export async function pinFile(s: Settings, title: string, pinned: boolean) {
  const f = await getFile(s, title)
  if (!f) throw new Error('This card is not in the repository yet.')
  const p = parseFile(f.text)
  const now = new Date().toISOString()
  const created = p.created ?? now
  await putFile(s, title, serializeFile(created, p.updated ?? created, p.body, pinned), f.sha, `${pinned ? 'pin' : 'unpin'}: ${title}`)
}
