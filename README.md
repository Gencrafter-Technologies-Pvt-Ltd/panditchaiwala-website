# Pandit Chai website

**Taste of Relaxation.** A premium, fully static website for Pandit Chai.
No database, no backend, no admin dashboard, no login. Just files, built into plain HTML.

- Framework: [Astro](https://astro.build) (static output), TypeScript, hand-written CSS
- Animation: [Motion](https://motion.dev) (the Framer Motion engine) + CSS, with `prefers-reduced-motion` respected
- Maps: Leaflet + OpenStreetMap, with Google Maps embeds and directions links (no API key needed)
- Fonts: Fraunces + Plus Jakarta Sans, self-hosted (no Google Fonts requests)

## Pages

| Route | What it is |
| --- | --- |
| `/` | Home: hero, story, signature menu, eco story, franchise models, café locator teaser, gallery, reviews |
| `/menu` | Full menu (44 items) with category tabs and search |
| `/franchise` | Franchise opportunity, models, 6-step journey, enquiry form |
| `/find-a-cafe` | Café locator: pincode / city search, "Use my location", map, Google Maps view, directions |
| `/gallery` | Filterable photo gallery with lightbox |
| `/about` | Story, sustainability, goals, leadership |
| `/faq` | Searchable FAQ (also emits FAQ structured data) |
| `/contact` | Contact details, map, contact form |

## Run it

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # static site in dist/
```

## Updating content (no developer needed for most things)

Everything editable lives in two places.

**`src/config/site.ts`** - phone numbers, e-mail, address, social links, the headline figures, form and sheet settings.

**`src/data/*.json`** - `menu.json` (items and prices), `outlets.json`, `testimonials.json`, `faqs.json`, `gallery.json`, `content.json` (models, journey steps, team, goals).

Edit a file on GitHub (pencil icon), commit, and the site rebuilds and republishes.

### Adding outlets and franchises

1. Open `src/data/outlets.json`, copy one block, change the values. Get `lat`/`lng` by right-clicking the shop in Google Maps and clicking the coordinates.
2. Paste the outlet's Google Maps share link into `maps` (visitors get it as "Open in Google Maps"). If you only have an approximate pin, set `"approx": true` and directions will use the written address instead.
3. Set `"verified": true`. Only verified outlets are shown to visitors. (`/find-a-cafe?demo=1` also shows unverified ones, for previewing.)

**Prefer a spreadsheet?** Keep the outlets in a Google Sheet (columns `name,type,address,city,state,pincode,lat,lng,phone,hours,maps,approx,verified`), use *File > Share > Publish to web > CSV*, and paste the link into `outletsSheetCsvUrl` in `src/config/site.ts`. The team then edits the sheet and the locator updates without a rebuild.

### The franchise and contact forms

There is no server, so the forms work in one of two ways:

- **Default (no setup):** on submit, a ready-written message opens in WhatsApp / e-mail to the team, with a copy button.
- **Direct to inbox:** create a free form endpoint (Formspree, Web3Forms, Getform...) and paste its URL into `formEndpoint` (and `formAccessKey` if the service needs one). Enquiries then go straight to the team's inbox and the visitor sees a thank-you.

### Figures that count up

The outlet count, cities and founding year in `site.stats` are the numbers from the current Pandit Chai site. They are shown as plain text until `verified: true` is set; only then do they animate.

### Images

Optimised images live in `public/img`. To rebuild them from the raw brand files: `python scripts/optimize-images.py <assets-folder>` (needs Pillow, NumPy and SciPy).

## Deploying

- **Netlify:** connect the repo; `netlify.toml` has the settings. Redirects from the old URLs (`/home`, `/cafe-locator`, `/product`) are included.
- **GitHub Pages:** `.github/workflows/deploy.yml` builds and publishes on every push to `main` (Settings > Pages > Source: GitHub Actions). GitHub Pages is only available for public repos, or private repos on a paid GitHub plan.
- **Custom domain:** set `SITE_URL` to the domain (and remove `SITE_BASE`) in the deploy settings so canonical links, the sitemap and social cards use it.
