import mongoose from 'mongoose'

/* What WhatsApp told us about a message before the message itself was saved:
   that it arrived, was refused, or was taken back. Used when the message
   comes, deleted by MongoDB itself after a day if it never does. */
const earlyNoticeSchema = new mongoose.Schema({
  waId: { type: String, required: true, index: true },
  state: { type: String, enum: ['sent', 'delivered', 'read', 'failed', 'deleted'], required: true },
  problem: { type: String, default: '' },
  at: { type: Date, default: Date.now, expires: 24 * 60 * 60 },
})

export default mongoose.model('EarlyNotice', earlyNoticeSchema)
