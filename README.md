# Soup

[English](./README.md) · [日本語](./README.ja.md)

A card-style notebook for one person, published on GitHub Pages. One card is one Markdown file in `cards/`. You write in the browser, and every save is a commit to your repository. No server, no database.

## Features

- **Cards as Markdown.** Plain files in `cards/`, edited from the site or from any editor.
- **Links and backlinks.** `[[Card]]` and `#tag` both link cards; backlinks appear at the bottom of each card automatically.
- **Edit in place.** Click the text to edit it where it is: same typography, same position, with a formatting palette. Click the title to rename; references in other cards are rewritten for you.
- **Pins.** Pinned cards stay at the top of the home page.
- **Search, light and dark themes**, and a layout that works on phones.

## Setup

1. **Publish.** Create a public GitHub repository, push this code to `main`, and set Settings → Pages → Source to **GitHub Actions**. The site is rebuilt and deployed on every push (`.github/workflows/deploy.yml`).
2. **Create a token for editing.** GitHub → Settings → Developer settings → Fine-grained tokens. Limit it to this repository with **Contents: Read and write** only.
3. **Connect.** Open the site, go to Settings (the `···` icon, top right), enter the token, press Test, then Save. On `github.io` the owner and repository are detected from the URL. The token is kept in this browser's `localStorage` only.

The `cards/` folder holds sample cards; delete them freely.

## Writing

| Action | How |
|---|---|
| New card | `+` in the top bar |
| Edit | Click the text (or the pencil), or click the title |
| Save / discard | `✓` or Ctrl/⌘+S / `×` or Esc |
| Link, bold, italic | Ctrl/⌘+K / B / I, or the palette |
| Pin | The pin icon on the card |

A saved card appears on the site once the deploy finishes, usually within a minute. Until then, reloading shows the previous version.

```
[[Card]]  [[Card|label]]  #tag  #tag#
```

`#tag#` is the enclosed form, for tags written inside unspaced Japanese text.

A card file looks like this (`pinned` is optional; `draft: true` hides a card from the site, though the file stays readable in the repository):

```
---
created: 2026-12-13T14:00:00+09:00
updated: 2026-12-13T14:00:00+09:00
pinned: true
---

Body in Markdown.
```

## Development

Requires Node 22.

```
npm install
npm run dev      # generates public/cards.json, then starts Vite
npm run build    # type-check and build to dist/
```

```
cards/            the cards
scripts/          cards.json generator, code-font subsetting
src/design/       design tokens, typesetting rules, fonts
src/lib/          cards and links, GitHub API, Markdown, editing helpers
src/views/        screens
DESIGN.md         the design system
```

## Design

Typography, spacing, color and UI rules are in [DESIGN.md](./DESIGN.md). Text is set in [Gen Interface JP](https://gen.typesetting.jp/); code in a subset of [PlemolJP](https://github.com/yuru7/PlemolJP). Both are under the SIL Open Font License (`public/OFL-*.txt`).

## Notes

- The repository is public, so every card is publicly readable.
- Images are not supported yet.
