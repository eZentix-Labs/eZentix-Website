# The eZentix website

React and Vite. How to run it, test it and put it live: [the main README](../README.md).

## Where to change things

| What | File |
| --- | --- |
| Words on Home, Zen OS and ezRunner | `src/site/copy.js` |
| Words on the other pages | the page itself, in `src/pages/` |
| Zen OS prices, setup fee and what each plan has | `src/site/plans.js`. The same prices are also written into sentences: search `src/` for the old figure, also in `src/i18n/` and `src/seo/site.js` |
| Bangla and Hindi | `src/i18n/bn.js`, `src/i18n/hi.js` |
| Our phone, WhatsApp, email and Instagram | `src/data/content.js` |
| Hotel Khoai's number, the YouTube link | the top of `src/site/copy.js` |
| Privacy, terms, refunds | `src/pages/Legal.jsx`; draft or final: `LEGAL_DRAFT` in `src/seo/site.js` |
| Titles and descriptions for Google | `src/seo/site.js` (English), `src/i18n/seo.js` (Bangla, Hindi) |
| Colours, letters, spacing | `src/styles/site.css`; account and team pages: `src/styles/app.css` |
| The 3D restaurant on Zen OS | `src/scene/restaurant.js` |

## Good to know

- **Languages.** Pages are written in English. `bn.js` and `hi.js` give each
  English line its Bangla and Hindi. If you change an English line, change it
  there too; `npm run check:words` lists what is missing. English is at
  `/people`, Bangla at `/bn/people`, Hindi at `/hi/people`. The legal pages, My
  account and the team pages have one address each.
- **A new page** goes into `PAGES` in `src/App.jsx`, and into `ROUTES` and
  `PAGE_SEO` in `src/seo/site.js`. The build then writes its HTML and adds it to
  the sitemap.
- **The build** writes every public page as finished HTML
  (`tools/prerender.mjs`), so it can be read before any code has loaded.
- **After changing a photo** in `public/work/`, run `npm run images`.
- `npm run build:review` makes a private preview of the whole site in
  `dist-review/`.
