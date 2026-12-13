import { fmtDate, preview, type Card } from '../lib/cards'
import { cardHref } from '../lib/markdown'

export default function Tile({ card }: { card: Card }) {
  return (
    <div className="tile-slot">
      <a className={`tile${card.pinned ? ' is-pinned' : ''}`} href={cardHref(card.title)}>
        {card.pinned && (
          <>
            <svg className="dogear" viewBox="0 0 16 16" aria-hidden="true">
              <path className="cut" d="M0 0H16V16Z" />
              <path className="flap" d="M0 0L16 16H12A12 12 0 0 1 0 4Z" />
            </svg>
            <span className="sr-only">Pinned</span>
          </>
        )}
        <h3>{card.title}</h3>
        <p>{preview(card.body)}</p>
        <time>{fmtDate(card.updated)}</time>
      </a>
    </div>
  )
}
