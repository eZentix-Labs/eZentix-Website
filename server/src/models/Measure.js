import mongoose from 'mongoose'

/*
 * One number we follow for a business: what it was before we started, and
 * what it is month by month. Once the owner has agreed with the starting
 * number it can no longer be changed, by anyone.
 */
export const UNITS = ['rupees', 'count', 'percent']
export const NUMBER_SOURCES = ['owner', 'zenos', 'google', 'us']

/* unit, whether more is better, and whether it is about money. */
export const MEASURES = {
  takehome: { unit: 'rupees', up: true, money: true },
  sales: { unit: 'rupees', up: true, money: true },
  costs: { unit: 'rupees', up: false, money: true },
  udhaar: { unit: 'rupees', up: false, money: true },
  bill: { unit: 'rupees', up: true, money: true },
  orders: { unit: 'count', up: true, money: false },
  customers: { unit: 'count', up: true, money: false },
  waste: { unit: 'percent', up: false, money: false },
  left: { unit: 'count', up: false, money: false },
  calls: { unit: 'count', up: true, money: false },
  reviews: { unit: 'count', up: true, money: false },
}

const measureSchema = new mongoose.Schema(
  {
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
    key: { type: String, enum: Object.keys(MEASURES), required: true },
    source: { type: String, enum: NUMBER_SOURCES, default: 'owner' },
    /* Months are YYYY-MM. */
    start: { value: { type: Number, required: true }, month: { type: String, required: true } },
    agreedAt: { type: Date, default: null },
    readings: [{ _id: false, month: { type: String, required: true }, value: { type: Number, required: true } }],
  },
  { timestamps: true, optimisticConcurrency: true },
)
measureSchema.index({ business: 1, key: 1 }, { unique: true })

export default mongoose.model('Measure', measureSchema)
