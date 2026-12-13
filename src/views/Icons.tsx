// 1.5px の線で描く小さなアイコン。色は currentColor、サイズは 1rem。
const base = {
  width: '1rem', height: '1rem', viewBox: '0 0 16 16', fill: 'none',
  stroke: 'currentColor', strokeWidth: 1.5, strokeLinecap: 'square' as const, 'aria-hidden': true,
}
export const Back = () => <svg {...base}><path d="M13 8H3M7 4 3 8l4 4" /></svg>
export const Plus = () => <svg {...base}><path d="M8 2v12M2 8h12" /></svg>
export const Dots = () => (
  <svg {...base} fill="currentColor" stroke="none">
    <circle cx="3" cy="8" r="1.25" /><circle cx="8" cy="8" r="1.25" /><circle cx="13" cy="8" r="1.25" />
  </svg>
)
export const Contrast = () => (
  <svg {...base} strokeLinecap="butt">
    <circle cx="8" cy="8" r="5.5" /><path d="M8 2.5v11" /><path d="M8 2.5a5.5 5.5 0 0 1 0 11z" fill="currentColor" />
  </svg>
)
export const Search = () => (
  <svg {...base}><circle cx="7" cy="7" r="4.5" /><path d="M10.5 10.5 14 14" /></svg>
)
