import mongoose from 'mongoose'

/* The sign-in code of a phone, and how often one was asked for today. One per
   number. The code itself is not here: it is worked out from `salt` and the
   server's secret. MongoDB deletes the record a day after the first request. */
const loginCodeSchema = new mongoose.Schema({
  phone: { type: String, required: true, unique: true },
  /* Empty once the code has been used. */
  salt: { type: String, default: '' },
  goodUntil: { type: Date, required: true },
  sentAt: { type: Date, required: true },
  /* Wrong or right, every code typed in: all of them, and by each asker. */
  tries: { type: Number, default: 0 },
  triesBy: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
  /* Codes sent since the record was made. */
  sends: { type: Number, default: 0 },
  sendsBy: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
  /* Goes up with every request, so two at once cannot both send. */
  turn: { type: Number, default: 0 },
  expiresAt: { type: Date, required: true, expires: 0 },
}, { minimize: false })

export default mongoose.model('LoginCode', loginCodeSchema)
