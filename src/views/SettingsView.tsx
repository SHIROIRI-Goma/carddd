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
    setResult('保存しました（このブラウザの localStorage に保存されます）')
  }
  const test = async () => {
    setResult('確認中…')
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
      <h1>設定</h1>
      <p className="hint">
        編集に使う GitHub リポジトリと Fine-grained personal access token（対象リポジトリの Contents: Read and write のみ）を入力します。
        トークンはこのブラウザにだけ保存され、他へは送信されません。
      </p>
      <label>オーナー<input value={s.owner} onChange={set('owner')} placeholder="your-name" /></label>
      <label>リポジトリ<input value={s.repo} onChange={set('repo')} placeholder="cardnotes" /></label>
      <label>ブランチ<input value={s.branch} onChange={set('branch')} placeholder="main" /></label>
      <label>トークン<input type="password" value={s.token} onChange={set('token')} placeholder="github_pat_…" autoComplete="off" /></label>
      <div className="actions">
        <button className="button primary" onClick={save}>保存</button>
        <button className="button" onClick={test}>接続テスト</button>
      </div>
      {result && <p className={`notice${bad ? ' error' : ''}`}>{result}</p>}
    </div>
  )
}
