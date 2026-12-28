import 'dotenv/config'
import mongoose from 'mongoose'
import connectDB from '../config/db.js'
import User from '../models/User.js'

/* Makes the first team login, or gives an existing one a new password:
     ADMIN_NAME="..." ADMIN_EMAIL="..." ADMIN_PASSWORD="..." npm run create-admin
   A new password ends every sign-in made with the old one. Everyone else is
   added, and given a new password, from the Team page. */
const { ADMIN_NAME, ADMIN_EMAIL, ADMIN_PASSWORD } = process.env

try {
  if (!ADMIN_NAME || !ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error('Set ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD')
  await connectDB()
  const user = (await User.findOne({ email: ADMIN_EMAIL.trim().toLowerCase() })) || new User({ email: ADMIN_EMAIL })
  Object.assign(user, { name: ADMIN_NAME, password: ADMIN_PASSWORD, role: 'admin', active: true, mustChange: false })
  await user.save()
  console.log(`[admin] ${user.email} can sign in at /team`)
} catch (err) {
  console.error('[admin]', err.message)
  process.exitCode = 1
} finally {
  await mongoose.connection.close()
}
