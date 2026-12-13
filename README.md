# cardnotes

日記・書き散らし用のカード型ホームページ。1カード = `cards/タイトル.md`、GitHub Pages で公開、ブラウザ上のエディタから GitHub にコミットして保存します。

## 使い方

### 1. リポジトリを作って公開する
1. GitHub に空のリポジトリを作る（Public）。
2. このフォルダの中身を push する（`main` ブランチ）。
3. リポジトリの Settings → Pages → Source を **GitHub Actions** にする。
4. push のたびに自動でビルド・公開される（`.github/workflows/deploy.yml`）。

### 2. 編集用トークンを作る
1. GitHub → Settings → Developer settings → Personal access tokens → **Fine-grained tokens** → Generate。
2. Repository access は **このリポジトリのみ**、Permissions は **Contents: Read and write** のみ。
3. 公開サイトの「設定」画面に オーナー / リポジトリ / ブランチ / トークン を入力して保存 →「接続テスト」。
   トークンはそのブラウザの localStorage にだけ保存される。

### 3. 書く
- 「新規」でタイトルと本文を書いて保存 → GitHub にコミット → 数十秒〜1分で公開サイトに反映。
- `[[カード名]]` で内部リンク、`[[カード名|表示名]]` で表示名つき。まだ無いカードへのリンクは点線で表示され、クリックすると新規作成になる。
- バックリンクはカード下部に自動で表示される。
- Ctrl/⌘+S で保存。

## ローカル開発
```
npm install
npm run dev
```
`cards/*.md` を直接編集して試せる（`npm run cards` で `public/cards.json` が再生成される）。

## デザイン
見た目（特にタイポグラフィ）の決まりごとは [DESIGN.md](./DESIGN.md) にまとめてあります。書体は Gen Interface JP のみで、文字サイズ・余白は `src/design/tokens.css` のトークンから選びます。

## 仕組み
- `scripts/build-cards.mjs` が `cards/*.md` を `cards.json` にまとめる。リンク・バックリンクはブラウザ側で計算する。
- 保存直後はサイトの `cards.json` がまだ古いので、手元の状態を先に更新して表示する（ページを再読み込みすると、ビルド完了までは古い内容に戻る）。
- カードのファイル形式:
  ```
  ---
  created: 2026-12-13T14:00:00+09:00
  updated: 2026-12-13T14:00:00+09:00
  ---

  本文
  ```
  `draft: true` を frontmatter に足すと公開サイトには出ない（ただしリポジトリ自体は公開なのでファイルは読める）。

## 既知の制限（最小版）
- タイトルの変更（リネーム）は未対応。
- 画像・タグ(`#tag`)・ライブプレビューは未実装。
