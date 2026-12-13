import { useMemo, useState } from 'react'
import type { Card } from '../lib/cards'
import Tile from './Tile'

export default function Home({ cards }: { cards: Card[] }) {
  const [q, setQ] = useState('')
  const shown = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean)
    if (!words.length) return cards
    return cards.filter((c) => {
      const hay = `${c.title}\n${c.body}`.toLowerCase()
      return words.every((w) => hay.includes(w))
    })
  }, [cards, q])

  return (
    <>
      <input
        className="search"
        type="search"
        placeholder="Search"
        aria-label="Search"
        value={q}
        onChange={(e) => setQ(e.target.value)}
      />
      {shown.length === 0 ? (
        <p className="notice">{cards.length === 0 ? 'No cards yet. Press + to write one.' : 'No results.'}</p>
      ) : (
        <div className="tiles">
          {shown.map((c) => (
            <Tile key={c.title} card={c} />
          ))}
        </div>
      )}
    </>
  )
}
