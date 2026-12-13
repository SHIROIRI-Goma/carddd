import { useMemo } from 'react'
import { fmtDate, type Card, type Graph } from '../lib/cards'
import { cardHref, newHref, renderMarkdown } from '../lib/markdown'

export default function CardView({ title, cards, graph }: { title: string; cards: Card[]; graph: Graph }) {
  const byTitle = useMemo(() => new Map(cards.map((c) => [c.title, c])), [cards])
  const card = byTitle.get(title)
  const html = useMemo(
    () => (card ? renderMarkdown(card.body, new Set(byTitle.keys())) : ''),
    [card, byTitle],
  )

  if (!card) {
    return (
      <article className="card-page">
        <h1>{title}</h1>
        <p className="notice">Not found.</p>
        <p>
          <a className="button" href={newHref(title)}>Create</a>
        </p>
      </article>
    )
  }

  const back = (graph.backlinks.get(title) ?? []).map((t) => byTitle.get(t)!).filter(Boolean)

  return (
    <article className="card-page">
      <h1>{card.title}</h1>
      <div className="meta">
        <time>{fmtDate(card.updated)}</time>
        {card.created.slice(0, 10) !== card.updated.slice(0, 10) && <span>· {fmtDate(card.created)}</span>}
        <a className="ghost-text" href={`#/edit/${encodeURIComponent(card.title)}`}>Edit</a>
      </div>
      <div className="prose" dangerouslySetInnerHTML={{ __html: html }} />
      {back.length > 0 && (
        <section className="backlinks">
          <h2 className="label">Backlinks</h2>
          <ul>
            {back.map((c) => (
              <li key={c.title}><a href={cardHref(c.title)}>{c.title}</a></li>
            ))}
          </ul>
        </section>
      )}
    </article>
  )
}
