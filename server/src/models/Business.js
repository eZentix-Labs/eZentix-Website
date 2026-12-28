import mongoose from 'mongoose'

/*
 * The one record that follows an owner from the first enquiry onwards. A
 * phone number has exactly one of these, however many times it writes to us.
 */
export const STAGES = ['new', 'talking', 'demo', 'quote', 'sold', 'lost']
export const SOURCES = ['website', 'whatsapp', 'phone', 'visit', 'referral']

const businessSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
    phone: { type: String, required: true, unique: true },
    ownerName: { type: String, trim: true, default: '' },
    name: { type: String, trim: true, default: '' },
    type: { type: String, trim: true, default: '' },
    area: { type: String, trim: true, default: '' },
    stage: { type: String, enum: STAGES, default: 'new', index: true },
    lostReason: { type: String, trim: true, default: '' },
    soldAt: { type: Date, default: null },
    source: { type: String, enum: SOURCES, default: 'website' },
    services: { type: [String], default: [] },
    assignedTo: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    /* Days are kept as YYYY-MM-DD in Indian time: a day, not a moment. */
    nextCall: { type: String, default: null },
    demo: {
      day: { type: String, default: null },
      time: { type: String, default: '' },
      confirmed: { type: Boolean, default: false },
      /* From a form nobody proved to be the owner's. The team sees it, the
         account does not. Goes when the team writes the demo down. */
      unproven: { type: Boolean, default: false },
    },
    /* Said yes to offers on WhatsApp, and when. */
    offersOkAt: { type: Date, default: null },
    lastEnquiryAt: { type: Date, default: null },
    /* An enquiry nobody has opened yet. */
    unseen: { type: Boolean, default: false },
    /* WhatsApp: when they last wrote (we may answer freely for 24 hours),
       the newest message either way, and how many nobody has read. */
    lastInAt: { type: Date, default: null },
    lastMessageAt: { type: Date, default: null, index: true },
    unread: { type: Number, default: 0 },
  },
  { timestamps: true },
)

export default mongoose.model('Business', businessSchema)
