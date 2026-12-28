# Being found on Google

What the site already does, and what only the owner of the Google account can do.

## In the code

- One main address, `https://www.ezentix.com`, set as `ORIGIN` in
  `client/src/seo/site.js`. Page addresses for search engines, share pictures and
  the sitemap all use it. If the main domain in Vercel ever changes, change it
  there in the same release.
- Every public page is finished HTML with its own title and description, in
  English, Bangla and Hindi. Each language points to the other two.
- `sitemap.xml` and `robots.txt` are written on every build from the page list in
  `client/src/seo/site.js`.
- My account, the team pages and "page not found" are kept out of search. So are
  the privacy, terms and refund pages while they are drafts (`LEGAL_DRAFT`).
- Each page tells search engines who we are, what the page is, and the service or
  software on it (`client/src/seo/schema.js`). List only what the pages say.
- `npm run check:seo` in `client/`, after a build, checks all of this.

## What only you can do

### 1. Google Search Console, on the day the site goes live

1. Open <https://search.google.com/search-console> and add a **Domain** property
   for `ezentix.com`.
2. Google shows a TXT record. Add it where the domain's DNS is managed, wait up
   to half an hour, and press Verify.
3. Under Sitemaps, submit `https://www.ezentix.com/sitemap.xml`.
4. In URL Inspection, enter `https://www.ezentix.com/` and press Request
   indexing. Do the same for `/zen-os` and `/ezrunner`.

Then do the same at <https://www.bing.com/webmasters>, which can copy it over
from Search Console.

### 2. Google Business Profile

For a business in Budbud this matters most: it is what shows on the map and for
"near me" searches, which no change to the website can do.

1. Add the business at <https://business.google.com>.
2. Main category: Software company.
3. Service area: the places you really travel to.
4. Website: `https://www.ezentix.com`. Phone and name exactly as on the site.
5. Ask real customers for a review, and post a photo or an update every week.

### 3. Links from other places

- Put the website in the Instagram profile, and in any other business listing you
  open.
- Ask customers whose website you make if it may say "Website by eZentix Labs"
  with a link.
- Never buy links. Google punishes it.

### 4. What to watch

- After a few days: Search Console, Pages. The public pages should move to
  "Indexed".
- After a month or two: Search Console, Performance. It shows the words people
  searched before they saw the site. Write about those.
- "Zen OS" is also the name of other products, so people will find it first as
  "Zen OS restaurant billing" or "Zen OS eZentix".

New sites take weeks to show up, and nobody can promise a place in the list.
