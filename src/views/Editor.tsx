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
        <h1>{mode === 'new' ? '新規カード' : '編集'}</h1>
        <p className="notice">保存先の GitHub リポジトリとトークンが未設定です。</p>
        <p><a className="button" href="#/settings">設定を開く</a></p>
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
      return setErr('同じタイトルのカードがすでにあります。')
    }
    setBusy(true)
    try {
      let { sha, created } = remote.current
      if (mode === 'new') {
        // ビルド前の同名ファイルを上書きしないよう、実体を確認
        const exists = await getFile(settings, t)
        if (exists) throw new Error('同じタイトルのカードがすでにあります。')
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
    if (!window.confirm(`「${title}」を削除しますか？（Git の履歴には残ります）`)) return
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
          placeholder="タイトル"
          value={title}
          onChange={(e) => { setTitle(e.target.value); dirty.current = true }}
          autoFocus={!initialTitle}
        />
      ) : (
        <h1>{title}</h1>
      )}
      <textarea
        className="body-input"
        placeholder="書く…　[[カード名]] で他のカードにつなげる"
        value={loading ? '読み込み中…' : body}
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
          {busy ? '保存中…' : '保存（Ctrl/⌘+S）'}
        </button>
        <a
          className="button"
          href={mode === 'edit' ? `#/c/${encodeURIComponent(title)}` : '#/'}
          onClick={(e) => {
            if (dirty.current && !window.confirm('保存していない変更があります。破棄しますか？')) e.preventDefault()
            else dirty.current = false
          }}
        >
          キャンセル
        </a>
        {mode === 'edit' && (
          <button className="button danger" onClick={del} disabled={busy || loading}>削除</button>
        )}
      </div>
      <p className="hint">保存すると GitHub にコミットされ、サイトへの反映は数十秒〜1分ほどかかります。</p>
    </div>
  )
}
