import { useState } from 'react'
import { loadSettings, saveSettings, testAccess, type Settings } from '../lib/github'

export default function SettingsView() {
  const [s, setS] = useState<Settings>(loadSettings)
  const [result, setResult] = useState('')
  const [bad, setBad] = useState(false)
  const set = (k: keyof Settings) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setS({ ...s, [k]: e.target.value.trim() })

  const save = () => {
    saveSettings(s)
    setBad(false)
    setResult('Saved in this browser.')
  }
  const test = async () => {
    setResult('…')
    setBad(false)
    try {
      setResult(await testAccess(s))
    } catch (e) {
      setBad(true)
      setResult((e as Error).message)
    }
  }

  return (
    <div className="card-page">
      <h1>Settings</h1>
      <p className="hint">
        Use a fine-grained token limited to this repository (Contents: Read and write). It stays in this browser only.
      </p>
      <label>Owner<input value={s.owner} onChange={set('owner')} placeholder="your-name" /></label>
      <label>Repository<input value={s.repo} onChange={set('repo')} placeholder="repository" /></label>
      <label>Branch<input value={s.branch} onChange={set('branch')} placeholder="main" /></label>
      <label>Token<input type="password" value={s.token} onChange={set('token')} placeholder="github_pat_…" autoComplete="off" /></label>
      <div className="actions">
        <button className="button primary" onClick={save}>Save</button>
        <button className="button" onClick={test}>Test</button>
      </div>
      {result && <p className={`notice${bad ? ' error' : ''}`}>{result}</p>}
    </div>
  )
}
