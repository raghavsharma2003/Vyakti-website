# lossfunk.vyakti.ai

"When two AIs agree about you, how much of that is you?": a measured result and a six-month proposal to
Lossfunk, as one page (rebuilt from scratch 21 Dec 2026). The October 2026 deck lives at `/october`
(noindex) and is linked from the footer. The 18 December version is in git history (a66b7d3).

- Deployed by the Vercel project `vyakti-lossfunk` with this folder as its root directory. No build step:
  the files here are served as they are. Fonts from Google Fonts, icons from Phosphor 2.1.1 on unpkg.
- `index.html` + `style.css` + `app.js`, no libraries. Sections are `main.deck > section.slide` with an id and
  `data-name`, which is what the visit recorder (`v/s.js`) reads to log which section was being read.
- One rule for colour: red is the person, black is the machine. Light only, whatever the system theme.
- Every shape is ten answers on a 1 to 5 scale, one per spoke. `app.js` draws them (SVG for the portraits, one
  canvas for the 2,050). Each part is wrapped so a fault in one never stops the others.
- `data/site.js` holds the numbers and answers the page draws: the 2,050 people and GPT-4.1's guesses, seven
  example people, the eight-model taste matrix, and the results by model.
- `data/check.py` downloads the public data and recomputes the page's numbers in about 15 seconds. If a number
  on the page changes, change the "page:" note there too. The 19-study number needs a 1.6 GB download and is
  not in the script; it was computed separately with the same formula.
- `data/runs.json` holds the prompts and model answers from our own runs, including the discarded ones.
- `og.png` is the share image, rendered from the opening section.
- "Run it on yourself" sits inside `[data-private]`. The recorder never logs clicks, keys, text or replay from it.
- Verify with headless screenshots at 1440x900, 1280x720, 820x1180, 390x844 and 360x740, plus reduced motion
  and a dark-theme browser (the page must stay light), before shipping.

## Visit recording (added 2026-10-14)

Every visit is recorded in detail, for the owner to see who read what.

- `v/s.js` (loaded by `index.html`): a visitor id per browser and a session per tab. It records the slide
  entered and left (with time and active time), scroll depth, every click (described by what was clicked),
  navigation keys, copy and text selection, hover dwell, tab switches, idle time, resizes, errors and
  load speed. Device, screen, timezone, languages and GPU go in the session's context. `?r=<name>`
  (also `ref`, `via`, `utm_*`) tags a visit, and the first tag a browser arrives with is remembered.
- `v/r.js` is rrweb 2.1.6 (session replay). `v/p.js` and `v/p.css` are rrweb-player 2.1.6, used by `/admin`.
  They are vendored under neutral names so content blockers leave them alone.
- `api/e.js` stores batches in the Neon project `vyakti-lossfunk-analytics` (`DATABASE_URL`) and adds IP
  and Vercel geo headers. Replay chunks are stored gzipped.
- `middleware.js` logs every fetch of the page itself into `page_hits`, before any script runs. That
  catches visitors with JavaScript off, and link-preview bots that fetch the URL the moment it is shared.
- `/admin` (key `ADMIN_KEY`, read through `api/q.js`) lists sessions, shows the reading funnel and raw page
  fetches, and plays each session back. Opening it marks that browser as the owner's (`vy_me`), so the
  owner's own visits are flagged and hidden by default. Headless browsers are flagged as bots.
