import User from '../models/User.js'
import { verifyToken } from '../utils/token.js'

/* Reads the Bearer token and puts the person on req.user. */
export async function protect(req, res, next) {
  const header = req.headers.authorization || ''
  const token = header.startsWith('Bearer ') ? header.slice(7) : null
  if (!token) return res.status(401).json({ message: 'Please sign in' })

  let id, v
  try {
    ({ sub: id, v = 0 } = verifyToken(token))
  } catch {
    return res.status(401).json({ message: 'Please sign in again' })
  }
  try {
    const user = await User.findOne({ _id: id, active: true })
    if (!user || (user.tokenVersion ?? 0) !== v) return res.status(401).json({ message: 'Please sign in again' })
    req.user = user
    return next()
  } catch (err) {
    return next(err)
  }
}

export const only = (...roles) => (req, res, next) =>
  roles.includes(req.user?.role) ? next() : res.status(403).json({ message: 'You cannot open this' })
