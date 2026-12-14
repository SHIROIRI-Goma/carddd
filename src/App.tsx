import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { SITE_TITLE } from './config'
import { buildGraph, type Card } from './lib/cards'
import { isConfigured, loadSettings, pinFile } from './lib/github'
import { go, useRoute } from './lib/router'
import Home from './views/Home'
import CardView from './views/CardView'
import EditSession from './views/EditSession'
import SettingsView from './views/SettingsView'
import ThemeToggle from './views/ThemeToggle'
import { Back, Close, Dots, Plus, Search } from './views/Icons'

export type Store = {
  cards: Card[]
  upsert: (card: Card) => void
  remove: (title: string) => void
}

export default function App() {
  const route = useRoute()
  const [cards, setCards] = useState<Card[] | null>(null)
  const [error, setError] = useState('')
  const [query, setQuery] = useState('')
  const [searchOpen, setSearchOpen] = useState(false)
  const searchRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    fetch(`${import.meta.env.BASE_URL}cards.json`, { cache: 'no-cache' })
      .then((r) => {
        if (!r.ok) throw new Error(`Failed to load cards.json (${r.status})`)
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

  useEffect(() => {
    if (searchOpen) searchRef.current?.focus()
  }, [searchOpen])

  const closeSearch = () => {
    setQuery('')
    setSearchOpen(false)
  }

  // ピン留め: 画面は先に更新し、GitHub への保存に失敗したら元に戻す
  const [flash, setFlash] = useState('')
  const onPin = useCallback(async (card: Card, pinned: boolean) => {
    const s = loadSettings()
    if (!isConfigured(s)) return go('#/settings')
    upsert({ ...card, pinned })
    try {
      await pinFile(s, card.title, pinned)
    } catch (e) {
      upsert(card)
      setFlash((e as Error).message)
      setTimeout(() => setFlash(''), 5000)
    }
  }, [upsert])

  const graph = useMemo(() => buildGraph(cards ?? []), [cards])
  const store: Store = { cards: cards ?? [], upsert, remove }

  useEffect(() => {
    document.title =
      route.name === 'card' || route.name === 'edit' ? `${route.title} — ${SITE_TITLE}` : SITE_TITLE
  }, [route])

  return (
    <div className="app">
      <header className={`bar${searchOpen ? ' searching' : ''}`}>
        {searchOpen ? (
          // 検索中はバー全体を入力欄に置き換える（高さは変えない）
          <>
            <span className="bar-mark"><Search /></span>
            <input
              ref={searchRef}
              className="bar-search"
              type="search"
              placeholder="Search"
              aria-label="Search"
              value={query}
              onChange={(e) => {
                setQuery(e.target.value)
                if (route.name !== 'home') go('#/')
              }}
              onKeyDown={(e) => e.key === 'Escape' && closeSearch()}
              onBlur={() => !query && setSearchOpen(false)}
            />
            <button
              className="ghost"
              aria-label="Close search"
              title="Close"
              onMouseDown={(e) => e.preventDefault()}
              onClick={closeSearch}
            >
              <Close />
            </button>
          </>
        ) : (
          <>
            {route.name !== 'home' ? (
              <a className="ghost" href="#/" aria-label="Back to all cards" title="All cards"><Back /></a>
            ) : (
              <span />
            )}
            <nav>
              <button className="ghost" aria-label="Search" title="Search" onClick={() => setSearchOpen(true)}>
                <Search />
              </button>
              <a className="ghost" href="#/new/" aria-label="New card" title="New"><Plus /></a>
              <ThemeToggle />
              <a className="ghost" href="#/settings" aria-label="Settings" title="Settings"><Dots /></a>
            </nav>
          </>
        )}
      </header>
      {flash && <p className="notice error">{flash}</p>}
      <main>
        {error && <p className="notice error">{error}</p>}
        {!cards && !error && <p className="notice">…</p>}
        {cards && (
          <>
            {route.name === 'home' && <Home cards={cards} query={query} />}
            {(route.name === 'card' || route.name === 'edit') && (
              <CardView
                key={route.title}
                title={route.title}
                store={store}
                graph={graph}
                onPin={onPin}
                startEditing={route.name === 'edit'}
              />
            )}
            {route.name === 'new' && (
              <article className="card-page">
                <EditSession
                  key={route.title}
                  mode="new"
                  initialTitle={route.title}
                  store={store}
                  onClose={() => go('#/')}
                />
              </article>
            )}
            {route.name === 'settings' && <SettingsView />}
          </>
        )}
        {route.name === 'settings' && !cards && <SettingsView />}
      </main>
    </div>
  )
}
