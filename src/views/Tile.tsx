import { fmtDate, preview, type Card } from '../lib/cards'
import { cardHref } from '../lib/markdown'

export default function Tile({ card }: { card: Card }) {
  return (
    <div className="tile-slot">
      <a className={`tile${card.pinned ? ' is-pinned' : ''}`} href={cardHref(card.title)}>
        {card.pinned && <span className="sr-only">Pinned</span>}
        <h3>{card.title}</h3>
        <p>{preview(card.body)}</p>
        <time>{fmtDate(card.updated)}</time>
      </a>
    </div>
  )
}
