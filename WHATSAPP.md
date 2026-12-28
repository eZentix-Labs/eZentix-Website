# Connecting WhatsApp

The team page can read and answer WhatsApp, and owners get their sign-in codes
there. All of it is built and stays off until the settings below are filled in.

## What is needed

1. A partner company of Meta that offers **coexistence**, so 84362 99320 keeps
   working in the WhatsApp Business app at the same time.
2. Their set-up steps, done on the phone that holds the number. Keep using the
   app on it: if it is not opened for about two weeks, the link breaks.
3. Meta's approval of the three messages below.

## Messages to have approved

Language English (`en`), names exactly as written.

| Name | Category | Text |
| --- | --- | --- |
| `login_code` | Authentication | Meta's own text, with a copy button and "expires in 5 minutes" |
| `follow_up` | Utility | Hello {{1}}, this is eZentix about what you asked us. Reply here and we will answer you. |
| `monthly_numbers` | Utility | Hello {{1}}, your numbers for {{2}} are ready. {{3}}. See everything at ezentix.com/account |

Meta may move a message to Marketing, which costs more. The texts live in
`server/src/services/whatsapp/templates.js` and have to match what was approved.

## Settings on the server

| Setting | Value |
| --- | --- |
| `WA_THROUGH` | `meta`, or `360dialog` |
| `WA_TOKEN` | The key from Meta or the partner |
| `WA_PHONE_ID` | The number's id at Meta. Not needed for 360dialog |
| `WA_VERIFY_TOKEN` | Any long random text. Type the same one at Meta |
| `WA_APP_SECRET` | When Meta calls us directly: the app's secret, used to check each call |
| `WA_WEBHOOK_SECRET` | When a partner calls us and cannot sign: any long random text, which the partner sends in a header named `x-webhook-secret` |

Webhook address: `https://<the server>/api/whatsapp/webhook`. Turn on
`messages`, `smb_message_echoes` and `user_preferences`.

360dialog asks for an answer within 80 milliseconds. We save first and answer
after, so check their delivery page in the first week. A message they send
twice is saved once.

## How it behaves

- Someone new who writes gets a record in the list, like a website enquiry.
- What the team types on the phone shows here too, but only for people already
  in the list. Other chats on that phone are never saved.
- Our own words can be sent for 24 hours after the owner last wrote. After
  that only an approved message goes out.
- Photos and voice notes show as a line; open them on the phone.
- "Stop" from an owner, also in Bangla or Hindi, turns their offers off. It
  does not bring back someone marked as lost.
- When an owner edits or deletes a message, it changes here too.
- Staff see that the monthly numbers were sent, not the numbers. Only an admin
  can read that message here. Money typed as an ordinary message is shown to
  whoever looks after that customer.
- If WhatsApp gives no clear answer, or the server restarts in the middle, the
  message says that we do not know if it went out. Look on the phone first.
- A chat and the list of chats open with the newest 200.
- Someone who uses a WhatsApp username may write without showing a phone
  number. Our records go by number, so that message stays on the phone only and
  the server's log says that one came.

## If messages do not arrive

Look at the server's log on Render.

| Log line contains | Meaning |
| --- | --- |
| `POST /api/whatsapp/webhook 403` | `WA_APP_SECRET` or `WA_WEBHOOK_SECRET` is missing or wrong |
| `POST /api/whatsapp/webhook 503` or `500` | We could not save it. WhatsApp sends it again by itself |
| `[whatsapp] not sent` | Our message was refused, or no clear answer came. The reason follows |
