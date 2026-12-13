# DESIGN.md — タイポグラフィとデザインシステム

> **この文書のタイポグラフィ規則は絶対です。** 以後の機能追加・見た目の変更でも遵守します。
> 例外は、持ち主（Goma）がチャットで明示的に変更を指示したときだけです。その場合は、先にこの文書と `src/design/` を更新してから実装します。

## 1. 原則

1. **書体は Gen Interface JP のみ。** 本文・UI・入力欄・コードを含め、サイト内のすべての文字に使う。等幅書体、`system-ui`、他の和文書体へ切り替えない。
2. **文字サイズは調和数列のスケールからだけ選ぶ。** 場当たり的な値（`15px`、`1.05rem` など）を書かない。
3. **縦のリズムは 4px グリッドと本文1行（28px）、余白は 8px × フィボナッチ数。**
4. **和文はベタ組み。** 字間（`letter-spacing`）は触らない。見出しの字詰めは Display 版が担う。
5. **和欧文の間隔・約物の処理はブラウザの組版機能に任せる。** 原稿（Markdown）に半角スペースを手で入れない。
6. **長さは rem、細部（罫線）だけ px。** `:root` に固定の px `font-size` を置かない（ユーザーの文字サイズ設定を尊重する）。

## 2. 出典

- 組版 CSS: https://www.tak-dcxi.com/article/typography-css/
- 音楽・数学・タイポグラフィ（調和数列、縦のリズム、余白スケール）: https://standard.shiftbrain.com/blog/music-math-typography
- 書体: https://gen.typesetting.jp/ （npm: `gen-interface-jp`、SIL OFL 1.1。`public/OFL-Gen-Interface-JP.txt` を同梱）

## 3. 書体

| 用途 | font-family | 太さ |
|---|---|---|
| 本文・UI・コード・入力欄 | `"Gen Interface JP"` | 400（通常）、700（太字・強調） |
| 見出し（h1〜h6、サイト名、タイル見出し、タイトル入力） | `"Gen Interface JP Display"` | 700 |

- `font-weight` は数値（400 / 700）で管理し、`normal` / `bold` / `bolder` は使わない。読み込んでいない太さを指定しない（合成太字の防止）。太さを足すときは `main.tsx` の読み込みも足す。
- Display 版は字間が詰まった版で、**見出しの字詰め（記事でいう `palt` 相当）はこれが担う**。見出しに `font-feature-settings: "palt"` は指定しない（このフォントに `palt` / `pkna` / `chws` は無い。実測済み）。
- 実測所見: かなの送り幅は 0.94em（Display は約 0.90em）で、書体側で調整済み。`halt` `vhal` `pwid` `tnum` `pnum` `kern` を持つ。

## 4. 文字サイズ（基準 16px × 8/n）

| n | 値 | トークン | 役割 | 行送り（単位なし） |
|---|---|---|---|---|
| 4 | 32px | `--fs-title` | カードのタイトル（狭い画面は n=5 の 25.6px） | 1.25（→40px / 32px） |
| 6 | 21.333px | `--fs-h2` | 本文中の中見出し | 1.5（→32px） |
| 7 | 18.286px | `--fs-h3` | 小見出し、タイル見出し、サイト名 | 1.3125（→24px） |
| 8 | 16px | `--fs-body` | 本文・入力欄（iOS のズーム防止のため入力欄も 16px 以上） | 1.75（→28px） |
| 9 | 14.222px | `--fs-small` | タイルの抜粋、ボタン、注意書き、コード | 1.6875（→24px） |
| 10 | 12.8px | `--fs-caption` | 日付、ラベル、補足 | 1.5625（→20px） |

- 使うのは `--fs-*` トークンだけ。n=1〜3、5 は用意してあるが、役割を決めてから使う。
- 狭い画面ではスケール上の段を切り替える。`clamp()` などで連続値にしない。
- `line-height` は単位なしの数値。`line-height: 1` は使わない。

## 5. 余白と縦のリズム

- 余白は `--sp-1..6` = 8 / 16 / 24 / 40 / 64 / 104px（8px × 1,2,3,5,8,13）。
- 本文の流れ: **段落の下 = 1行分（`--line` = 28px）、見出しの上 = 2行分（56px）、見出しの下 = 16px。**
- 行長（`--measure`）= 40rem（全角40字）。タイルの幅 = 16rem（256px = 128px × 2）。
- 全角文字の幅がそろう性質を使う: 本文 8字 = 128px、見出し（n=3）3字、キャプション 10字が同幅。

## 6. 組版ルール（`src/design/typography.css`）

`:root` に指定: `text-autospace: normal`、`text-spacing-trim: trim-start`、`line-break: strict`、`overflow-wrap: anywhere`。`word-break` は初期値のまま。

| 項目 | 決まり |
|---|---|
| 字間 | `letter-spacing: 0`。和文本文はベタ組み。 |
| カーニング | 和文本文 `font-kerning: none`、英文（`:lang(en)`）と見出しは `normal`。 |
| 見出しの折り返し | `text-wrap: balance`、和文は `@supports` 内で `word-break: auto-phrase`。 |
| 段落の折り返し | 和文の段落に `text-wrap: pretty` は指定しない（Safari で `balance` と同じ改行になる不具合のため）。 |
| 揃え | `text-align: justify` は使わない。 |
| 強調 | 和文の `em` は斜体にせず 700。`strong` も 700 を明示。`var` は斜体のまま。 |
| 自動間隔の停止 | `pre` / `textarea` / テキスト入力は `no-autospace`、`pre` / `textarea` は `text-spacing-trim: space-all`。 |
| 日付・数字 | `time` は `ideograph-alpha`（先に `no-autospace` を書いて非対応環境に備える）、`tabular-nums`。 |
| 約物のぶら下げ | `.prose` の `p` / `li` に `hanging-punctuation: last allow-end`（Safari のみ、`@supports` 内）と行末の 1ic 余白。 |
| 余白トリム | `text-box: trim-both ideographic-ink` を見出しに（対応ブラウザのみ、`@supports` 内）。 |
| lang | `<html lang="ja">`。英文のまとまりには `lang="en"` を付ける。 |

## 7. 禁止事項

- Gen Interface JP 以外の書体、`monospace`、`system-ui`、`sans-serif` 単独指定。
- スケール外の文字サイズ、`:root` の固定 px `font-size`。
- 和文の `letter-spacing`、和文の斜体、和文の `text-wrap: pretty`、`text-align: justify`、`line-height: 1`。
- 見出しへの `palt` 指定、`font-weight: normal|bold|bolder`、未読み込みの太さ。
- Markdown 本文に和欧文の間の半角スペースを手で入れること。

## 8. 既知の取捨

- コードブロックも Gen Interface JP（等幅ではない）なので、桁揃えは保証されない。これは「すべてのフォントに Gen Interface JP」という指示に基づく意図的な選択。
- 和文本文のカーニングを切っているため、日本語の段落に混ざる英単語は Inter 由来のカーニングが効かない。見出しは `normal`。
- ここで使う新しい CSS の機能（`text-autospace`、`text-spacing-trim`、`auto-phrase`、`text-box`、`hanging-punctuation`）は対応ブラウザに差がある。非対応でも崩れない書き方にしてあり、検証は Chromium で行った。`text-box-edge: ideographic-ink` は、検証に使った Chromium 158 では未対応だった。

## 9. UI 方針（持ち主の指示による決定事項）

文字に集中できること、ソリッドでモダンでシンプルなことが目的。以下も、持ち主が明示的に変えない限り守る。

1. **画面内にサイト名・サブタイトルは置かない。** ブラウザのタブ名（`src/config.ts`）にだけ使う。
2. **操作ボタン（Search / New / Theme / Settings / Back / Edit / Create）は極力目立たせない。すべてアイコンで、文字ラベルは置かない。** 通常は不透明度 .22 の薄い線画、ホバーとキーボードフォーカスで現れる。タッチ端末（hover なし）は .5。アイコンは 1.5px 線の SVG（`views/Icons.tsx`）。
3. **UI の文言は英語か記号だけ。** 例: Search / New / Save / Cancel / Delete / Settings。カードの本文とタイトルは自由（日本語可）。新しい UI 文言も英語にする。
4. **テーマはライト／ダークの2つ、ワンボタン（`ThemeToggle`）で切り替える。** `<html data-theme>` で制御し、`localStorage` に保存。保存値が無ければ OS の設定に従う。描画前に `index.html` のインラインスクリプトで決めてちらつきを防ぐ。
5. **色は `tokens.css` のトークンだけを使う。** どちらのテーマも純白・純黒を使わず、彩度を抑える。本文のコントラストは約 12:1。ライト: 背景 `#f3f3ef` / 文字 `#262624`。ダーク: 背景 `#17181a` / 文字 `#d9d9d4`。
6. **検索は右上のアイコンにまとめる。** 押すと入力欄がバーの中に開き、Esc で閉じて検索語を消す。どのページからでも、入力するとホームの絞り込み結果へ移る。ホームに常設の検索欄は置かない。
7. **エディタは左に入力、右にプレビュー（狭い画面は上下）。** プレビューは公開ページと同じ描画（タイトル、本文のスタイル）にする。入力欄の上に常時表示の書式パレット（`[[ ]]` `B` `I` `<>` `H2` `H3` `•` `>` ` ``` ` `—`）を置き、ラベルは記号か英語。選択した語を `[[ ]]` などで囲み、もう一度押すと外れる。ショートカット: Ctrl/⌘+K（リンク）、B、I、S（保存）。書式の適用は `execCommand` を通し、元に戻す操作が効くようにする。ロジックは `src/lib/format.ts`。
8. **カードページの下部は Backlinks だけ。** 内向きのリンク（Links）は本文中に出ているので重複させない。表示は**タイル**で、見出し文字は置かず、リンクのアイコン（`Link`）だけを薄く添える。タイルは通常グレーアウト（不透明度 .3 + モノクロ）、**ホバーかフォーカスしたカードだけ**が通常の濃さで読める（タッチ端末は .6）。
   - **ハッシュタグ**: `#語句` はバックリンクと同じ「参照」として働く。`#語句` は行頭・空白・和文の句読点・括弧の直後から、空白か句読点まで。空白のない和文の途中では囲み形式 `#語句#` を使う。タグをクリックすると同名のカードに移り、カードが無ければ、参照しているカードのタイルを主役（通常の濃さ）に見せる（作成は薄い `+`）。コードの中、URL の `#fragment`、`C#` はタグにしない。ロジックは `src/lib/cards.ts`（抽出）と `src/lib/markdown.ts`（描画）。エディタのパレットにも `#` ボタンがある。
9. **形はソリッド。** 角丸は 2px（`--radius`）、影なし、枠は 1px の細線、ホバーは枠色の変化のみ（動きや拡大は使わない）。主要ボタンは `--ink` の塗り（モノクロ）。アクセント色はリンクとフォーカスのみ。

## 10. 検証の手順

1. `npm run build` が通ること。
2. `document.fonts` で `Gen Interface JP`（400 / 700）と `Gen Interface JP Display`（700）が読み込まれていること。
3. 本文が `16px / 28px`、見出しがスケールどおりのサイズと行送りで描画されること（計算済みスタイルで確認）。
4. 広い画面と狭い画面（390px 幅）の両方で目視確認すること。
