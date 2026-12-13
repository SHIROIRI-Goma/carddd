import { fmtDate, preview, type Card } from '../lib/cards'
import { cardHref } from '../lib/markdown'
import { Pin } from './Icons'

export default function Tile({ card }: { card: Card }) {
  return (
    <a className="tile" href={cardHref(card.title)}>
      {card.pinned && <span className="tile-pin" title="Pinned"><Pin filled /></span>}
      <h3>{card.title}</h3>
      <p>{preview(card.body)}</p>
      <time>{fmtDate(card.updated)}</time>
    </a>
  )
}
