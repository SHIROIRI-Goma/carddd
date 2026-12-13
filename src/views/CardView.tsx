import { useMemo } from 'react'
import { fmtDate, type Card, type Graph } from '../lib/cards'
import { newHref, renderMarkdown } from '../lib/markdown'
import { Link, Pencil, Pin, Plus } from './Icons'
import Tile from './Tile'

export default function CardView({
  title, cards, graph, onPin,
}: { title: string; cards: Card[]; graph: Graph; onPin: (card: Card, pinned: boolean) => void }) {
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

  return (
    <article className="card-page">
      <h1>{card.title}</h1>
      <div className="meta">
        <time>{fmtDate(card.updated)}</time>
        {card.created.slice(0, 10) !== card.updated.slice(0, 10) && <span>· {fmtDate(card.created)}</span>}
        <button
          className="ghost ghost-sm meta-end"
          onClick={() => onPin(card, !card.pinned)}
          aria-label={card.pinned ? 'Unpin' : 'Pin'}
          aria-pressed={!!card.pinned}
          title={card.pinned ? 'Unpin' : 'Pin'}
        >
          <Pin filled={!!card.pinned} />
        </button>
        <a
          className="ghost ghost-sm"
          href={`#/edit/${encodeURIComponent(card.title)}`}
          aria-label="Edit"
          title="Edit"
        >
          <Pencil />
        </a>
      </div>
      <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
      {back.length > 0 && (
        <section className="backlinks">
          <div className="backlinks-mark" role="img" aria-label="Backlinks" title="Backlinks"><Link /></div>
          <div className="tiles">{back.map((c) => <Tile key={c.title} card={c} />)}</div>
        </section>
      )}
    </article>
  )
}
