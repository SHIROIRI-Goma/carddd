/** 旧キーに保存された値を新キーへ移す（サービス名変更 cardnotes → soup）。移したら旧キーは消す */
export function readMigrated(key: string, oldKey: string): string | null {
  try {
    const v = localStorage.getItem(key)
    if (v !== null) return v
    const old = localStorage.getItem(oldKey)
    if (old === null) return null
    localStorage.setItem(key, old)
    localStorage.removeItem(oldKey)
    return old
  } catch {
    return null
  }
}
