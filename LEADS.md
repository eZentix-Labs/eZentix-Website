# Enquiries: saving them, WhatsApp alert, Google Calendar

Every form on the site calls `saveEnquiry` (client/src/api/enquiry.js), which
posts to `POST /api/enquiries` on the Express server. The server

1. saves the enquiry and opens an account for that phone number, then
2. sends a WhatsApp alert to **+91 84362 99320**, and
3. adds a call-back to the **ezentixlabs@gmail.com** calendar.

Steps 2 and 3 are optional. If they fail the enquiry is still saved, and the
team sees it at `/team`.

The keys below go in the **server's** environment (Render), not in Vercel. The
old Vercel function `client/api/leads.js` is gone; its code lives in
`server/src/services/`. The site needs `VITE_API_URL` set to the server's
address when it is built, or nothing is saved.

The server also needs these, and does not start on Render without them:

| Name | Value |
|---|---|
| `NODE_ENV` | `production` |
| `MONGO_URI` | the address of the database |
| `JWT_SECRET` | a random text of at least 32 characters; `server/.env.example` has a line that makes one |
| `CLIENT_ORIGIN` | `https://www.ezentix.com` (with and without www both work then) |

`https://<the server>/api/health` answers 200 when the server and its database
both work, and 503 when the database is away. Use it as Render's health check.

---

## 1. Google Calendar (about 15 minutes, free)

A *service account* is a robot Google account the website signs in as. It has
no calendar of its own; you share yours with it.

1. Go to <https://console.cloud.google.com> signed in as
   **ezentixlabs@gmail.com**. Create a project (top bar → project picker →
   *New project*), e.g. `ezentix-website`.
2. **APIs & Services → Library** → search *Google Calendar API* → **Enable**.
3. **IAM & Admin → Service Accounts → Create service account**. Name it
   `website-leads`. Skip the optional role and user-access steps → **Done**.
4. Click the new service account → **Keys → Add key → Create new key → JSON**.
   A `.json` file downloads. **Treat it like a password** — never commit it
   or send it over WhatsApp.
5. Open that file in Notepad. You need two values from it:
   `client_email` (looks like `website-leads@ezentix-website.iam.gserviceaccount.com`)
   and `private_key` (starts `-----BEGIN PRIVATE KEY-----`).
6. Open <https://calendar.google.com> as **ezentixlabs@gmail.com** →
   gear icon → **Settings** → under *Settings for my calendars* click
   **ezentixlabs@gmail.com** → **Share with specific people or groups → Add
   people** → paste the `client_email` → permission **Make changes to events**
   → **Send**.
7. On Render add:

   | Name | Value |
   |---|---|
   | `GOOGLE_CALENDAR_ID` | `ezentixlabs@gmail.com` |
   | `GOOGLE_SERVICE_ACCOUNT_EMAIL` | the `client_email` |
   | `GOOGLE_PRIVATE_KEY` | the `private_key`, everything between the quotes, `\n`s and all |

8. So the event actually pings you: install the Google Calendar app on your
   phone signed in as ezentixlabs@gmail.com, and in that calendar's settings
   set a default event notification (10 minutes works well).

Then delete the downloaded `.json` file, or keep it somewhere private. If it
ever leaks, delete the key in step 4 and make a new one.

---

## 2. WhatsApp alert — pick one provider

Both are unofficial services that send WhatsApp messages through a simple
web request. Set **`WHATSAPP_TO`** = `+918436299320` either way, plus the key
for the one you choose. If both keys are set, TextMeBot is used.

### Option A — CallMeBot (free, personal use only)

**As of 16 Oct 2026 CallMeBot is not taking new numbers** ("The bot is
currently full. Please check back in a few days"), and its free API is
stated to be *only for personal use*.

When a slot is open:

1. Open <https://www.callmebot.com/blog/free-api-whatsapp-messages/> and add
   the bot number shown there to the contacts on the **8436299320** phone.
2. From WhatsApp on that phone, send it:
   `I allow callmebot to send me messages`
3. It replies with `API Activated for your phone number. Your APIKEY is …`.
4. On Render add `CALLMEBOT_APIKEY` = that key.

### Option B — TextMeBot (paid, about $1/month)

The same author's paid service, recommended by CallMeBot for anything beyond
personal use. Its single-recipient plan sends to one number for $1/month.

It sends **from** a WhatsApp number you link to it (like WhatsApp Web).
A message from your own number to itself lands in WhatsApp's "Message
yourself" chat and may not ring the phone, so link a
**different** number as the sender — a spare SIM or the shop's other phone —
and keep 8436299320 as the recipient.

1. <https://textmebot.com> → get an API key (there is a free 2-day demo to try it).
2. Follow the emailed links to add and link the sending WhatsApp number.
3. Subscribe to the 1-recipient plan.
4. On Render add `TEXTMEBOT_APIKEY` = that key.

---

## 3. Test it

An alert that gets no answer is given up after 8 seconds. The enquiry is saved
either way.

After redeploying, fill the form on www.ezentix.com with your own details.
Within a minute you should have the WhatsApp message and a red event in the
calendar.

If something is missing: **Render → service → Logs**, and look for
`[alerts]`. Each failure is logged as one line:

| Log line contains | Meaning |
|---|---|
| `none set up` | No variables set, or the project was not redeployed after adding them |
| `The operation was aborted due to timeout` | Google or the alert service did not answer in time |
| `Google token: 400 invalid_grant` | `GOOGLE_PRIVATE_KEY` or `GOOGLE_SERVICE_ACCOUNT_EMAIL` is wrong or from a deleted key |
| `Google Calendar: 404 Not Found` | The calendar is not shared with the service account (step 1.6), or `GOOGLE_CALENDAR_ID` is misspelled |
| `Google Calendar: 403` | Shared, but with "See all event details" instead of "Make changes to events" |
| `api.callmebot.com: … APIKey is invalid` | Wrong key, or `WHATSAPP_TO` is not the number that activated CallMeBot |
| `api.textmebot.com: …` | Read the rest of the line; usually an unlinked sender number or an expired subscription |

---

## Notes

- **Spam:** one address can only send so many enquiries an hour (`limits.js`). The server also drops
  anything with a hidden `website` field filled in, which only bots do.
- **Privacy:** an enquiry is saved in our database, and passes through Google
  and the WhatsApp alert service if those are set up.
- **Official WhatsApp** arrives with the next parts of the CRM and will replace
  `server/src/services/whatsappAlert.js`.
