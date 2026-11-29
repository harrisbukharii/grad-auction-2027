# How to edit the auction catalog

## Adding or changing items (Google Sheet)

Each row in the sheet is one item. The first row holds the column names.

| Column | What to type | Example |
|---|---|---|
| `item_number` | The number on the paper bid sheet | 042 |
| `title` | Item name | Family Ski Day Package |
| `category` | One category name, spelled the same every time | Experiences |
| `donor` | Company, family or person. Leave empty for "Anonymous" | Smith Family |
| `starting_bid` | Number only | 150 |
| `description` | Full description. Line breaks are fine | Four lift passes… |
| `photos` | Photo file names, separated by `;` | 042.jpg; 042-b.jpg |
| `show` | `yes` to show it, `no` to hide it | yes |

### Adding a new kind of detail
Add a new column with a clear name, such as `Retail Value`, `Valid Until` or `Restrictions`. It appears on every item that has something in that column. Empty cells are skipped.

- The column name is shown exactly as typed, so write it the way guests should see it.
- Start a column name with `_` (for example `_notes`) to keep it **private**. It never appears on the site.

### Tips
- Don't rename or delete the core columns in the first table.
- Category filter buttons are created automatically from the `category` column.
- Changes show up on the website within about 5 minutes.

## Photos
1. Name each photo after its item number: `042.jpg`. Additional photos: `042-b.jpg`, `042-c.jpg`.
2. Send them to the site manager, who uploads them to the `images/items/` folder.
3. Type the file names into the `photos` column.

Items without a photo show a navy placeholder with the item number.

---

# For the site manager

## Current setup: public "Website" tab
The organizer's main tab holds private information (winner names, payment status). The website reads a separate **Website** tab that copies only the public columns. Cell A1 of the Website tab contains:

```
=QUERY('MAIN TAB NAME'!A1:J, "select A, D, C, J where A is not null", 1)
```

That copies Item Description, Starting Bid, Value of Item and Item Photo. Only the **Website** tab is published to the web. Never publish the main tab.

To show another column later (for example a Category column in K), add it to the `select` list: `"select A, D, C, J, K where A is not null"`. It appears on the site automatically.

## Connect the Google Sheet (one time)
1. Create a Google Sheet with the columns above. You can import `data/items.csv` to start.
2. **File → Share → Publish to web**, choose the items tab, choose **Comma-separated values (.csv)**, then click **Publish**.
3. Copy the link and paste it into `js/config.js` as `sheetCsvUrl`.
4. Share the sheet (edit access) with volunteers in the normal way.

Before the event, download the sheet as CSV and save it over `data/items.csv`. The site falls back to this copy if Google is ever unreachable.

## Event details
Edit `js/config.js`. To start the countdown, set `biddingClosesAt`, for example:
`"2027-05-14T21:00:00-06:00"` (9 pm in Calgary during daylight time). When that time passes, the site shows the "Bidding has closed" thank-you banner on its own.

## Resizing photos
Phone photos are large. Shrink them before uploading:

```powershell
py -m pip install pillow
```

```powershell
py tools/resize_photos.py "C:\path\to\original\photos"
```

The resized copies are saved into `images/items/`.

## Previewing on your computer
The site must be opened through a small local server, because double-clicking `index.html` blocks the data file:

```powershell
py -m http.server 8080
```

Then open http://localhost:8080.

## Publishing (GitHub Pages + GoDaddy domain)
1. Create a new **public** GitHub repository and upload all the files in this folder.
2. Repository **Settings → Pages**: Source = *Deploy from a branch*, Branch = `main`, folder `/ (root)`.
3. In **Settings → Pages → Custom domain**, enter your domain (e.g. `webberauction.ca`) and save.
4. In GoDaddy **DNS** for the domain:
   - Delete any existing `A` record for `@` (and GoDaddy's "Parked" record).
   - Add 4 `A` records, Name `@`, values `185.199.108.153`, `185.199.109.153`, `185.199.110.153`, `185.199.111.153`.
   - Change (or add) the `CNAME` record for `www` to `<your-github-username>.github.io`.
5. Wait for DNS (from minutes up to a few hours), then tick **Enforce HTTPS** in GitHub Pages settings.
