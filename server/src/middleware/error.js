export function notFound(req, res) {
  res.status(404).json({ message: 'There is nothing at this address' })
}

const AWAY = 'We could not reach our records just now. Please try again in a minute'
const OURS = 'Something went wrong on our side. Please try again in a minute'
const TAKEN = { email: 'That email is already registered', phone: 'That phone number is already registered' }

/* The database cannot be reached, or stopped answering halfway. */
const isAway = (err) => /^Mongo(Network|ServerSelection|NotConnected|Topology|WaitQueue)|^MongooseServerSelection|PoolCleared/.test(err.name ?? '')
  || /buffering timed out/.test(err.message ?? '')

/* Mongoose words its own complaints for programmers. Ours, written in the
   models, are the ones without a path in them. */
const plain = (m) => typeof m === 'string' && !/`|^Cast to|^Validator failed/.test(m)

/* What the person may read. Only sentences we wrote ourselves, thrown with
   httpError, go out as they are. */
function answer(err) {
  if (isAway(err)) return [503, AWAY]
  if (err.code === 11000) return [409, TAKEN[Object.keys(err.keyPattern ?? {})[0]] ?? 'That is already in the list']
  if (err.name === 'ValidationError') {
    const said = Object.values(err.errors ?? {}).map((e) => e.message).filter(plain)
    return [400, said.join('. ') || 'Please check what you wrote']
  }
  if (err.name === 'CastError') return [400, 'Bad id in the request']
  const status = Number.isInteger(err.status) && err.status >= 400 && err.status < 600 ? err.status : 500
  /* From the libraries that read the request, not from us. */
  if (err.type || err.name !== 'Error') {
    if (status === 413) return [413, 'That is too long. Please make it shorter']
    return status < 500 ? [status, 'We could not read that. Please try again'] : [500, OURS]
  }
  return err.status ? [status, err.message] : [500, OURS]
}

/* One place that turns any thrown error into a JSON body the client can
   show. What really happened goes to the log. */
export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err)
  const [status, message] = answer(err ?? {})
  if (status === 503 && isAway(err)) {
    console.error('[db]', err.message)
    res.set('Retry-After', '60')
  } else if (status === 500) console.error('[error]', err)

  return res.status(status).json({
    message,
    ...(process.env.NODE_ENV === 'development' ? { stack: err?.stack } : {}),
  })
}
