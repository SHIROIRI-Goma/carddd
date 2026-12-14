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
export const Link = () => (
  <svg {...base} viewBox="0 0 24 24" strokeWidth={2} strokeLinecap="round">
    <path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" />
    <path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" />
  </svg>
)
export const Pencil = () => <svg {...base}><path d="M10.5 3 13 5.5 5.5 13H3v-2.5zM9 4.5 11.5 7" /></svg>
export const Check = () => <svg {...base}><path d="M3 8.5 6.5 12 13 4.5" /></svg>
export const Trash = () => (
  <svg {...base}><path d="M2.5 4.5h11M6 4.5V2.5h4v2M4 4.5l.6 9h6.8l.6-9M7 7v4M9 7v4" /></svg>
)
export const Close = () => <svg {...base}><path d="M3.5 3.5l9 9M12.5 3.5l-9 9" /></svg>
export const Pin = ({ filled = false }: { filled?: boolean }) => (
  <svg {...base} strokeLinejoin="round">
    <path d="M6 2.5h4M7 2.5v4L5 9.5h6L9 6.5v-4M8 9.5V14" />
    {filled && <path d="M7 6.5 5 9.5h6L9 6.5z" fill="currentColor" />}
  </svg>
)
