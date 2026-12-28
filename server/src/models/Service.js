import mongoose from 'mongoose'

/* One thing a customer has bought from us, and how it is going. */
export const PILLARS = ['people', 'process', 'platform', 'prosper']
export const SERVICE_STATES = ['waiting', 'running', 'paused', 'done']

const serviceSchema = new mongoose.Schema(
  {
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    name: { type: String, required: true },
    pillar: { type: String, enum: PILLARS, default: 'platform' },
    state: { type: String, enum: SERVICE_STATES, default: 'waiting' },
    startedOn: { type: String, default: null },
    /* A line for the owner, such as what happens next. */
    note: { type: String, default: '' },
  },
  { timestamps: true },
)

export default mongoose.model('Service', serviceSchema)
