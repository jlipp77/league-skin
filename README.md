# League MFL Skin

A custom dark look for our MyFantasyLeague league: a banner header, a row of big icon shortcuts, a restyled MFL menu and tabs, dark card-style home-page boxes, a sitemap footer, a live score ticker and a History & Trophies page.
It restyles MFL's own pages and doesn't replace any of them. Everyone keeps the same URL and login.

```
css/skin.css        all styling (colors are CSS variables at the top)
js/config.js        league name, founding year, options  ← edit this
js/skin.js          header, mobile menu, footer, table fixes, team icons
js/ticker.js        live score ticker
js/history.js       History & Trophies page, built from history.json
data/history.json   league history                         ← edit this every year
img/logo.svg/.png   placeholder logo (swap these two files for the real one)
img/trophy.svg
demo/               preview pages with fake data (not needed on MFL)
```

No password, API key or login goes anywhere in these files. Scores are read from MFL by
each visitor's own browser, using that visitor's own MFL session.

---

## Setup (about 15 minutes, once)

### 1. Fill in the basics
In `js/config.js`, set `leagueName` and `founded`. In `img/logo.svg`, change the `LN`
initials to yours. (League ID and year are read from the page address automatically.)

Also in `config.js`, all optional:
- `bannerImage`: leave as `null` for the built-in navy banner (logo + name). If you get custom banner
  artwork (around 1600×300), upload it as e.g. `img/banner.jpg` and set `bannerImage: "img/banner.jpg"`.
- `iconButtons`: the big shortcut buttons under the banner. Reorder, rename or remove them freely.
  Available icons: myteam, lineup, scores, standings, trades, adddrop, rosters, schedule, players, draft, ir, history, news.
- `footerLinks`: the link columns in the footer.
- `footerChampion`: shows the defending champ in the footer, from `history.json`.
- `playerPhotos`: headshots next to player names. `"rosters"` (default) = roster and franchise pages,
  `"all"` = every player table, `false` = off. Photos come from the free MFL headshot library at
  mflscripts.com, keyed by MFL player ID. Coaches and team defenses get their NFL team logo, and a player
  with no photo shows initials.

### 2. Put the files online (free)
1. Create a free GitHub account and a **public** repo (e.g. `league-skin`). Upload everything in this folder.
2. Your files are then served free by jsDelivr at:
   `https://cdn.jsdelivr.net/gh/jlipp77/league-skin@main/`

> **Updates:** jsDelivr caches `@main` for up to 12 hours. To make a change show up right away, create a
> GitHub release/tag (e.g. `v2`) and change `@main` to `@v2` in the snippet below.

### 3. Paste the header snippet into MFL
As commissioner: **For Commissioners → Setup → Appearance** (the exact menu name can change; look for
the field for a custom **header / HTML header message**). Paste this in:

```html
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&family=Oswald:wght@600;700&display=swap">
<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/jlipp77/league-skin@main/css/skin.css">
<div id="ticker"></div>
<div id="lg-header"></div>
<script src="https://cdn.jsdelivr.net/gh/jlipp77/league-skin@main/js/config.js"></script>
<script src="https://cdn.jsdelivr.net/gh/jlipp77/league-skin@main/js/skin.js" defer></script>
<script src="https://cdn.jsdelivr.net/gh/jlipp77/league-skin@main/js/ticker.js" defer></script>
<script src="https://cdn.jsdelivr.net/gh/jlipp77/league-skin@main/js/history.js" defer></script>
```

Tips:
- If MFL also shows its own default league banner, turn that off in the same Appearance settings
  so the header isn't doubled.
- Leave MFL's skin setting on its default/basic option. The dark theme sits on top of MFL's base styles,
  and another designer skin underneath would fight with it.
- MFL prints its own menu above the custom header. The skin moves it under the banner automatically;
  nothing is removed.

### 4. Add the History & Trophies page
MFL can show any one **home page message** on a page of its own. The skin uses message #1:
`/{year}/home/{league}?MODULE=MESSAGE1` (set as `historyPageUrl` in `js/config.js`).

As commissioner, find the home page messages setting (look for **Home Page Messages** / **Message #1**),
give it a title such as `History & Trophies`, and make its text exactly:

```html
<div id="history"></div>
```

Save it. The **History** button under the banner and the **History & Trophies** footer link open it.
You do not need to add the message to any home page tab. If message #1 is already used for
something else, use another number and change `MESSAGE1` in `config.js` to match.

### 5. Check it
Open the league on your phone and a computer and work through the list in "Things to verify" below.

---

## Every year: update history.json
Add the season to `seasons` (newest anywhere; it sorts itself) and add any new rivalry games and records. Then upload the file.
No code changes are needed.

```json
{
  "year": 2026,
  "champion":  { "owner": "smith", "team": "Smith Happens" },
  "runnerUp":  { "owner": "jones", "team": "Jones Town" },
  "finalScore": "131.2 – 120.4",
  "lastPlace": { "owner": "brown", "team": "Brown Out" },
  "standings": [ { "owner": "smith", "w": 10, "l": 4, "playoffs": true }, ... ]
}
```

- **owners**: one short key per person (`"smith"`), with their display `name`. The optional `franchiseId`
  (e.g. `"0001"`) pulls their MFL team icon.
- **standings** are optional per season. Seasons with standings count toward all-time W–L and win %.
  Seasons without them still count titles, finals and playoff appearances.
- **records**: any list of `{ title, value, owner, team, season, week }` cards.
- **rivalries**: `{ name, a, b, games: [{ season, week, winner, score }] }`. The series record, last meeting
  and streak are worked out automatically.
- `lastPlace` is optional and feeds the Wall of Shame.

The included file is **sample data**. Replace it with the real league history.

## Swapping in the real logo
Replace `img/logo.svg` and `img/logo.png` with files of the same names (square or shield, transparent
background). That's the only change needed.

## Changing colors
Edit the variables at the top of `css/skin.css` (`--navy`, `--red`, `--gold`, …).

## Things to verify on the live league
MFL's markup isn't documented, so these were built from MFL's usual structure and need a check on the real site:
- [ ] **Menu styling.** MFL's menu is `.myfantasyleague_menu` (confirmed on a live league). If MFL ever renames it,
  find the new id/class (right-click → Inspect) and put it first in `navSelectors` in `config.js`.
- [ ] **Matchup links.** Tapping a ticker chip should open live scoring (`ajax_ls`). If it doesn't, fix `matchupUrl` in `config.js`.
- [ ] **Live Scoring** still shows each team's Win Probability (MFL's own feature; the skin only restyles it).
- [ ] **Roster page** shows player photos.
- [ ] **Home-page modules** your league uses (polls, chat, add-ons) look right on the dark background.
- [ ] **Icon buttons and footer links** open the right pages. They use MFL's standard page codes
  (`O=02` Submit Lineup, `O=05` Trades, `O=07` Rosters…), which were checked against a live MFL league.
- [ ] Lineup, trade, waiver and draft pages work on iPhone Safari and Android Chrome.
- [ ] On a Sunday, the ticker shows LIVE and scores update about once a minute.

## Preview on a real league (no settings changed)
```
npm install
npx playwright install chromium
node tools/preview-live.js "https://wwwNN.myfantasyleague.com/2026/home/LEAGUEID"
```
Screenshots (desktop + phone) land in `preview-out/`.

## Preview locally
Run `python3 -m http.server` in this folder, then open `http://localhost:8000/demo/`
(add `?state=pre` or `?state=final` to see the other ticker states). The demo uses fake data.
