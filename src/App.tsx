import { useCallback, useEffect, useMemo, useState } from 'react'
import { SITE_DESCRIPTION, SITE_TITLE } from './config'
import { buildGraph, type Card } from './lib/cards'
import { useRoute } from './lib/router'
import Home from './views/Home'
import CardView from './views/CardView'
import Editor from './views/Editor'
import SettingsView from './views/SettingsView'

export type Store = {
  cards: Card[]
  upsert: (card: Card) => void
  remove: (title: string) => void
}

export default function App() {
  const route = useRoute()
  const [cards, setCards] = useState<Card[] | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}cards.json`, { cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw new Error(`cards.json の取得に失敗しました (${r.status})`)
        return r.json() as Promise<Card[]>
      })
      .then(setCards)
      .catch((e: Error) => setError(e.message))
  }, [])

  // 保存直後はビルドが終わるまで cards.json が古いので、手元の状態を先に更新する
  const upsert = useCallback((card: Card) => {
    setCards((prev) => {
      const rest = (prev ?? []).filter((c) => c.title !== card.title)
      return [card, ...rest].sort((a, b) => b.updated.localeCompare(a.updated))
    })
  }, [])
  const remove = useCallback((title: string) => {
    setCards((prev) => (prev ?? []).filter((c) => c.title !== title))
  }, [])

  const graph = useMemo(() => buildGraph(cards ?? []), [cards])

  useEffect(() => {
    document.title =
      route.name === 'card' || route.name === 'edit' ? `${route.title} — ${SITE_TITLE}` : SITE_TITLE
  }, [route])

  return (
    <div className="app">
      <header className="site-header">
        <a className="site-title" href="#/">
          {SITE_TITLE}
          <span className="site-desc">{SITE_DESCRIPTION}</span>
        </a>
        <nav>
          <a href="#/new/">新規</a>
          <a href="#/settings">設定</a>
        </nav>
      </header>
      <main>
        {error && <p className="notice error">{error}</p>}
        {!cards && !error && <p className="notice">読み込み中…</p>}
        {cards && (
          <>
            {route.name === 'home' && <Home cards={cards} />}
            {route.name === 'card' && <CardView title={route.title} cards={cards} graph={graph} />}
            {(route.name === 'new' || route.name === 'edit') && (
              <Editor
                key={`${route.name}:${route.title}`}
                mode={route.name}
                initialTitle={route.title}
                store={{ cards, upsert, remove }}
              />
            )}
            {route.name === 'settings' && <SettingsView />}
          </>
        )}
        {route.name === 'settings' && !cards && <SettingsView />}
      </main>
    </div>
  )
}
