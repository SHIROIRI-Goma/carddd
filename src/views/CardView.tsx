import { useMemo, useState } from 'react'
import type { Store } from '../App'
import { caretFromPoint } from '../lib/caret'
import { fmtDate, type Card, type Graph } from '../lib/cards'
import { isConfigured, loadSettings } from '../lib/github'
import { newHref, renderMarkdown } from '../lib/markdown'
import { go } from '../lib/router'
import EditSession from './EditSession'
import { Link, Pencil, Pin, Plus } from './Icons'
import Tile from './Tile'

export default function CardView({
  title, store, graph, onPin, startEditing = false,
}: {
  title: string; store: Store; graph: Graph
  onPin: (card: Card, pinned: boolean) => void
  startEditing?: boolean
}) {
  const cards = store.cards
  const [editing, setEditing] = useState(startEditing)
  const [caret, setCaret] = useState<number | null>(null)
  const [focus, setFocus] = useState<'title' | 'body'>('body')
  const byTitle = useMemo(() => new Map(cards.map((c) => [c.title, c])), [cards])
  const card = byTitle.get(title)
  const html = useMemo(
    () => (card ? renderMarkdown(card.body, new Set(byTitle.keys())) : ''),
    [card, byTitle],
  )
  const back = (graph.backlinks.get(title) ?? []).map((t) => byTitle.get(t)!).filter(Boolean)

  // カードそのものは無いが、リンクや #タグ として参照されている名前: 参照元を主役にして見せる
  if (!card) {
    return (
      <article className="card-page">
        <h1>{title}</h1>
        <div className="meta">
          <a className="ghost ghost-sm meta-end" href={newHref(title)} aria-label="Create this card" title="Create"><Plus /></a>
        </div>
        {back.length === 0 ? (
          <p className="notice">Not found.</p>
        ) : (
          <div className="tiles">{back.map((c) => <Tile key={c.title} card={c} />)}</div>
        )}
      </article>
    )
  }

  const beginEdit = (offset: number | null, at: 'title' | 'body' = 'body') => {
    if (!isConfigured(loadSettings())) return go('#/settings')
    setCaret(offset)
    setFocus(at)
    setEditing(true)
  }
  // 本文のクリックで編集へ。リンク・タグは移動、文字を選択しているときは編集に入らない
  const onProseClick = (e: React.MouseEvent) => {
    if ((e.target as HTMLElement).closest('a')) return
    const sel = window.getSelection()
    if (sel && !sel.isCollapsed) return
    beginEdit(caretFromPoint(e.clientX, e.clientY, card.body))
  }

  // 見出しのクリックでタイトルの編集へ。クリックした文字の位置にカーソルを置く
  const onTitleClick = (e: React.MouseEvent) => {
    const d = document as Document & {
      caretPositionFromPoint?: (x: number, y: number) => { offset: number } | null
      caretRangeFromPoint?: (x: number, y: number) => Range | null
    }
    const off = d.caretPositionFromPoint?.(e.clientX, e.clientY)?.offset ?? d.caretRangeFromPoint?.(e.clientX, e.clientY)?.startOffset ?? null
    beginEdit(off, 'title')
  }

  if (editing) {
    return (
      <article className="card-page">
        <EditSession mode="edit" initialTitle={card.title} store={store} focus={focus} caret={caret} onClose={() => setEditing(false)} />
      </article>
    )
  }

  return (
    <article className="card-page">
      <h1 className="editable" onClick={onTitleClick}>{card.title}</h1>
      <div className="meta">
        <time>{fmtDate(card.updated)}</time>
        <button
          className="ghost ghost-sm meta-end"
          onClick={() => onPin(card, !card.pinned)}
          aria-label={card.pinned ? 'Unpin' : 'Pin'}
          aria-pressed={!!card.pinned}
          title={card.pinned ? 'Unpin' : 'Pin'}
        >
          <Pin filled={!!card.pinned} />
        </button>
        <button className="ghost ghost-sm" onClick={() => beginEdit(null)} aria-label="Edit" title="Edit">
          <Pencil />
        </button>
      </div>
      <div className="prose editable" onClick={onProseClick} dangerouslySetInnerHTML={{ __html: html }} />
      {back.length > 0 && (
        <section className="backlinks">
          <div className="backlinks-mark" role="img" aria-label="Backlinks" title="Backlinks"><Link /></div>
          <div className="tiles">{back.map((c) => <Tile key={c.title} card={c} />)}</div>
        </section>
      )}
    </article>
  )
}
