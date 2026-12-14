import { useMemo } from 'react'
import type { Card } from '../lib/cards'
import Tile from './Tile'

export default function Home({ cards, query }: { cards: Card[]; query: string }) {
  const shown = useMemo(() => {
    const words = query.toLowerCase().split(/\s+/).filter(Boolean)
    if (!words.length) return cards
    return cards.filter((c) => {
      const hay = `${c.title}\n${c.body}`.toLowerCase()
      return words.every((w) => hay.includes(w))
    })
  }, [cards, query])

  if (shown.length === 0) {
    return <p className="notice">{cards.length === 0 ? 'No cards yet. Press + to write one.' : 'No results.'}</p>
  }
  // ピン留めしたカードは常に上段。残りは更新の新しい順
  const pinned = shown.filter((c) => c.pinned)
  const rest = shown.filter((c) => !c.pinned)
  return (
    <>
      {pinned.length > 0 && (
        <div className="tiles-row">
          {pinned.map((c) => <Tile key={c.title} card={c} />)}
        </div>
      )}
      {pinned.length > 0 && rest.length > 0 && <div className="pin-break" aria-hidden="true" />}
      {rest.length > 0 && (
        <div className="tiles">
          {rest.map((c) => <Tile key={c.title} card={c} />)}
        </div>
      )}
    </>
  )
}
