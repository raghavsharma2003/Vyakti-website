# lossfunk.vyakti.ai

"Understanding a person, made checkable": the Vyakti proposal to Lossfunk, as one scrolling page
(rebuilt 18 Dec 2026 to match the submitted fellowship application). The October 2026 deck it replaced
lives at `/october` (noindex) and is linked from the footer.

- Deployed by the Vercel project `vyakti-lossfunk` with this folder as its root directory. No build step:
  the files here are served as they are. Fonts from Google Fonts, icons from Phosphor 2.1.1 on unpkg.
- `index.html` + `style.css` + `app.js`. No libraries. Sections are `main.deck > section.slide` with an id and
  `data-name`, which is what the visit recorder (`v/s.js`) reads to log which section was being read.
- `app.js` holds five independent pieces, each wrapped so a fault in one never stops the others:
  the hero web (canvas), reveals and counters, theme/nav/magnetic buttons, the person-file demo (an SVG
  state machine: Share, Picture, Predict, Check, Change, Carry, with a trust dial; Aarav and Kabir are
  invented and the page says so), and "this page is predicting you" (three predictions about the reader,
  written at load and checked against what they do on the page, resolved in the footer).
- Every number on the page comes from the submitted application; simulated results are labelled simulated.
  Light and dark follow the system, with a toggle (`vy_theme` in localStorage). Motion honours
  `prefers-reduced-motion`; scroll-driven effects fall back to IntersectionObserver.
- Verify with headless screenshots at 1440x900, 1280x720, 820x1180 and 390x844, in both themes, before shipping.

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
