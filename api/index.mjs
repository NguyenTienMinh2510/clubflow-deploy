// Vercel runs the whole Express app as this one function; the built client is served by its CDN (vercel.json).
import { createApp } from '../server/src/app.js'
import { seedIfEmpty } from '../server/src/seed.js'

await seedIfEmpty()

export default createApp()
