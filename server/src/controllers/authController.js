import User, { matchNobody } from '../models/User.js'
import asyncHandler from '../utils/asyncHandler.js'
import httpError from '../utils/httpError.js'
import { normalisePhone, plainDigits } from '../utils/phone.js'
import { clip } from '../utils/text.js'
import { signToken } from '../utils/token.js'
import { sendCode } from '../services/whatsapp/send.js'
import { canSend, makeCode, showsCodes, useCode } from '../services/loginCodes.js'
import { tryLogin } from '../services/loginTries.js'

const findOwner = (phone) => User.findOne({ phone, role: 'customer', active: true })

/* POST /api/auth/code { phone }: an owner asks for a sign-in code. Says the
   same thing for a number we do not know. */
export const requestCode = asyncHandler(async (req, res) => {
  const phone = normalisePhone(req.body?.phone)
  if (!phone) return res.status(400).json({ message: 'Please check the phone number. It should have 10 digits' })
  if (!canSend()) return res.status(503).json({ message: 'Sign in is not open yet. Please send us a WhatsApp instead' })

  const code = await makeCode(phone, req.ip)
  const known = await findOwner(phone)
  /* Not waited for: the time it takes would tell which numbers we know. */
  if (known && !showsCodes()) sendCode(phone, code).catch((err) => console.error('[sign in] code not sent:', err.message))
  res.json({ ok: true, ...(showsCodes() && known ? { testCode: code } : {}) })
})

/* POST /api/auth/verify { phone, code } */
export const verifyCode = asyncHandler(async (req, res) => {
  const phone = normalisePhone(req.body?.phone)
  const code = plainDigits(clip(req.body?.code, 12)).replace(/\D/g, '')
  const right = phone && code.length === 6 && (await useCode(phone, code, req.ip))
  const user = right ? await findOwner(phone) : null
  if (!user) return res.status(401).json({ message: 'That code is wrong or too old. Check it, or ask for a new one' })

  if (!user.verifiedAt) {
    user.verifiedAt = new Date()
    await user.save()
  }
  res.json({ token: signToken(user), user: user.toPublic() })
})

/* POST /api/auth/team { email, password } */
export const teamLogin = asyncHandler(async (req, res) => {
  const email = clip(req.body?.email, 200).toLowerCase()
  const password = typeof req.body?.password === 'string' ? req.body.password : ''
  if (!email || !password) throw httpError(401, 'Wrong email or password')
  let user
  const right = await tryLogin(email, req.ip, async () => {
    user = await User.findOne({ email, role: { $in: ['staff', 'admin'] }, active: true }).select('+password')
    return user ? user.matches(password) : matchNobody(password)
  })
  if (right === 'busy') throw httpError(429, 'Too many tries at once. Wait a minute and try again')
  if (!right) throw httpError(401, 'Wrong email or password')
  res.json({ token: signToken(user), user: user.toPublic() })
})

/* POST /api/auth/password { current, password }: someone on the team picks a
   new password. Every other phone or computer is signed out; this one gets a
   new token. A wrong password is a 400, because 401 means "sign in again". */
export const changePassword = asyncHandler(async (req, res) => {
  const { current, password } = req.body ?? {}
  if (typeof current !== 'string' || typeof password !== 'string') throw httpError(400, 'Write your present password and the new one')
  if (password.length < 10) throw httpError(400, 'Password must be at least 10 characters')
  const user = await User.findById(req.user._id).select('+password')
  const right = await tryLogin(user.email, req.ip, () => user.matches(current))
  if (right === 'busy') throw httpError(429, 'Too many tries at once. Wait a minute and try again')
  if (!right) throw httpError(400, 'Your present password is not right')
  if (current === password) throw httpError(400, 'Pick a password you have not used here before')
  Object.assign(user, { password, mustChange: false })
  await user.save()
  res.json({ token: signToken(user), user: user.toPublic() })
})

/* GET /api/auth/me */
export const me = asyncHandler(async (req, res) => res.json({ user: req.user.toPublic() }))
