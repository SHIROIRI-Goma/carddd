import { createRoot } from 'react-dom/client'
import './design/tokens.css'
import './design/fonts.css'
import './design/typography.css'
import 'gen-interface-jp/400.css'
import 'gen-interface-jp/700.css'
import 'gen-interface-jp/display-700.css'
import App from './App'
import './styles.css'

createRoot(document.getElementById('root')!).render(<App />)
