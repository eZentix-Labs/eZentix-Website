import { rateLimit } from 'express-rate-limit'

/* Per visitor address. Counts live in this process, which is enough for one
   server; more than one needs a shared store. */
const limit = (minutes, max, message, more) =>
  rateLimit({
    windowMs: minutes * 60 * 1000,
    limit: max,
    standardHeaders: 'draft-7',
    legacyHeaders: false,
    skip: () => process.env.NO_RATE_LIMITS === 'true' && process.env.NODE_ENV === 'test',
    message: { message },
    ...more,
  })

const MANY = 'That is a lot of messages. Please call us or try again in an hour'
const TRIES = 'Too many tries. Wait 15 minutes and try again'

/* A shop's Wi-Fi, a demo event or a mobile network puts many people behind
   one address, so there is room for them, and a form with a mistake in it is
   not counted. Each kind of form has its own count. */
export const enquiryLimit = limit(60, 60, MANY, { skipFailedRequests: true })
export const jobLimit = limit(60, 60, MANY, { skipFailedRequests: true })
export const codeLimit = limit(60, 30, 'Too many codes asked for. Try again in an hour', { skipFailedRequests: true })
export const requestLimit = limit(60, 20, MANY)
/* Only wrong tries count here. One owner's code also has its own limit. */
export const verifyLimit = limit(15, 30, TRIES, { skipSuccessfulRequests: true })
export const loginLimit = limit(15, 20, TRIES, { skipSuccessfulRequests: true })
