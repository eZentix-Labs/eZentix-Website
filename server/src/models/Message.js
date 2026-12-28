import mongoose from 'mongoose'

/* One WhatsApp message, in either direction. */
const messageSchema = new mongoose.Schema(
  {
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
    /* WhatsApp's own id. The same message can be delivered to us twice. */
    waId: { type: String, default: undefined },
    way: { type: String, enum: ['in', 'out'], required: true },
    /* Outgoing: sent from here, or typed on the phone. */
    from: { type: String, enum: ['owner', 'here', 'phone'], required: true },
    type: { type: String, default: 'text' },
    text: { type: String, default: '' },
    /* unsure: we asked WhatsApp to send it and never heard back. */
    state: { type: String, enum: ['', 'sending', 'sent', 'delivered', 'read', 'failed', 'unsure'], default: '' },
    problem: { type: String, default: '' },
    byName: { type: String, default: '' },
    at: { type: Date, required: true },
    /* Has the customer's money in it, which staff may not read. */
    money: { type: Boolean, default: false },
    /* Saved, but the customer's record does not show it yet. */
    pending: { type: Boolean, default: undefined },
  },
  { timestamps: false },
)
messageSchema.index({ waId: 1 }, { unique: true, partialFilterExpression: { waId: { $type: 'string' } } })
messageSchema.index({ business: 1, at: -1, _id: -1 })

export default mongoose.model('Message', messageSchema)
