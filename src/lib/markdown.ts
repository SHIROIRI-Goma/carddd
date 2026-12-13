import { Marked, type TokenizerAndRendererExtension } from 'marked'
import DOMPurify from 'dompurify'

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

export function renderMarkdown(body: string, titles: Set<string>): string {
  const md = new Marked({ gfm: true, breaks: true, extensions: [wikilink(titles)] })
  const html = md.parse(body, { async: false }) as string
  return DOMPurify.sanitize(html)
}
