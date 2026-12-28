/* Loaded by the review build only: the signed-in pages and the forms talk to a
   pretend server in the browser, so nothing is saved or sent. */
import { setTransport, team } from '../api/client'
import fakeApi from './fakeApi'

setTransport(fakeApi)
if (!team.signedIn())  team.signIn('', '').catch(() => {})
