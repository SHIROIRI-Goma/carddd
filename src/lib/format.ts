// Markdown 書式の挿入ロジック（純粋関数）。textarea の値と選択範囲を受け取り、置換内容を返す。
export type Change = {
  from: number // 置換する範囲の始点
  to: number // 置換する範囲の終点
  text: string // 置換後の文字列
  sel: [number, number] // 置換後の選択範囲（新しい全文での位置）
}

/** 選択範囲を before / after で囲む。すでに囲まれていれば外す（トグル）。選択が空なら間にカーソルを置く */
export function wrap(value: string, s: number, e: number, before: string, after: string): Change {
  const sel = value.slice(s, e)
  const skipOuter = before === '*' && value[s - 2] === '*' // **太字** の内側を斜体として外さない

  if (!skipOuter && value.slice(s - before.length, s) === before && value.slice(e, e + after.length) === after) {
    const from = s - before.length
    return { from, to: e + after.length, text: sel, sel: [from, from + sel.length] }
  }
  if (sel.length >= before.length + after.length && sel.startsWith(before) && sel.endsWith(after)) {
    const inner = sel.slice(before.length, sel.length - after.length)
    return { from: s, to: e, text: inner, sel: [s, s + inner.length] }
  }
  const text = before + sel + after
  const a = s + before.length
  return { from: s, to: e, text, sel: sel ? [a, a + sel.length] : [a, a] }
}

/** 選択にかかる各行の先頭に prefix を付ける。すべての行に付いていれば外す。見出しは他のレベルを置き換える */
export function linePrefix(value: string, s: number, e: number, prefix: string, heading = false): Change {
  const lineStart = value.lastIndexOf('\n', s - 1) + 1
  const endPos = e > s && value[e - 1] === '\n' ? e - 1 : e
  const nl = value.indexOf('\n', endPos)
  const lineEnd = nl === -1 ? value.length : nl
  const lines = value.slice(lineStart, lineEnd).split('\n')

  const targets = lines.length === 1 ? lines : lines.filter((l) => l.trim() !== '')
  const allHave = targets.length > 0 && targets.every((l) => l.startsWith(prefix))

  const out = lines.map((l) => {
    if (lines.length > 1 && l.trim() === '') return l
    if (allHave) return l.slice(prefix.length)
    const bare = heading ? l.replace(/^#{1,6}\s+/, '') : l
    return prefix + bare
  })
  const text = out.join('\n')
  const sel: [number, number] =
    lines.length === 1 ? [lineStart + text.length, lineStart + text.length] : [lineStart, lineStart + text.length]
  return { from: lineStart, to: lineEnd, text, sel }
}

/** コードブロック（```）で囲む / 外す */
export function codeFence(value: string, s: number, e: number): Change {
  const needNl = s > 0 && value[s - 1] !== '\n'
  return wrap(value, s, e, (needNl ? '\n' : '') + '```\n', '\n```')
}

/** 区切り線を現在の行の下に入れる */
export function rule(value: string, s: number, e: number): Change {
  const atLineStart = e === 0 || value[e - 1] === '\n'
  const text = (atLineStart ? '' : '\n') + '---\n'
  const pos = e + text.length
  return { from: e, to: e, text, sel: [pos, pos] }
}
