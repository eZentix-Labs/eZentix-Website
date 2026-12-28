import jwt from 'jsonwebtoken'

/* `v` is the person's sign-in version. A new password or a closed login
   raises it on the record, and every token made before that stops working. */
export const signToken = (user) =>
  jwt.sign({ sub: String(user._id), v: user.tokenVersion ?? 0 }, process.env.JWT_SECRET, {
    expiresIn: process.env.JWT_EXPIRES_IN || '7d',
  })

export const verifyToken = (token) => jwt.verify(token, process.env.JWT_SECRET)
