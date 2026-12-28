import mongoose from 'mongoose'

/*
 * One line in the history of a business: what they sent us, what we noted,
 * what changed. Entries are only ever added. `shared` ones are shown to the
 * owner in their account; the rest stay with the team.
 */
const entrySchema = new mongoose.Schema(
  {
    business: { type: mongoose.Schema.Types.ObjectId, ref: 'Business', required: true },
    kind: { type: String, enum: ['enquiry', 'note', 'change'], required: true },
    text: { type: String, default: '' },
    /* What kind of change, with its details, so the owner's page can say it
       in their own language. */
    code: { type: String, default: '' },
    data: { type: mongoose.Schema.Types.Mixed, default: null },
    /* For an enquiry, exactly what the form said, so a stranger typing
       someone else's number can never rewrite the record itself. */
    form: { type: mongoose.Schema.Types.Mixed, default: null },
    by: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    byName: { type: String, default: '' },
    shared: { type: Boolean, default: false },
  },
  { timestamps: { createdAt: true, updatedAt: false } },
)
entrySchema.index({ business: 1, createdAt: -1 })

export default mongoose.model('Entry', entrySchema)
