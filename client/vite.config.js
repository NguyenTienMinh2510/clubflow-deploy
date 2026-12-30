import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The front end calls relative /api paths only. Both `npm run dev` and
// `npx vite preview` forward them to the Express server or the mock on 3001.
const api = { '/api': 'http://localhost:3001' }

export default defineConfig({
  plugins: [react()],
  server: { proxy: api },
  preview: { proxy: api },
})
