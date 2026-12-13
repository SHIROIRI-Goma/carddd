import { useState } from 'react'
import { getTheme, setTheme } from '../lib/theme'
import { Contrast } from './Icons'

export default function ThemeToggle() {
  const [theme, set] = useState(getTheme)
  const toggle = () => {
    const next = theme === 'dark' ? 'light' : 'dark'
    setTheme(next)
    set(next)
  }
  return (
    <button className="ghost" onClick={toggle} aria-label="Toggle light / dark" title="Light / Dark">
      <Contrast />
    </button>
  )
}
