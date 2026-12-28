import mongoose from 'mongoose'

/* Someone looking for work, from the form at /work-with-us. */
export const CANDIDATE_STATES = ['new', 'called', 'placed', 'no']

const candidateSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    phone: { type: String, required: true, index: true },
    role: { type: String, default: '' },
    years: { type: String, default: '' },
    lastJob: { type: String, default: '' },
    area: { type: String, default: '' },
    languages: { type: [String], default: [] },
    pay: { type: String, default: '' },
    start: { type: String, default: '' },
    about: { type: String, default: '' },
    /* They said we may keep these details to find them work. */
    consentAt: { type: Date, required: true },
    state: { type: String, enum: CANDIDATE_STATES, default: 'new' },
    note: { type: String, default: '' },
  },
  { timestamps: true },
)

export default mongoose.model('Candidate', candidateSchema)
