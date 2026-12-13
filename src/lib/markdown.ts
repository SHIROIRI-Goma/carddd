import { Marked, type TokenizerAndRendererExtension } from 'marked'
import DOMPurify from 'dompurify'
import { TAG_BEFORE, TAG_CHARS, TAG_ENCLOSED } from './cards'

export const cardHref = (title: string) => `#/c/${encodeURIComponent(title)}`
export const newHref = (title: string) => `#/new/${encodeURIComponent(title)}`

const esc = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

DOMPurify.addHook('afterSanitizeAttributes', (node) => {
  if (node.tagName === 'A') {
    const href = node.getAttribute('href') ?? ''
    if (/^https?:/i.test(href)) {
      node.setAttribute('target', '_blank')
      node.setAttribute('rel', 'noopener noreferrer')
    }
  }
})

function wikilink(titles: Set<string>): TokenizerAndRendererExtension {
  return {
    name: 'wikilink',
    level: 'inline',
    start: (src: string) => src.indexOf('[['),
    tokenizer(src: string) {
      const m = /^\[\[([^\]\n]+)\]\]/.exec(src)
      if (!m) return undefined
      const [target, label] = m[1].split('|')
      return {
        type: 'wikilink',
        raw: m[0],
        target: target.trim().normalize('NFC'),
        label: (label ?? target).trim(),
      }
    },
    renderer(token) {
      const t = token as unknown as { target: string; label: string }
      const exists = titles.has(t.target)
      const href = exists ? cardHref(t.target) : newHref(t.target)
      const cls = exists ? 'wikilink' : 'wikilink missing'
      return `<a class="${cls}" href="${esc(href)}">${esc(t.label)}</a>`
    },
  }
}

// #タグ: 行頭または空白の直後の #語。バックリンクと同じく、同名のカードへのリンクとして働く
function hashtag(): TokenizerAndRendererExtension {
  const plainAt = new RegExp(`${TAG_BEFORE}#(?=${TAG_CHARS})`, 'u')
  const enclosedAt = new RegExp(`#(?=${TAG_CHARS}+#)`, 'u')
  const enclosed = new RegExp(`^${TAG_ENCLOSED}`, 'u')
  const plain = new RegExp(`^#(${TAG_CHARS}+)`, 'u')
  return {
    name: 'hashtag',
    level: 'inline',
    start(src: string) {
      const a = plainAt.exec(src)
      const b = enclosedAt.exec(src)
      const ia = a ? a.index + a[1].length : -1
      const ib = b ? b.index : -1
      const hits = [ia, ib].filter((i) => i >= 0)
      return hits.length ? Math.min(...hits) : undefined
    },
    tokenizer(src: string) {
      const m = enclosed.exec(src) ?? plain.exec(src)
      if (!m) return undefined
      return { type: 'hashtag', raw: m[0], target: m[1].normalize('NFC') }
    },
    renderer(token) {
      const t = (token as unknown as { target: string }).target
      // 参照元が無くても、タグのページ（参照元の一覧）に行ける。常に通常のリンクとして見せる
      return `<a class="wikilink tag" href="${esc(cardHref(t))}">#${esc(t)}</a>`
    },
  }
}

export function renderMarkdown(body: string, titles: Set<string>): string {
  const md = new Marked({ gfm: true, breaks: true, extensions: [wikilink(titles), hashtag()] })
  const html = md.parse(body, { async: false }) as string
  return DOMPurify.sanitize(html)
}
