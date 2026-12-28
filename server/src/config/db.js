import mongoose from 'mongoose'

/* How long one question to the database may wait for it to be there. The
   driver's own 30 seconds is longer than anyone waits for a form. */
const PATIENCE_MS = 5000

export default async function connectDB() {
  const uri = process.env.MONGO_URI
  if (!uri) {
    throw new Error('MONGO_URI is missing — copy server/.env.example to server/.env')
  }

  mongoose.set('strictQuery', true)
  /* Indexes are made below, where a problem is noticed. */
  const conn = await mongoose.connect(uri, { serverSelectionTimeoutMS: PATIENCE_MS, connectTimeoutMS: PATIENCE_MS, autoIndex: false })
  mongoose.connection.on('disconnected', () => console.warn('[db] disconnected'))
  mongoose.connection.on('reconnected', () => console.log('[db] connected again'))
  await makeIndexes()
  console.log(`[db] connected → ${conn.connection.host}/${conn.connection.name}`)
  return conn
}

const isUp = () => mongoose.connection.readyState === 1

/* True when the database answers now, not when it last did. */
export async function dbAnswers(ms = 2000) {
  if (!isUp()) return false
  let timer
  try {
    const late = new Promise((_, no) => { timer = setTimeout(no, ms, new Error('late')) })
    await Promise.race([mongoose.connection.db.admin().ping(), late])
    return true
  } catch {
    return false
  } finally {
    clearTimeout(timer)
  }
}

/* While the database is away, says so at once instead of keeping people
   waiting for an answer that will not come. */
export const needDb = (req, res, next) =>
  (isUp() ? next() : next(Object.assign(new Error('The database is away'), { name: 'MongoNotConnectedError' })))

/*
 * One record per phone number rests on the indexes, so the server does not
 * start without them. An index left by an older version of the site is just as
 * bad: a unique one can refuse every customer after the first, and one with an
 * expiry deletes records. Nothing is dropped here; the message says what to do.
 */
export async function makeIndexes(models = Object.values(mongoose.models)) {
  const problems = []
  for (const Model of models) {
    const name = Model.collection.collectionName
    let failed = null
    try {
      await Model.createIndexes()
    } catch (err) {
      /* Only an index can be at fault here; the database being away is not. */
      if (err.name?.startsWith('MongoNetwork') || err.name?.includes('ServerSelection')) throw err
      failed = err
    }
    const wanted = new Set(Model.schema.indexes().map(([keys]) => JSON.stringify(keys)))
    const { toDrop } = await Model.diffIndexes()
    const there = toDrop.length ? await Model.listIndexes() : []
    const old = there.filter((x) => toDrop.includes(x.name)
      && (x.unique || x.expireAfterSeconds !== undefined || wanted.has(JSON.stringify(x.key))))
    for (const x of old) problems.push(`"${name}" has an old index "${x.name}". Remove it with: db.${name}.dropIndex("${x.name}")`)
    if (failed && !old.length) {
      problems.push(failed.code === 11000
        ? `"${name}" holds the same ${Object.keys(failed.keyPattern ?? { value: 1 }).join(' and ')} twice. Keep one of the two records`
        : `"${name}": ${failed.message}`)
    }
  }
  if (problems.length) {
    throw new Error(`The database does not fit this version:\n${problems.map((p) => `       - ${p}`).join('\n')}\n     A new, empty database also solves this.`)
  }
}
