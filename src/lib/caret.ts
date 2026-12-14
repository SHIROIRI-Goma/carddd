/**
 * 描画された本文をクリックした位置から、Markdown 原文での文字位置を推定する。
 * クリック位置の前後の文字列を原文から探す（見つからない、または一意にならなければ null）。
 */
export function caretFromPoint(x: number, y: number, source: string): number | null {
  const d = document as Document & {
    caretPositionFromPoint?: (x: number, y: number) => { offsetNode: Node; offset: number } | null
    caretRangeFromPoint?: (x: number, y: number) => Range | null
  }
  let node: Node | null | undefined
  let off = 0
  if (d.caretPositionFromPoint) {
    const p = d.caretPositionFromPoint(x, y)
    node = p?.offsetNode
    off = p?.offset ?? 0
  } else if (d.caretRangeFromPoint) {
    const r = d.caretRangeFromPoint(x, y)
    node = r?.startContainer
    off = r?.startOffset ?? 0
  }
  if (!node || node.nodeType !== Node.TEXT_NODE) return null
  return locate(node.textContent ?? '', off, source)
}

/** text の off 文字目に対応する source 内の位置。前後の文字を広げながら、一意に決まるものを探す */
export function locate(text: string, off: number, source: string): number | null {
  for (let n = 4; n <= 24; n += 4) {
    const before = text.slice(Math.max(0, off - n), off)
    const after = text.slice(off, off + n)
    const probe = before + after
    if (probe.length < 3) return null
    const i = source.indexOf(probe)
    if (i < 0) return null
    if (source.indexOf(probe, i + 1) < 0) return i + before.length
    if (before.length === off && after.length === text.length - off) break // これ以上広げられない
  }
  return null
}
