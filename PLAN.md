# Webber Academy Graduation Silent Auction: Catalog Website Plan

## 1. What the site is
An online **catalog only**. Guests browse items before the event (at home) and during it (on phones via QR codes). Bidding happens on paper bid sheets at the event; the site does not take bids.

Each item shows: **name, photo(s), donor (company, person, or "Anonymous"), starting bid**, plus any extra details the organizer adds later.

Expected size: **50–100 items**.

## 2. Look and feel
- **Elegant base:** deep background (school color, darkened), refined serif headings, clean sans-serif body text, generous spacing.
- **Festive graduation accents, used sparingly:** a subtle confetti/sparkle motif in the header, a "Class of 20XX" badge, a mortarboard icon as a divider, and gold-tone highlights.
- **Branding:** the text "Webber Academy" (no logo) in the **official school colors**. The color hex codes are still to come.
- **Responsive:** works equally well on phones and desktops.

## 3. Pages and sections (one-page site with anchor nav)
1. **Hero:** "Webber Academy Graduation Silent Auction", event date, and a **countdown timer** to bidding close.
2. **Event details:** date, time, location, and when bidding opens and closes.
3. **How bidding works:** a short step-by-step guide to the paper bid sheets, plus payment and pickup info.
4. **Catalog** (main section):
   - **Grid view** (photo cards) with a **list-view toggle** (compact rows); the choice is remembered.
   - **Category filter** chips, a **search box** (name, description, donor), and **sort** (item #, starting bid ↑/↓, name).
   - **Favorites:** a heart on each item, saved in the guest's browser, plus a "Show favorites only" filter.
   - **Expand in place:** tapping a card opens it right where it is to show all photos (swipeable gallery), the full description, and all extra details. Only one card is open at a time.
   - Each item gets a link anchor (`/#item-042`), so a QR code can jump straight to an item.
5. **After the auction:** once the closing time passes, the site automatically shows an "Auction closed — thank you!" banner. The catalog stays viewable.

## 4. How content gets edited
### Items: a shared Google Sheet
Volunteers edit a Google Sheet. The sheet is "Published to web" as CSV, and the site reads it on every page load. Changes appear within about 5 minutes, with no redeploy.

**Core columns** (fixed names):

| Column | Example | Notes |
|---|---|---|
| `item_number` | 042 | Matches the paper bid sheet |
| `title` | Family Ski Day Package | |
| `category` | Experiences | Builds the filter chips automatically |
| `donor` | Smith Family / ACME Corp / Anonymous | Shown as "Donated by …" |
| `starting_bid` | 150 | Number only; formatted as $150 |
| `description` | Two lift passes and… | Line breaks are kept |
| `photos` | 042.jpg; 042-b.jpg | One or more filenames, separated by `;` |
| `show` | yes | Set to `no` to hide an item without deleting it |

**Flexible extra details (the key requirement):** any **new column** added to the sheet automatically appears on the item as a labeled detail. For example, adding a column `Retail Value` shows "Retail Value: $250", and `Valid Until` shows "Valid Until: June 2027". Nobody touches code.
- Empty cells are skipped, so a detail only appears on the items that have it.
- Columns that start with `_` (e.g. `_volunteer_notes`) are **private** and never shown.
- The column order in the sheet sets the display order.

**Safety net:** a backup copy of the sheet (`items-backup.csv`) is kept in the project. If Google is unreachable, the site falls back to it.

### Photos: stored in the website project
- Photos go in `/images/items/`, named by item number (`042.jpg`, `042-b.jpg`).
- Photos are resized and compressed (about 1200px wide, under 300KB) for fast loading on phones. A small helper script will do this in bulk.
- Items with no photo yet show an elegant placeholder with the item number.
- Volunteers send photos to you, and you upload them (drag-and-drop on the GitHub website works).

### Event settings: one small config file
`config.js` holds the event name, class year, date, location, bidding open/close times (which drive the countdown and the closed banner), the school colors, and the Google Sheet CSV link.

## 5. Technology
- **Plain HTML, CSS and JavaScript** with no framework and no build step. This is easiest to maintain and free to host.
- A small CSV parser (PapaParse, about 20KB) reads the sheet.
- Favorites and the view choice are saved in the browser's localStorage. There are no accounts and no personal data is collected.

## 6. Hosting and domain (free)
**Recommendation: GitHub Pages.**
- Free hosting, free HTTPS, and it publishes automatically whenever files change.
- Photos can be uploaded by drag-and-drop in the GitHub website, so no command line is needed.
- The domain can **stay at GoDaddy**. You only add DNS records there:
  - 4 × `A` records for `@` → `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`
  - 1 × `CNAME` record for `www` → `<your-github-username>.github.io`
  - Then set the custom domain in the repo's Pages settings and tick "Enforce HTTPS".
- The only cost is the domain itself (about $15–25/yr from GoDaddy). Decline GoDaddy's paid hosting, email and SSL add-ons, since none are needed.

## 7. Build steps
1. Set up the project skeleton, `config.js`, and sample data (about 12 placeholder items).
2. Build the hero, event details, how-to-bid, and countdown.
3. Build the catalog: grid/list, expand-in-place, gallery, search/filter/sort, favorites.
4. Connect the Google Sheet (published CSV), the flexible columns, and the backup fallback.
5. Polish the visuals: elegant + festive theme, school colors, mobile testing, accessibility (keyboard, contrast, screen readers).
6. Add the photo resize helper and a short "How to edit items" guide for volunteers.
7. Deploy to GitHub Pages, connect the GoDaddy domain, and turn on HTTPS.
8. Generate QR codes (site plus optional per-item) for the table cards and bid sheets.
9. Set up the closed banner and thank-you after the event.

## 8. Still needed from you
- Official **school color** hex codes, or confirmation to look them up
- **Graduating class year** (e.g. Class of 2027)
- **Event date, time, location**, and when bidding **opens and closes**
- **Payment and pickup** details for the "How bidding works" section
- The **domain name** you plan to buy
- An initial **category list** (it can change any time)
- Whether you have a **GitHub account** (it's free to create)
