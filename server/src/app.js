import express from 'express'
import cors from 'cors'
import morgan from 'morgan'

import routes from './routes/index.js'
import { corsOrigin } from './config/origins.js'
import { dbAnswers, needDb } from './config/db.js'
import { notFound, errorHandler } from './middleware/error.js'

const app = express()

/* Render puts one proxy in front of us; without this every visitor would
   share one address and one rate limit. */
app.set('trust proxy', 1)
app.disable('x-powered-by')

app.use(cors({ origin: corsOrigin(process.env.CLIENT_ORIGIN) }))
/* The signature on a WhatsApp call covers the exact bytes, so that one address
   keeps them unread. */
app.use('/api/whatsapp/webhook', express.raw({ type: () => true, limit: '3mb' }))
app.use(express.json({ limit: '50kb' }))
/* Without what follows the ?: the team searches for names and phone numbers,
   and those do not belong in a log. */
morgan.token('path', (req) => req.originalUrl.split('?')[0])
if (process.env.NODE_ENV !== 'test') app.use(morgan(':method :path :status :res[content-length] - :response-time ms'))

app.get('/api/health', async (req, res) => {
  const db = await dbAnswers()
  res.status(db ? 200 : 503).json({ ok: db, db, at: new Date().toISOString() })
})
app.use('/api', needDb, routes)

app.use(notFound)
app.use(errorHandler)

export default app
