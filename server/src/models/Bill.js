import mongoose from 'mongoose'

/*
 * A quote or bill we have given a customer. This is a list to look things up
 * in, not the tax invoice itself: that is made elsewhere and linked here.
 */
export const BILL_KINDS = ['quote', 'bill']
export const BILL_STATES = ['draft', 'sent', 'agreed', 'paid', 'cancelled']

const billSchema = new mongoose.Schema(
  {
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    kind: { type: String, enum: BILL_KINDS, default: 'bill' },
    number: { type: String, default: '' },
    title: { type: String, required: true },
    /* Whole rupees, tax included. */
    amount: { type: Number, required: true, min: 0 },
    state: { type: String, enum: BILL_STATES, default: 'draft' },
    day: { type: String, required: true },
    dueOn: { type: String, default: null },
    paidOn: { type: String, default: null },
    link: { type: String, default: '' },
  },
  { timestamps: true },
)

export default mongoose.model('Bill', billSchema)
