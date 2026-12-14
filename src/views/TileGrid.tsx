import { useLayoutEffect, useRef, useState } from 'react'
import type { Card } from '../lib/cards'
import Tile from './Tile'

/**
 * タイルを左から右へ並べる（DESIGN.md §10）。i 番目のカードは i % 列数 の列に入り、各列は縦に詰める。
 * 列の数は、`--tile-w` で自動に割ったグリッドの列数から取る（CSS の段組みは上から下に埋めてしまうので使わない）。
 */
function Masonry({ cards }: { cards: Card[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [cols, setCols] = useState(1)

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => {
      const n = getComputedStyle(el).gridTemplateColumns.split(' ').filter(Boolean).length
      setCols(Math.max(1, n))
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const columns: Card[][] = Array.from({ length: cols }, () => [])
  cards.forEach((c, i) => columns[i % cols].push(c))
  return (
    <div className="masonry" ref={ref}>
      {columns.map((col, i) => (
        <div key={i}>{col.map((c) => <Tile key={c.title} card={c} />)}</div>
      ))}
    </div>
  )
}

/** ピン留めを上段に、残りを下段に。間は三つの点で区切る。どちらも左から右へ並べる */
export default function TileGrid({ cards }: { cards: Card[] }) {
  const pinned = cards.filter((c) => c.pinned)
  const rest = cards.filter((c) => !c.pinned)
  return (
    <>
      {pinned.length > 0 && <Masonry cards={pinned} />}
      {pinned.length > 0 && rest.length > 0 && <div className="pin-break" aria-hidden="true" />}
      {rest.length > 0 && <Masonry cards={rest} />}
    </>
  )
}
