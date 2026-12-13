import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react'
import { validateTitle } from '../lib/cards'
import { codeFence, linePrefix, rule, wrap, type Change } from '../lib/format'
import {
  deleteFile, getFile, isConfigured, loadSettings, parseFile, putFile, serializeFile,
} from '../lib/github'
import { renderMarkdown } from '../lib/markdown'
import { go } from '../lib/router'
import type { Store } from '../App'

type Props = { mode: 'new' | 'edit'; initialTitle: string; store: Store }
type Run = (value: string, s: number, e: number) => Change

// 書式パレット。ラベルは記号か英語（DESIGN.md §9）
const TOOLS: { id: string; label: string; title: string; run: Run; strong?: boolean }[] = [
  { id: 'link', label: '[[ ]]', title: 'Link  [[ ]]  (Ctrl/⌘+K)', run: (v, s, e) => wrap(v, s, e, '[[', ']]') },
  { id: 'tag', label: '#', title: 'Tag  #word', run: (v, s, e) => wrap(v, s, e, '#', '') },
  { id: 'bold', label: 'B', title: 'Bold  (Ctrl/⌘+B)', run: (v, s, e) => wrap(v, s, e, '**', '**'), strong: true },
  { id: 'em', label: 'I', title: 'Emphasis  (Ctrl/⌘+I)', run: (v, s, e) => wrap(v, s, e, '*', '*') },
  { id: 'code', label: '<>', title: 'Inline code', run: (v, s, e) => wrap(v, s, e, '`', '`') },
  { id: 'h2', label: 'H2', title: 'Heading 2', run: (v, s, e) => linePrefix(v, s, e, '## ', true) },
  { id: 'h3', label: 'H3', title: 'Heading 3', run: (v, s, e) => linePrefix(v, s, e, '### ', true) },
  { id: 'ul', label: '•', title: 'List', run: (v, s, e) => linePrefix(v, s, e, '- ') },
  { id: 'quote', label: '>', title: 'Quote', run: (v, s, e) => linePrefix(v, s, e, '> ') },
  { id: 'fence', label: '```', title: 'Code block', run: codeFence },
  { id: 'hr', label: '—', title: 'Divider', run: rule },
]
const SHORTCUTS: Record<string, string> = { k: 'link', b: 'bold', i: 'em' }

export default function Editor({ mode, initialTitle, store }: Props) {
  const settings = loadSettings()
  const [title, setTitle] = useState(initialTitle)
  const [body, setBody] = useState('')
  const [loading, setLoading] = useState(mode === 'edit')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const remote = useRef<{ sha?: string; created?: string; pinned?: boolean }>({})
  const dirty = useRef(false)
  const area = useRef<HTMLTextAreaElement>(null)

  // 既存カードは GitHub から最新を取得（ビルド待ちの古い内容で上書きしないため）
  useEffect(() => {
    if (mode !== 'edit' || !isConfigured(settings)) {
      setLoading(false)
      return
    }
    getFile(settings, initialTitle)
      .then((f) => {
        if (f) {
          const p = parseFile(f.text)
          remote.current = { sha: f.sha, created: p.created, pinned: p.pinned }
          setBody(p.body)
        } else {
          setBody(store.cards.find((c) => c.title === initialTitle)?.body ?? '')
        }
      })
      .catch((e: Error) => setErr(e.message))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useEffect(() => {
    const warn = (e: BeforeUnloadEvent) => {
      if (dirty.current) e.preventDefault()
    }
    window.addEventListener('beforeunload', warn)
    return () => window.removeEventListener('beforeunload', warn)
  }, [])

  const known = useMemo(() => {
    const t = new Set(store.cards.map((c) => c.title))
    if (title.trim()) t.add(title.trim().normalize('NFC'))
    return t
  }, [store.cards, title])
  const deferred = useDeferredValue(body)
  const html = useMemo(() => renderMarkdown(deferred, known), [deferred, known])

  if (!isConfigured(settings)) {
    return (
      <div className="card-page">
        <h1>{mode === 'new' ? 'New' : 'Edit'}</h1>
        <p className="notice">GitHub repository and token are not set.</p>
        <p><a className="button" href="#/settings">Open settings</a></p>
      </div>
    )
  }

  // 書式の適用。execCommand を使うので、Ctrl/⌘+Z で元に戻せる
  const apply = (run: Run) => {
    const ta = area.current
    if (!ta || loading) return
    const ch = run(ta.value, ta.selectionStart, ta.selectionEnd)
    ta.focus()
    ta.setSelectionRange(ch.from, ch.to)
    const ok = ch.text === '' ? document.execCommand('delete') : document.execCommand('insertText', false, ch.text)
    if (!ok) {
      ta.setRangeText(ch.text, ch.from, ch.to, 'end')
      ta.dispatchEvent(new Event('input', { bubbles: true }))
    }
    ta.setSelectionRange(ch.sel[0], ch.sel[1])
  }

  const save = async () => {
    setErr('')
    const t = title.trim().normalize('NFC')
    const problem = mode === 'new' ? validateTitle(t) : null
    if (problem) return setErr(problem)
    if (mode === 'new' && store.cards.some((c) => c.title === t)) {
      return setErr('A card with this title already exists.')
    }
    setBusy(true)
    try {
      let { sha, created } = remote.current
      if (mode === 'new') {
        // ビルド前の同名ファイルを上書きしないよう、実体を確認
        const exists = await getFile(settings, t)
        if (exists) throw new Error('A card with this title already exists.')
      }
      const now = new Date().toISOString()
      const existing = store.cards.find((c) => c.title === t)
      created = created ?? existing?.created ?? now
      const pinned = remote.current.pinned ?? existing?.pinned ?? false
      await putFile(settings, t, serializeFile(created, now, body, pinned), sha, `${mode === 'new' ? 'add' : 'update'}: ${t}`)
      dirty.current = false
      store.upsert({ title: t, body: body.replace(/\s+$/, ''), created, updated: now, pinned })
      go(`#/c/${encodeURIComponent(t)}`)
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const del = async () => {
    if (!remote.current.sha) return
    if (!window.confirm(`Delete "${title}"? It stays in Git history.`)) return
    setBusy(true)
    setErr('')
    try {
      await deleteFile(settings, title, remote.current.sha, `delete: ${title}`)
      dirty.current = false
      store.remove(title)
      go('#/')
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (!(e.metaKey || e.ctrlKey) || e.altKey) return
    const key = e.key.toLowerCase()
    if (key === 's') {
      e.preventDefault()
      if (!busy) void save()
    } else if (SHORTCUTS[key]) {
      e.preventDefault()
      apply(TOOLS.find((t) => t.id === SHORTCUTS[key])!.run)
    }
  }

  return (
    <div className="editor">
      <div className="pane">
        {mode === 'new' && (
          <input
            className="title-input"
            placeholder="Title"
            aria-label="Title"
            value={title}
            onChange={(e) => { setTitle(e.target.value); dirty.current = true }}
            autoFocus={!initialTitle}
          />
        )}
        <div className="toolbar" role="toolbar" aria-label="Formatting">
          {TOOLS.map((t) => (
            <button
              key={t.id}
              type="button"
              className={`tool${t.strong ? ' strong' : ''}`}
              title={t.title}
              aria-label={t.title}
              onMouseDown={(e) => e.preventDefault()} /* 選択範囲を保つ */
              onClick={() => apply(t.run)}
            >
              {t.label}
            </button>
          ))}
        </div>
        <textarea
          ref={area}
          className="body-input"
          placeholder="Write…"
          aria-label="Body"
          value={loading ? '' : body}
          disabled={loading}
          onChange={(e) => { setBody(e.target.value); dirty.current = true }}
          onKeyDown={onKeyDown}
          autoFocus={!!initialTitle}
        />
        {err && <p className="notice error">{err}</p>}
        <div className="actions">
          <button className="button primary" onClick={save} disabled={busy || loading} title="Ctrl/⌘+S">
            {busy ? 'Saving…' : 'Save'}
          </button>
          <a
            className="button"
            href={mode === 'edit' ? `#/c/${encodeURIComponent(title)}` : '#/'}
            onClick={(e) => {
              if (dirty.current && !window.confirm('Discard unsaved changes?')) e.preventDefault()
              else dirty.current = false
            }}
          >
            Cancel
          </a>
          {mode === 'edit' && (
            <button className="button danger" onClick={del} disabled={busy || loading}>Delete</button>
          )}
        </div>
        <p className="hint">Saved as a Git commit. It may take up to a minute to appear on the site.</p>
      </div>
      <div className="pane preview" aria-label="Preview">
        <h1>{title.trim() || '…'}</h1>
        <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
      </div>
    </div>
  )
}
