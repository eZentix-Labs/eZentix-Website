import 'dotenv/config'
import mongoose from 'mongoose'
import app from './app.js'
import connectDB from './config/db.js'
import { settingProblems } from './config/checkSettings.js'

const PORT = process.env.PORT || 5000

/* --mem (npm run dev:mem) spins up a temporary MongoDB instead of
   using MONGO_URI — handy before you have installed one. */
const useMemoryDb = process.argv.includes('--mem') || process.env.USE_MEMORY_DB === 'true'

/* Render waits 30 seconds between asking and forcing. */
const LAST_CALL_MS = 25000

async function start() {
  const problems = settingProblems({ ...process.env, USE_MEMORY_DB: String(useMemoryDb) })
  if (problems.length) throw Object.assign(new Error(problems.join('\n        ')), { settings: true })

  let memory
  if (useMemoryDb) {
    const { default: startMemoryMongo } = await import('./config/memoryDb.js')
    memory = await startMemoryMongo()
  }

  await connectDB()

  /* A throwaway database starts empty, so plant a team login. */
  if (useMemoryDb) {
    const { seedDatabase } = await import('./seed/seed.js')
    await seedDatabase()
  }

  const server = app.listen(PORT, () => console.log(`[api] http://localhost:${PORT}`))
  stopGently(server, memory)
}

/* A new release asks this one to stop. Take nothing new, finish what is under
   way (a WhatsApp answer, an alert), then go. The process ends by itself once
   nothing is left. */
function stopGently(server, memory) {
  let stopping = false
  const stop = (signal) => {
    if (stopping) return
    stopping = true
    console.log(`[api] ${signal}: finishing what is under way`)
    setTimeout(() => {
      console.error('[api] could not finish in time')
      process.exit(1)
    }, LAST_CALL_MS).unref()
    /* A kept-open connection would hold us back after its last answer. */
    const idle = setInterval(() => server.closeIdleConnections(), 200)
    server.close(async () => {
      clearInterval(idle)
      await mongoose.connection.close().catch((err) => console.error('[db]', err.message))
      await memory?.stop()
      console.log('[api] stopped')
    })
  }
  process.on('SIGTERM', stop)
  process.on('SIGINT', stop)
}

start().catch((err) => {
  console.error('[start]', err.message)
  if (err.settings) process.exit(1)
  console.error('     If this is the database: start MongoDB, or set MONGO_URI in server/.env,')
  console.error('     or run `npm run dev:mem` for a throwaway database.')
  process.exit(1)
})
