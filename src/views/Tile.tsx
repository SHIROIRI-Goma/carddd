import { fmtDate, preview, type Card } from '../lib/cards'
import { cardHref } from '../lib/markdown'

export default function Tile({ card }: { card: Card }) {
  return (
    <a className="tile" href={cardHref(card.title)}>
      <h3>{card.title}</h3>
      <p>{preview(card.body)}</p>
      <time>{fmtDate(card.updated)}</time>
    </a>
  )
}
