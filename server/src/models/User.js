import mongoose from 'mongoose'
import bcrypt from 'bcryptjs'

/*
 * Anyone who can sign in.
 *
 *   customer  a business owner. Known by phone, signs in with a code, has no
 *             password. Created by the first enquiry from that number and
 *             locked until the code proves the number is theirs (verifiedAt).
 *   staff     our team. Sees only the businesses given to them, no money.
 *   admin     our team. Sees everything.
 *
 * Team members sign in with email and password.
 */
const userSchema = new mongoose.Schema(
  {
    role: { type: String, enum: ['customer', 'staff', 'admin'], default: 'customer' },
    name: { type: String, trim: true, default: '' },
    phone: { type: String },
    email: { type: String, lowercase: true, trim: true, match: [/^\S+@\S+\.\S+$/, 'Enter a valid email'] },
    password: { type: String, minlength: [10, 'Password must be at least 10 characters'], select: false },
    verifiedAt: { type: Date, default: null },
    active: { type: Boolean, default: true },
    /* Raised to end every sign-in made so far (utils/token.js). */
    tokenVersion: { type: Number, default: 0 },
    /* An admin chose this password, so the person picks their own next. */
    mustChange: { type: Boolean, default: false },
  },
  { timestamps: true },
)

/* Unique only where the field is present: customers may have no email, team
   members may have no phone. */
userSchema.index({ phone: 1 }, { unique: true, partialFilterExpression: { phone: { $type: 'string' } } })
userSchema.index({ email: 1 }, { unique: true, partialFilterExpression: { email: { $type: 'string' } } })

userSchema.pre('save', async function hashPassword() {
  if (!this.password || !this.isModified('password')) return
  this.password = await bcrypt.hash(this.password, 10)
  if (!this.isNew) this.tokenVersion = (this.tokenVersion ?? 0) + 1
})

userSchema.methods.matches = function matches(plain) {
  return this.password ? bcrypt.compare(plain, this.password) : Promise.resolve(false)
}

/* For an email nobody has: takes as long as a real check and is never right,
   so the time an answer takes does not tell which emails exist. */
const NOBODY = bcrypt.hashSync('nobody has this password', 10)
export const matchNobody = async (plain) => { await bcrypt.compare(plain, NOBODY); return false }

userSchema.methods.toPublic = function toPublic() {
  return { id: this._id, role: this.role, name: this.name, phone: this.phone ?? null, email: this.email ?? null, active: this.active, ...(this.role === 'customer' ? {} : { mustChange: Boolean(this.mustChange) }) }
}

export default mongoose.model('User', userSchema)
