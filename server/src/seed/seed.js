import User from '../models/User.js'

/* A team login for `npm run dev:mem`, whose database is thrown away when the
   server stops. Never used against a real database: see createAdmin.js. */
export async function seedDatabase() {
  await User.create({ name: 'Admin', email: 'admin@example.com', password: 'admin-for-dev', role: 'admin' })
  console.log('[seed] team login: admin@example.com / admin-for-dev')
}
