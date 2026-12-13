import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// base './' : GitHub Pages のサブパス (/<repo>/) でもそのまま動く
export default defineConfig({
  base: './',
  plugins: [react()],
})
