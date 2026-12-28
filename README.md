# ezentix.com

- `client/`: the website, the customer's account (`/account`) and the team's side (`/team`). React and Vite.
- `server/`: the API for enquiries, sign-in and the team's list. Express and MongoDB.

Other documents: [WHATSAPP.md](WHATSAPP.md) (connecting WhatsApp), [LEADS.md](LEADS.md)
(alerts for new enquiries), [SEO.md](SEO.md) (being found on Google),
[client/README.md](client/README.md) (where to change words, prices and pages).

## Run it on your computer

Needs Node 20 or newer.

    npm run install:all
    npm run dev:mem      # no database needed; forgets everything when stopped

Website on http://localhost:5173, API on http://localhost:5000. The team login
for `dev:mem` is printed when it starts. Sign-in codes for customers are shown on
screen when `SHOW_LOGIN_CODES=true` in `server/.env`.

With a real MongoDB, copy `server/.env.example` to `server/.env`, fill it in,
run `npm run dev`, and make a team login as in step 3 below.

## Test it

    cd server && npm test                 # wipes the database it is pointed at
    cd client && npm run check:words      # every line exists in Bangla and Hindi
    cd client && VITE_API_URL=http://localhost:5000 npm run build && npm run check:seo

`TEST_MONGO_URI` points the server tests at a MongoDB you already have running.
Never point it at the live database.

## Going live

The website runs on Vercel and the server on Render, from the same repository.
Each needs its own root folder. Do the steps in this order.

### 1. Database

Start with a new, empty MongoDB database, on a paid plan with backups. Keep its
connection string for the next step.

### 2. Server, on Render

| Setting | Value |
| --- | --- |
| Root directory | `server` |
| Build command | `npm ci` |
| Start command | `npm start` |
| Health check path | `/api/health` |

Use a plan that does not sleep: a sleeping server loses the first enquiry of the
day. Environment variables:

| Name | Value |
| --- | --- |
| `NODE_ENV` | `production` |
| `MONGO_URI` | The connection string from step 1, with a database name in it, such as `/ezentix` before the `?` |
| `JWT_SECRET` | At least 32 random characters. Make them with `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `CLIENT_ORIGIN` | `https://www.ezentix.com`, exactly: with https and www, and no slash at the end. Anything else blocks every form |

The rest of `server/.env.example` is optional. Leave out `SHOW_LOGIN_CODES`.
When it runs, `https://<the server>/api/health` answers `"ok": true`.

### 3. First team login

Run this once on your own computer, pointed at the live database. The
database must allow your internet address while you do it.

    cd server
    npm ci
    MONGO_URI="the live connection string" ADMIN_NAME="Your name" ADMIN_EMAIL="you@example.com" ADMIN_PASSWORD="at least ten characters" npm run create-admin

On Windows, use Git Bash. Then sign in at `/team`; everyone else is added there,
under Team. Do not save the live connection string in a file in this folder.

### 4. Website, on Vercel

| Setting | Value |
| --- | --- |
| Root directory | `client` |
| Environment variable `VITE_API_URL` | The server's address, such as `https://<the server>.onrender.com`, with nothing after the name |

The build command and folder come from `client/vercel.json`. The address is
written into the site while it is built, so after changing it, deploy again. The
build stops with a message if it is missing. Previews on Vercel need it too, but
their forms are refused by the server, because their address is not the one in
`CLIENT_ORIGIN`.

In Vercel under Domains, `www.ezentix.com` is the main address and `ezentix.com`
sends visitors to it.

### 5. Check the live site

1. Send the demo form with your own phone number, and see it arrive at `/team`.
2. Open `/account`, `/bn`, `/hi` and an address that does not exist.
3. Delete your test entry.

### Before opening to the public

- The privacy, terms and refund texts are drafts. Once approved, set
  `LEGAL_DRAFT` to `false` in `client/src/seo/site.js`: the "Draft" note goes
  and Google may list them.
- Hotel Khoai's owner has to agree to their number being on the site
  (`KHOAI` in `client/src/site/copy.js`).
- Customers cannot sign in on the live site until WhatsApp is connected, because
  their codes go out there.

## Accounts and the team's side

- `/account`: a customer signs in with their phone number and a code. They see
  their numbers then and now, services, work, journey and bills, in English,
  Bangla or Hindi (`client/src/account/strings.js`).
- `/team`: leads, customers, WhatsApp and job seekers. Staff see only who they
  look after, and never money numbers or bills.
- Numbers we can follow are listed in `server/src/models/Measure.js`. A starting
  number is locked once the customer has agreed with it.
- `npm run build:crm-review` in `client/` makes a private preview of both, on
  made-up people (`client/src/review/`). It lands in `client/dist-crm-review/`.
