# lossfunk.vyakti.ai

"AI mostly sees your type, not you": a measured result and a six-month proposal to Lossfunk, as one page.
Rebuilt 22 December 2026 so that someone with no background can follow it: one idea per screen, and every
screen fits the window. The October 2026 deck lives at `/october` (noindex) and is linked from the last
section. The 18 December version is in git history (a66b7d3), the 21 December one at 5fd6381.

- Deployed by the Vercel project `vyakti-lossfunk` with this folder as its root directory. No build step:
  the files here are served as they are. Fonts from Google Fonts, icons from Phosphor 2.1.1 on unpkg.
- `index.html` + `style.css` + `app.js`, no libraries. Sections are `main.deck > section.slide` with an id and
  `data-name`, which is what the visit recorder (`v/s.js`) reads to log which section was being read.
- Two sections are pinned stories (`.pin`, with `--n` steps): the picture stays, the words (`.beat`) change.
  `app.js` adds one snap point per step and fires `vy:beat`, which the recorder logs as `beat`.
- Type and figures scale with the window's height as well as its width. The owner's laptop window is only
  633 px tall, so test 1360x633 first. Long explanations go in a `<dialog>`, never on the screen itself.
- One rule for colour: red is the person, black is the machine. Light only, whatever the system theme.
- Every shape is ten answers on a 1 to 5 scale, one per spoke. The moves in "One real man" are damped springs
  that start from wherever they are, so scrolling back half way just turns them round.
- `data/site.js` holds the numbers and answers the page draws: the 2,050 people and GPT-4.1's guesses (sorted
  by GPT-4.1's answers), example people, the eight-model taste matrix, and the results by model.
- `data/check.py` downloads the public data and recomputes the page's numbers in about 15 seconds. If a number
  on the page changes, change the "page:" note there too. The 19-study number needs a 1.6 GB download and is
  not in the script; it was computed separately with the same formula.
- `data/runs.json` holds the prompts and model answers from our own runs, including the discarded ones.
- `og.png` is the share image, rendered from the opening section.
- "Try it on yourself" sits inside `[data-private]`. The recorder never logs clicks, keys, text or replay from it.
- Before shipping: every stop must fit at 1360x633, 1280x610, 1366x657, 1440x900, 1920x1080, 392x776 and
  390x844, with arrow keys, reduced motion and a dark-theme browser (the page must stay light) checked too.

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
