export type Theme = 'light' | 'dark'
const KEY = 'cardnotes.theme'

export function getTheme(): Theme {
  return document.documentElement.dataset.theme === 'dark' ? 'dark' : 'light'
}

export function setTheme(t: Theme) {
  document.documentElement.dataset.theme = t
  try {
    localStorage.setItem(KEY, t)
  } catch {
    /* 保存できない環境では、その場かぎりの切り替えにする */
  }
}
