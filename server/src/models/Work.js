import mongoose from 'mongoose'

/* A piece of work or a project we do for a customer. The owner sees these. */
export const WORK_STATES = ['next', 'doing', 'done']

const workSchema = new mongoose.Schema(
  {
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true, index: true },
    title: { type: String, required: true },
    text: { type: String, default: '' },
    service: { type: String, default: '' },
    state: { type: String, enum: WORK_STATES, default: 'next' },
    /* The day it was finished, or the day it is planned for. */
    day: { type: String, default: null },
    link: { type: String, default: '' },
  },
  { timestamps: true },
)

export default mongoose.model('Work', workSchema)
