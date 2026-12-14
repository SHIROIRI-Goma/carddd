import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { extractLinks, fmtDate, renameRefs, validateTitle } from '../lib/cards'
import { codeFence, linePrefix, rule, wrap, type Change } from '../lib/format'
import {
  deleteFile, getFile, isConfigured, loadSettings, parseFile, putFile, serializeFile,
} from '../lib/github'
import { go } from '../lib/router'
import type { Store } from '../App'
import { Check, Close, Trash } from './Icons'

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

type Props = {
  mode: 'new' | 'edit'
  initialTitle: string
  store: Store
  /** 最初にカーソルを置く場所。'title' は見出し、'body' は本文 */
  focus?: 'title' | 'body'
  /** そのカーソル位置（クリック位置から推定）。null なら末尾 */
  caret?: number | null
  /** 閲覧に戻る（保存後・破棄後）。新規作成では保存後に自分でカードページへ移る */
  onClose: () => void
}

/**
 * カードページの中で、見出し以外をその場で書き換える（DESIGN.md §9-7）。
 * 見出し・メタ行・本文の入力欄までを描く。親は <article className="card-page"> を用意する。
 */
export default function EditSession({ mode, initialTitle, store, focus = 'body', caret = null, onClose }: Props) {
  const settings = loadSettings()
  const existing = store.cards.find((c) => c.title === initialTitle)
  const [title, setTitle] = useState(initialTitle)
  const [body, setBody] = useState(mode === 'edit' ? (existing?.body ?? '') : '')
  const [loading, setLoading] = useState(mode === 'edit')
  const [busy, setBusy] = useState(false)
  const [err, setErr] = useState('')
  const [progress, setProgress] = useState('')
  const remote = useRef<{ sha?: string; created?: string; pinned?: boolean }>({})
  const base = useRef(mode === 'edit' ? (existing?.body ?? '') : '') // 開いた時点の本文（変更の有無の基準）
  const titleBase = useRef(initialTitle)
  const area = useRef<HTMLTextAreaElement>(null)
  const titleEl = useRef<HTMLInputElement>(null)
  const dirty = body !== base.current || title !== titleBase.current

  // 既存カードは GitHub から最新を取得（ビルド待ちの古い内容で上書きしないため）。取得中は入力欄を触れなくする
  useEffect(() => {
    if (mode !== 'edit' || !isConfigured(settings)) {
      setLoading(false)
      return
    }
    getFile(settings, initialTitle)
      .then((f) => {
        if (!f) return
        const p = parseFile(f.text)
        remote.current = { sha: f.sha, created: p.created, pinned: p.pinned }
        base.current = p.body
        setBody(p.body)
      })
      .catch((e: Error) => setErr(e.message))
      .finally(() => setLoading(false))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // 閉じる・再読み込みの前に、未保存の変更を確認する
  useEffect(() => {
    if (!dirty) return
    const warn = (e: BeforeUnloadEvent) => e.preventDefault()
    // アプリ内のリンク（戻る、タイル、New、Settings など）を押したときも確認する
    const onClick = (e: MouseEvent) => {
      const a = (e.target as HTMLElement).closest?.('a[href^="#/"]')
      if (a && !window.confirm('Discard unsaved changes?')) {
        e.preventDefault()
        e.stopPropagation()
      }
    }
    window.addEventListener('beforeunload', warn)
    document.addEventListener('click', onClick, true)
    return () => {
      window.removeEventListener('beforeunload', warn)
      document.removeEventListener('click', onClick, true)
    }
  }, [dirty])

  // 入力欄の高さは内容に合わせる（中にスクロールを作らない）
  useLayoutEffect(() => {
    const ta = area.current
    if (!ta) return
    ta.style.blockSize = 'auto'
    ta.style.blockSize = `${ta.scrollHeight}px`
  }, [body, loading])

  // 開いたときの一度だけ: クリックした位置にカーソルを置く。ページはスクロールさせない
  const placed = useRef(false)
  useEffect(() => {
    if (placed.current || mode !== 'edit') return
    const el = focus === 'title' ? titleEl.current : area.current
    if (!el || (focus === 'body' && loading)) return
    placed.current = true
    const pos = caret !== null && caret <= el.value.length ? caret : el.value.length
    el.focus({ preventScroll: true })
    el.setSelectionRange(pos, pos)
  }, [loading, caret, mode, focus])

  // 入力欄の外（ボタンなど）にフォーカスがあっても Esc / Ctrl+S を効かせる
  const latest = useRef<(e: React.KeyboardEvent) => void>(() => {})
  useEffect(() => {
    const h = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement
      if (t === area.current || t === titleEl.current) return
      latest.current(e as unknown as React.KeyboardEvent)
    }
    document.addEventListener('keydown', h)
    return () => document.removeEventListener('keydown', h)
  }, [])

  if (!isConfigured(settings)) {
    return (
      <>
        <h1>{mode === 'new' ? 'New' : initialTitle}</h1>
        <p className="notice">GitHub repository and token are not set.</p>
        <p><a className="button" href="#/settings">Open settings</a></p>
      </>
    )
  }

  // 書式の適用。execCommand を使うので、Ctrl/⌘+Z で元に戻せる
  const apply = (run: Run) => {
    const ta = area.current
    if (!ta || loading) return
    const ch = run(ta.value, ta.selectionStart, ta.selectionEnd)
    ta.focus({ preventScroll: true })
    ta.setSelectionRange(ch.from, ch.to)
    const ok = ch.text === '' ? document.execCommand('delete') : document.execCommand('insertText', false, ch.text)
    if (!ok) {
      ta.setRangeText(ch.text, ch.from, ch.to, 'end')
      ta.dispatchEvent(new Event('input', { bubbles: true }))
    }
    ta.setSelectionRange(ch.sel[0], ch.sel[1])
  }

  const save = async () => {
    if (busy || loading) return
    setErr('')
    const t = title.trim().normalize('NFC')
    const renamed = mode === 'edit' && t !== initialTitle
    const problem = mode === 'new' || renamed ? validateTitle(t) : null
    if (problem) return setErr(problem)
    if ((mode === 'new' || renamed) && store.cards.some((c) => c.title === t)) {
      return setErr('A card with this title already exists.')
    }
    if (renamed && !remote.current.sha) return setErr('Could not read the current file. Try again.')
    setBusy(true)
    try {
      let { sha, created } = remote.current
      if (mode === 'new' || renamed) {
        // ビルド前の同名ファイルを上書きしないよう、実体を確認
        const exists = await getFile(settings, t)
        if (exists) throw new Error('A card with this title already exists.')
        sha = undefined
      }
      const now = new Date().toISOString()
      const prior = store.cards.find((c) => c.title === initialTitle)
      created = created ?? prior?.created ?? now
      const pinned = remote.current.pinned ?? prior?.pinned ?? false
      // 改名では、このカード自身の本文の中の旧名への参照も新しい名前にする
      const text = renamed ? renameRefs(body, initialTitle, t) : body
      await putFile(settings, t, serializeFile(created, now, text, pinned), sha, `${mode === 'new' ? 'add' : renamed ? 'rename' : 'update'}: ${t}`)
      if (renamed) {
        try {
          await deleteFile(settings, initialTitle, remote.current.sha!, `rename: ${initialTitle} -> ${t}`)
        } catch (e) {
          store.upsert({ title: t, body: body.replace(/\s+$/, ''), created, updated: now, pinned })
          throw new Error(`Saved as "${t}", but could not delete "${initialTitle}": ${(e as Error).message}`)
        }
        store.remove(initialTitle)
      }
      base.current = body
      titleBase.current = title
      store.upsert({ title: t, body: text.replace(/\s+$/, ''), created, updated: now, pinned })
      // 他のカードの [[旧名]] #旧名 も書き換える。順に1枚ずつ（同じブランチへのコミットが衝突しないように）
      const failed: string[] = []
      if (renamed) {
        const refs = store.cards.filter((c) => c.title !== initialTitle && c.title !== t && extractLinks(c.body).includes(initialTitle))
        for (const [i, c] of refs.entries()) {
          setProgress(`Updating links ${i + 1}/${refs.length}…`)
          try {
            const f = await getFile(settings, c.title)
            if (!f) throw new Error('not found')
            const p = parseFile(f.text)
            const next = renameRefs(p.body, initialTitle, t)
            if (next === p.body) continue
            const cr = p.created ?? c.created
            // 更新日時は変えない（ホームの並びを動かさないため）
            await putFile(settings, c.title, serializeFile(cr, p.updated ?? cr, next, p.pinned), f.sha, `link: ${initialTitle} -> ${t} in ${c.title}`)
            store.upsert({ ...c, body: next.replace(/\s+$/, '') })
          } catch {
            failed.push(c.title)
          }
        }
      }
      if (failed.length) window.alert(`Renamed, but links in these cards could not be updated:\n${failed.join('\n')}`)
      if (mode === 'new' || renamed) go(`#/c/${encodeURIComponent(t)}`)
      else onClose()
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
      setProgress('')
    }
  }

  const discard = () => {
    if (busy) return
    if (dirty && !window.confirm('Discard unsaved changes?')) return
    base.current = body
    titleBase.current = title
    if (mode === 'new') go('#/')
    else onClose()
  }

  const del = async () => {
    if (!remote.current.sha || busy) return
    if (!window.confirm(`Delete "${initialTitle}"? It stays in Git history.`)) return
    setBusy(true)
    setErr('')
    try {
      await deleteFile(settings, initialTitle, remote.current.sha, `delete: ${initialTitle}`)
      base.current = body
      titleBase.current = title
      store.remove(initialTitle)
      go('#/')
    } catch (e) {
      setErr((e as Error).message)
    } finally {
      setBusy(false)
    }
  }

  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') {
      e.preventDefault()
      discard()
      return
    }
    if (!(e.metaKey || e.ctrlKey) || e.altKey) return
    const key = e.key.toLowerCase()
    if (key === 's') {
      e.preventDefault()
      void save()
    } else if (SHORTCUTS[key] && e.target === area.current) {
      e.preventDefault()
      apply(TOOLS.find((t) => t.id === SHORTCUTS[key])!.run)
    }
  }

  latest.current = onKeyDown

  return (
    <>
      <input
        ref={titleEl}
        className="title-input"
        placeholder="Title"
        aria-label="Title"
        value={title}
        onChange={(e) => setTitle(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && !e.nativeEvent.isComposing) {
            e.preventDefault()
            area.current?.focus({ preventScroll: true })
          } else onKeyDown(e)
        }}
        autoFocus={mode === 'new' && !initialTitle}
      />
      <div className="meta">
        {existing && <time>{fmtDate(existing.updated)}</time>}
        {mode === 'edit' && (
          <button
            className="ghost ghost-sm meta-end"
            onClick={del}
            disabled={busy || loading}
            aria-label="Delete"
            title="Delete"
          >
            <Trash />
          </button>
        )}
        <button
          className={`ghost ghost-sm ghost-on${mode === 'new' ? ' meta-end' : ''}`}
          onClick={discard}
          aria-label="Discard"
          title="Discard  (Esc)"
        >
          <Close />
        </button>
        <button
          className="ghost ghost-sm ghost-on"
          onClick={() => void save()}
          disabled={busy || loading}
          aria-label="Save"
          title="Save  (Ctrl/⌘+S)"
        >
          <Check />
        </button>
      </div>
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
        className="edit-area"
        placeholder="Write…"
        aria-label="Body"
        value={body}
        disabled={loading}
        onChange={(e) => setBody(e.target.value)}
        onKeyDown={onKeyDown}
        autoFocus={mode === 'new' && !!initialTitle}
      />
      {busy && <p className="hint">{progress || 'Saving…'}</p>}
      {err && <p className="notice error">{err}</p>}
    </>
  )
}
