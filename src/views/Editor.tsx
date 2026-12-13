import { useEffect, useRef, useState } from 'react'
import { validateTitle } from '../lib/cards'
import {
  deleteFile, getFile, isConfigured, loadSettings, parseFile, putFile, serializeFile,
} from '../lib/github'
import { go } from '../lib/router'
import type { Store } from '../App'

type Props = { mode: 'new' | 'edit'; initialTitle: string; store: Store }

export default function Editor({ mode, initialTitle, store }: Props) {
  const settings = loadSettings()
  const [title, setTitle] = useState(initialTitle)
  const [body, setBody] = useState('')
  const [loading, setLoading] = useState(mode === 'edit')
  const [busy, setBusy] = useState(false)
  const [msg, setMsg] = useState('')
  const [err, setErr] = useState('')
  const remote = useRef<{ sha?: string; created?: string }>({})
  const dirty = useRef(false)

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
          remote.current = { sha: f.sha, created: p.created }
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

  if (!isConfigured(settings)) {
    return (
      <div className="card-page">
        <h1>{mode === 'new' ? 'New' : 'Edit'}</h1>
        <p className="notice">GitHub repository and token are not set.</p>
        <p><a className="button" href="#/settings">Open settings</a></p>
      </div>
    )
  }

  const save = async () => {
    setErr('')
    setMsg('')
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
      created = created ?? store.cards.find((c) => c.title === t)?.created ?? now
      await putFile(settings, t, serializeFile(created, now, body), sha, `${mode === 'new' ? 'add' : 'update'}: ${t}`)
      dirty.current = false
      store.upsert({ title: t, body: body.replace(/\s+$/, ''), created, updated: now })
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

  return (
    <div className="card-page editor">
      {mode === 'new' ? (
        <input
          className="title-input"
          placeholder="Title"
          value={title}
          onChange={(e) => { setTitle(e.target.value); dirty.current = true }}
          autoFocus={!initialTitle}
        />
      ) : (
        <h1>{title}</h1>
      )}
      <textarea
        className="body-input"
        placeholder="Write…   [[Card]] links to another card"
        value={loading ? '…' : body}
        disabled={loading}
        onChange={(e) => { setBody(e.target.value); dirty.current = true }}
        onKeyDown={(e) => {
          if ((e.metaKey || e.ctrlKey) && e.key === 's') {
            e.preventDefault()
            if (!busy) void save()
          }
        }}
        autoFocus={!!initialTitle}
      />
      {err && <p className="notice error">{err}</p>}
      {msg && <p className="notice">{msg}</p>}
      <div className="actions">
        <button className="button primary" onClick={save} disabled={busy || loading}>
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
      <p className="hint">Saved as a Git commit. It may take up to a minute to appear on the site. Ctrl/⌘+S saves.</p>
    </div>
  )
}
