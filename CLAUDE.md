# CLAUDE.md

見た目（特にタイポグラフィ）を変更するときは、**作業の前に必ず `DESIGN.md` を読むこと。**

- `DESIGN.md` の規則は**絶対**。持ち主（Goma）がチャットで明示的に変更を指示しない限り、逸脱しない。
- 書体は **Gen Interface JP**（見出しは Display 版）。例外はコードだけで、`Soup Code`（PlemolJP のサブセット）。
- 文字サイズ・行送り・余白・色・角丸は `src/design/tokens.css` のトークンだけを使う。値を直書きしない。
- 組版の基底ルールは `src/design/typography.css`。新しいコンポーネントはこれを前提に書く。
- ルールを変える指示を受けたら、先に `DESIGN.md` と `src/design/` を更新してから実装する。
- UI の方針は `DESIGN.md` §8（サイト名なし、操作は薄いアイコン、UI 文言は英語か記号、ライト/ダークのワンボタン切替）と §9（編集）に従う。
- UI を変更したら、`DESIGN.md` §13 の手順で確認する。
