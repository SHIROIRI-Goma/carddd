# Soup

[English](./README.md) · [日本語](./README.ja.md)

一人で使う、カード型のノートです。GitHub Pages で公開します。1カード = `cards/` の中の Markdown 1ファイルで、ブラウザ上で書くと、保存のたびにリポジトリへコミットされます。サーバーもデータベースも要りません。

## 特長

- **Markdown のカード。** `cards/` の中のただのファイル。サイトからも、好きなエディタからも編集できます。
- **リンクとバックリンク。** `[[カード名]]` も `#タグ` も、カード同士をつなぎます。バックリンクは各カードの下に自動で並びます。
- **その場で編集。** 文字をクリックすると、同じ組版・同じ位置のまま入力欄になります。書式パレット付き。見出しをクリックすると改名でき、他のカードの参照も自動で書き換わります。
- **ピン留め。** ピンしたカードはホームの上段に並びます。
- 検索、ライト／ダークの切り替え、スマートフォンでも崩れないレイアウト。

## セットアップ

1. **公開する。** GitHub に公開リポジトリを作り、このコードを `main` に push します。Settings → Pages → Source を **GitHub Actions** にしてください。push のたびに自動でビルド・公開されます（`.github/workflows/deploy.yml`）。
2. **編集用のトークンを作る。** GitHub → Settings → Developer settings → Fine-grained tokens。対象はこのリポジトリのみ、権限は **Contents: Read and write** だけにします。
3. **つなぐ。** サイトを開き、右上の `···`（Settings）でトークンを入力して Test → Save。`github.io` では、オーナーとリポジトリ名は URL から判別されます。トークンはそのブラウザの `localStorage` にだけ保存されます。

`cards/` に入っているのはサンプルです。自由に消してください。

## 書く

| 操作 | 方法 |
|---|---|
| 新しいカード | 上部バーの `+` |
| 編集 | 本文（または鉛筆）をクリック。タイトルをクリックすると改名 |
| 保存 / 破棄 | `✓` または Ctrl/⌘+S ／ `×` または Esc |
| リンク・太字・斜体 | Ctrl/⌘+K / B / I、またはパレット |
| ピン留め | カードのピンのアイコン |

保存したカードは、デプロイが終わると（通常1分ほど）サイトに反映されます。それまでは、再読み込みすると前の内容が表示されます。

```
[[カード名]]  [[カード名|表示名]]  #タグ  #タグ#
```

`#タグ#` は囲み形式で、空白のない日本語の文の途中でタグを書くときに使います。

カードのファイルはこの形です（`pinned` は任意。`draft: true` を付けるとサイトには出ませんが、ファイルはリポジトリ上で読めます）。

```
---
created: 2026-12-13T14:00:00+09:00
updated: 2026-12-13T14:00:00+09:00
pinned: true
---

Markdown の本文。
```

## 開発

Node 22 が必要です。

```
npm install
npm run dev      # public/cards.json を作って Vite を起動
npm run build    # 型検査して dist/ にビルド
```

```
cards/            カード
scripts/          cards.json の生成、コード用書体のサブセット化
src/design/       デザイントークン、組版ルール、書体
src/lib/          カードとリンク、GitHub API、Markdown、編集の補助
src/views/        各画面
DESIGN.md         デザインシステム
```

## デザイン

タイポグラフィ・余白・色・UI の決まりは [DESIGN.md](./DESIGN.md) にあります。文字は [Gen Interface JP](https://gen.typesetting.jp/)、コードは [PlemolJP](https://github.com/yuru7/PlemolJP) のサブセットです。どちらも SIL Open Font License です（`public/OFL-*.txt`）。

## 注意

- リポジトリは公開なので、すべてのカードは誰でも読めます。
- 画像にはまだ対応していません。
