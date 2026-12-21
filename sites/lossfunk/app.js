/* lossfunk.vyakti.ai, December 2026. No libraries, no build step.
   The page is a deck: one claim per screen, five acts. Pieces, in order:
   reveals and deck, nav and theme, the warm-up quiz, the two ledgers (yours and the page's),
   the corner map and the agreement matrix, the hero web, the person-file demo.
   Every piece is guarded: a fault in one never stops the others. */
(() => {
  "use strict";
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
  const root = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer = matchMedia("(hover: hover) and (pointer: fine)").matches;
  const guard = (name, fn) => { try { fn(); } catch (e) { if (window.console) console.warn("[vyakti]", name, e); } };
  const store = (k, v) => { try { if (v === undefined) return localStorage.getItem(k); localStorage.setItem(k, v); } catch (e) { return null; } };
  const css = n => getComputedStyle(root).getPropertyValue(n).trim();
  const io = (els, fn, opts) => { const o = new IntersectionObserver(es => es.forEach(e => fn(e, o)), opts); (Array.isArray(els) ? els : [els]).forEach(el => el && o.observe(el)); return o; };
  const once = (el, fn, opts) => io(el, (e, o) => { if (e.isIntersecting) { o.unobserve(e.target); fn(e.target); } }, opts || { threshold: .35 });
  const bus = new EventTarget();
  const emit = (t, d) => bus.dispatchEvent(new CustomEvent(t, { detail: d }));
  const FIT_MQ = "(min-width: 1081px) and (min-height: 560px)"; // keep in step with the desktop block in style.css
  const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const two = x => x.toFixed(2).replace(/^0(?=\.)/, ""); // .14, not 0.14: how Brier scores are written on this page
  const slides = $$(".deck > .slide");

  /* ======================= reveals: a screen's parts arrive when it does ======================= */
  guard("reveals-in", () => {
    if (!("IntersectionObserver" in window)) { slides.forEach(s => s.classList.add("in")); return; }
    io(slides, (e, o) => { if (e.isIntersecting) { e.target.classList.add("in"); o.unobserve(e.target); } }, { rootMargin: "0px 0px -14% 0px" });
  });

  /* ======================= the deck: one screen at a time ======================= */
  guard("deck", () => {
    let cur = 0;
    const counter = $("#slideNo");
    const bar = $(".progress b");
    const timeline = window.CSS && CSS.supports && CSS.supports("animation-timeline: scroll()");
    const paint = () => {
      if (counter) counter.textContent = `${cur + 1} / ${slides.length}`;
      if (bar && !timeline) bar.style.transform = `scaleX(${(cur + 1) / slides.length})`;
      emit("slide", { i: cur, id: slides[cur].id });
    };
    io(slides, e => { if (e.isIntersecting) { cur = slides.indexOf(e.target); paint(); } }, { rootMargin: "-48% 0px -48% 0px" });
    window.VyaktiDeck = { current: () => cur, count: () => slides.length };
    if (bar && !timeline && !reduce) bar.style.transition = "transform .5s cubic-bezier(.16, 1, .3, 1)";
    const go = i => {
      i = Math.max(0, Math.min(slides.length - 1, i));
      slides[i].scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
    };
    addEventListener("keydown", e => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      const t = e.target, tag = t && t.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (t && t.isContentEditable)) return;
      if (!matchMedia(FIT_MQ).matches) return;
      const k = e.key;
      if (k === "ArrowDown" || k === "PageDown" || (k === " " && !e.shiftKey && tag !== "BUTTON" && tag !== "SUMMARY" && tag !== "A")) { e.preventDefault(); go(cur + 1); }
      else if (k === "ArrowUp" || k === "PageUp" || (k === " " && e.shiftKey && tag !== "BUTTON" && tag !== "A")) { e.preventDefault(); go(cur - 1); }
      else if (k === "Home") { e.preventDefault(); go(0); }
      else if (k === "End") { e.preventDefault(); go(slides.length - 1); }
    });
    paint();
  });

  /* ======================= nav: the act you're in, theme, buttons ======================= */
  guard("theme", () => {
    const btn = $("#theme");
    const isDark = () => root.dataset.theme ? root.dataset.theme === "dark" : matchMedia("(prefers-color-scheme: dark)").matches;
    btn.addEventListener("click", () => {
      const next = isDark() ? "light" : "dark";
      root.dataset.theme = next; store("vy_theme", next); emit("theme", next);
    });
    matchMedia("(prefers-color-scheme: dark)").addEventListener("change", () => emit("theme"));
  });

  guard("nav", () => {
    const nav = $("#nav"), hero = $("#top");
    io(hero, e => nav.classList.toggle("scrolled", e.intersectionRatio < .97), { threshold: [0, .97, 1] });
    // each screen belongs to the act card before it
    const links = new Map($$("#acts a").map(a => [a.getAttribute("href").slice(1), a]));
    const actOf = {};
    let act = null;
    slides.forEach(s => { if (s.classList.contains("act")) act = s.id; actOf[s.id] = act; });
    bus.addEventListener("slide", e => {
      const a = links.get(actOf[e.detail.id]);
      links.forEach(x => { x.classList.toggle("on", x === a); if (x === a) x.setAttribute("aria-current", "true"); else x.removeAttribute("aria-current"); });
    });
  });

  guard("magnetic", () => {
    if (!finePointer || reduce) return;
    $$(".mag").forEach(el => {
      el.addEventListener("pointermove", e => {
        const r = el.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) / r.width, y = (e.clientY - r.top - r.height / 2) / r.height;
        el.style.transform = `translate(${x * 8}px, ${y * 7}px)`;
      });
      el.addEventListener("pointerleave", () => { el.style.transform = ""; });
    });
  });

  guard("ready", () => {
    const go = () => requestAnimationFrame(() => root.classList.add("ready"));
    if (document.fonts && document.fonts.ready) Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 900))]).then(go); else go();
  });

  guard("counters", () => {
    if (reduce) return;
    const ease = t => 1 - Math.pow(2, -10 * t);
    $$("[data-count]").forEach(el => {
      const to = parseFloat(el.dataset.count), dec = +(el.dataset.dec || 0), final = el.textContent;
      once(el, () => {
        const t0 = performance.now(), dur = 1500;
        const tick = now => {
          const t = Math.min(1, (now - t0) / dur);
          el.textContent = t < 1 ? (to * ease(t)).toFixed(dec) : final;
          if (t < 1) requestAnimationFrame(tick);
        };
        requestAnimationFrame(tick);
      }, { threshold: .6 });
    });
  });

  // now: the rows stamp in, then the empty checker on the last row is filled by this proposal
  guard("now", () => {
    const v = $("#vlog");
    if (!v) return;
    if (reduce) { v.classList.add("in", "done"); return; }
    once(v, el => { el.classList.add("in"); setTimeout(() => el.classList.add("done"), 1900); }, { threshold: .3 });
  });

  guard("reveals", () => {
    once($("#txViz"), el => el.classList.add("play"), { threshold: .45 });
    once($("#track"), el => el.classList.add("drawn"), { threshold: .3 });
    const f3 = $("#file3d");
    if (!(window.CSS && CSS.supports && CSS.supports("animation-timeline: view()"))) once(f3, el => el.classList.add("open"), { threshold: .4 });
    $$(".props li").forEach(li => {
      const on = () => { f3.dataset.hl = li.dataset.layer; $$(".props li").forEach(x => x.classList.toggle("on", x === li)); };
      const off = () => { delete f3.dataset.hl; li.classList.remove("on"); };
      li.addEventListener("pointerenter", on); li.addEventListener("pointerleave", off);
      li.tabIndex = 0; li.addEventListener("focus", on); li.addEventListener("blur", off);
    });
  });

  // desktop: each screen is one screen. CSS does the work; this only zooms a screen down if it still overflows
  guard("fit", () => {
    const mq = matchMedia(FIT_MQ);
    if (!(window.CSS && CSS.supports && CSS.supports("zoom", "0.9"))) return;
    const boxes = $$(".deck > .slide:not(.hero):not(.demo):not(.who) > .wrap, .who-main > .wrap");
    // zoom scales max-width too; dividing it back out keeps the screen as wide as before, so text rewraps into fewer lines
    const setZ = (box, z) => { box.style.zoom = z.toFixed(3); box.style.maxWidth = `calc(var(--max) / ${z.toFixed(3)})`; };
    const fitOne = box => {
      box.style.zoom = ""; box.style.maxWidth = "";
      if (!mq.matches) return;
      const cs = getComputedStyle(box.parentElement);
      const avail = innerHeight - parseFloat(cs.paddingTop) - parseFloat(cs.paddingBottom);
      const h = () => box.getBoundingClientRect().height;
      if (h() <= avail) return;
      let z = Math.max(.72, avail / h());
      setZ(box, z);
      // step back up while it still fits, then down until it does
      for (let i = 0; i < 12 && z < 1; i++) { const nz = Math.min(1, z + .02); setZ(box, nz); if (h() > avail) { setZ(box, z); break; } z = nz; }
      for (let i = 0; i < 12 && h() > avail && z > .72; i++) { z = Math.max(.72, z - .02); setZ(box, z); }
    };
    const fitAll = () => boxes.forEach(fitOne);
    window.VyaktiFit = box => { if (box) fitOne(box); else fitAll(); };
    let t = 0;
    const later = () => { clearTimeout(t); t = setTimeout(fitAll, 150); };
    addEventListener("resize", later);
    mq.addEventListener("change", fitAll);
    $$(".r").forEach(d => d.addEventListener("toggle", () => fitOne(d.closest(".wrap"))));
    fitAll();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAll);
    addEventListener("load", fitAll);
  });

  /* ======================= the warm-up: five claims, scored like weather forecasts ======================= */
  // truth is what the cited study found. Brier score per claim = (p - outcome)^2; a coin flip scores .25
  const QUIZ = [
    { id: "predict", short: "The brain predicts unasked", claim: "Your brain predicts a person's next mental state even when nobody asks it to.", truth: true,
      fact: "Thinking of someone in one state evoked the states likely to come next, though participants “were never instructed to make social predictions.”", cite: "Thornton, Weaverdyck & Tamir 2019, J Neurosci, n = 28" },
    { id: "feel", short: "AI replies felt more heard", claim: "Replies written by an AI made people feel more heard than replies written by people.", truth: true,
      fact: "5.74 against 5.17 on a 7-point scale. Told the reply came from an AI, people felt less heard.", cite: "Yin, Jia & Wakslak 2024, PNAS, n = 455" },
    { id: "loved", short: "Family right 9 times in 10", claim: "When a patient can't speak, their closest family get the patient's treatment wishes right about 9 times in 10.", truth: false,
      fact: "68%, about two times in three, across 16 studies and 2,595 pairs. Talking it over in advance didn't help.", cite: "Shalowitz, Garrett-Mayer & Wendler 2006, Arch Intern Med" },
    { id: "ask", short: "Imagining helps", claim: "Imagining yourself in someone's shoes makes you better at reading them.", truth: false,
      fact: "Across 25 experiments it never reliably helped, and sometimes hurt. Asking them did.", cite: "Eyal, Steffel & Epley 2018, JPSP" },
    { id: "change", short: "Expect as much change", claim: "People expect to change as much over the next ten years as they did over the last ten.", truth: false,
      fact: "They expect far less. People would pay $129 to see their favourite band in ten years, but $80 to see the band they loved ten years ago, today.", cite: "Quoidbach, Gilbert & Wilson 2013, Science" },
  ];
  const answers = {}; // id -> p in [0, 1]
  const brierOf = id => { const q = QUIZ.find(x => x.id === id); return Math.pow(answers[id] - (q.truth ? 1 : 0), 2); };
  const quizMean = () => { const ids = Object.keys(answers); return ids.length ? ids.reduce((s, id) => s + brierOf(id), 0) / ids.length : null; };

  guard("quiz", () => {
    const box = $("#quiz");
    if (!box) return;
    let i = 0, locked = false, touched = false;
    const dots = () => `<span class="gq-dots" aria-hidden="true">${QUIZ.map((q, k) => `<i class="${k < i || (k === i && locked) ? (answers[q.id] !== undefined && brierOf(q.id) < .25 ? "on hit" : "on") : k === i ? "on" : ""}"></i>`).join("")}</span>`;
    const pct = p => `${Math.round(p * 100)}%`;

    function ask() {
      const q = QUIZ[i];
      const v = 50;
      box.innerHTML = `
        <div class="gq-top"><span>Claim ${i + 1} of ${QUIZ.length}</span>${dots()}</div>
        <p class="gq-claim enter">${esc(q.claim)}</p>
        <div class="gq-range">
          <label for="gqIn"><span>Chance it's true</span><output id="gqOut" for="gqIn">${v}%</output></label>
          <input type="range" id="gqIn" min="0" max="100" step="5" value="${v}" style="--v:${v}%" aria-describedby="gqScale">
          <div class="gq-scale" id="gqScale"><span>Surely false</span><span>Coin flip</span><span>Surely true</span></div>
        </div>
        <div class="gq-row"><button type="button" class="pill solid" id="gqLock">Lock it in <i class="ph ph-lock-simple" aria-hidden="true"></i></button></div>`;
      locked = false;
      const inp = $("#gqIn", box), out = $("#gqOut", box);
      inp.addEventListener("input", () => { out.textContent = `${inp.value}%`; inp.style.setProperty("--v", `${inp.value}%`); });
      $("#gqLock", box).addEventListener("click", () => lock(+inp.value / 100));
      if (touched) inp.focus({ preventScroll: true });
    }

    function lock(p) {
      const q = QUIZ[i];
      touched = true; locked = true;
      answers[q.id] = p;
      const b = brierOf(q.id);
      const inp = $("#gqIn", box); inp.disabled = true;
      $(".gq-dots", box).outerHTML = dots();
      const last = i === QUIZ.length - 1;
      $(".gq-row", box).outerHTML = `
        <div class="gq-out">
          <p class="gq-verdict"><i class="ph ${q.truth ? "ph-check-circle" : "ph-x-circle"}" aria-hidden="true"></i>${q.truth ? "True." : "False."}</p>
          <p class="gq-fact">${esc(q.fact)}<cite>${esc(q.cite)}</cite></p>
          <p class="gq-score">You said ${pct(p)}. Your score: <b>${two(b)}</b>. A coin flip scores .25, and lower is better.</p>
        </div>
        <div class="gq-row"><button type="button" class="pill solid" id="gqNext">${last ? "See your score" : "Next claim"} <i class="ph ph-arrow-right" aria-hidden="true"></i></button></div>`;
      $("#gqNext", box).addEventListener("click", () => { if (last) final(); else { i++; ask(); } });
      $("#gqNext", box).focus({ preventScroll: true });
      emit("quiz", { id: q.id, p, n: Object.keys(answers).length, done: Object.keys(answers).length === QUIZ.length });
    }

    function final() {
      const m = quizMean();
      const verdict = m < .1 ? "Well calibrated: you were sure when you were right."
        : m < .25 ? "Better than a coin flip."
        : m === .25 ? "Exactly a coin flip."
        : "Worse than a coin flip: confidence ran ahead of accuracy. The next screens show why that happens with people.";
      box.innerHTML = `
        <div class="gq-top"><span>Your five forecasts</span>${dots()}</div>
        <div class="gq-final">
          <p class="readout">${two(m)}</p>
          <p class="ro-l">Your Brier score, averaged over five claims. A perfect forecaster scores 0, a coin flip .25. ${verdict}</p>
          <ul class="gq-cal">${QUIZ.map(q => `<li><span>${esc(q.short)}</span><span class="p">${pct(answers[q.id])}</span><span class="o ${q.truth ? "t" : ""}">${q.truth ? "true" : "false"}</span></li>`).join("")}</ul>
          <div class="gq-row"><a class="pill solid" href="#act1">Continue <i class="ph ph-arrow-down" aria-hidden="true"></i></a><button type="button" class="pill ghost" id="gqAgain">Start over</button></div>
        </div>`;
      $("#gqAgain", box).addEventListener("click", () => { QUIZ.forEach(q => delete answers[q.id]); i = 0; ask(); emit("quiz", { n: 0, done: false, reset: true }); });
      if (window.VyaktiFit) window.VyaktiFit(box.closest(".wrap"));
    }

    // callbacks: a screen in act one reminds you what you said about its claim
    bus.addEventListener("quiz", () => {
      $$(".cb[data-cb]").forEach(el => {
        const q = QUIZ.find(x => x.id === el.dataset.cb);
        if (!q || answers[q.id] === undefined) { el.hidden = true; return; }
        el.innerHTML = `<i class="ph ph-arrow-bend-down-right" aria-hidden="true"></i><span>In the warm-up you gave this <b>${pct(answers[q.id])}</b>. It's ${q.truth ? "true" : "false"}.</span>`;
        el.hidden = false;
      });
    });
    ask();
  });

  /* ======================= two ledgers: your forecasts, and this page's forecasts about you ======================= */
  guard("reader", () => {
    const box = $("#reader"), pill = $("#readerPill"), body = $("#readerBody");
    const at = new Date();
    const atText = at.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
    $("#readerAt").textContent = atText;
    // sealed when the page loads; each resolves from what the reader does here
    const R = [
      { id: "warm", text: "You'll lock in all five warm-up claims.", p: .62, st: "open" },
      { id: "demo", text: "You'll try the demo before reaching the eight claims.", p: .45, st: "open" },
      { id: "end", text: "You'll reach the scores near the end.", p: .40, st: "open" },
    ];
    const done = () => R.filter(r => r.st !== "open");
    const pageBrier = () => { const d = done(); return d.length ? d.reduce((s, r) => s + Math.pow((r.st === "hit" ? 1 : 0) - r.p, 2), 0) / d.length : null; };
    const icon = st => st === "hit" ? "ph-check" : st === "miss" ? "ph-x" : "ph-lock-simple";

    function render() {
      // yours
      const ids = QUIZ.filter(q => answers[q.id] !== undefined);
      const m = quizMean();
      $("#rpYou").textContent = ids.length === QUIZ.length ? two(m) : `${ids.length} of ${QUIZ.length}`;
      $("#rbYouSum").textContent = ids.length ? `Brier ${two(m)} after ${ids.length}` : "not scored yet";
      $("#rbYou").innerHTML = ids.length
        ? ids.map(q => { const hit = brierOf(q.id) < .25; return `<li class="${hit ? "hit" : "miss"}"><span class="st"><i class="ph ${hit ? "ph-check" : "ph-x"}" aria-hidden="true"></i></span><span>${esc(q.short)}: ${q.truth ? "true" : "false"}</span><span class="p">${Math.round(answers[q.id] * 100)}%</span></li>`; }).join("")
        : `<li class="rb-empty">The warm-up scores five of your forecasts.</li>`;
      // the page's
      const d = done();
      $("#rpPage").textContent = d.length === R.length ? two(pageBrier()) : d.length ? `${d.length} of ${R.length} scored` : `${R.length} sealed`;
      $("#rbPageSum").textContent = d.length ? `Brier ${two(pageBrier())} after ${d.length}` : "sealed";
      $("#rbPage").innerHTML = R.map(r => `<li class="${r.st === "open" ? "" : r.st}"><span class="st"><i class="ph ${icon(r.st)}" aria-hidden="true"></i></span><span>${esc(r.text)}</span><span class="p">p ${two(r.p)}</span></li>`).join("");
      score();
    }

    // the scores screen: both ledgers, side by side
    function score() {
      const ids = QUIZ.filter(q => answers[q.id] !== undefined), m = quizMean();
      const yv = $("#scYou"), yt = $("#scYouText"), go = $("#scYouGo");
      if (ids.length === QUIZ.length) {
        yv.textContent = two(m);
        yt.textContent = `Your mean Brier score over five claims about people. A coin flip scores .25; lower is better. ${m < .25 ? "You beat the coin." : "The coin beat you, which is the point of act one."}`;
        go.hidden = true;
      } else {
        yv.textContent = ids.length ? two(m) : "?";
        yt.textContent = ids.length ? `After ${ids.length} of 5 claims. A coin flip scores .25; lower is better.` : "You haven't done the warm-up. A coin flip scores .25 on the Brier scale; lower is better.";
        go.hidden = false;
      }
      const d = done(), pv = $("#scPage"), pt = $("#scPageText");
      if (d.length) {
        const hits = d.filter(r => r.st === "hit").length, open = R.length - d.length;
        // a forecast on the wrong side of even odds: under 50% for something that happened, or over 50% for something that didn't
        const wrongSide = d.filter(r => (r.st === "hit") !== (r.p > .5)).length;
        const why = pageBrier() < .25 ? "It beat a coin flip on you."
          : wrongSide ? `It gave ${["one", "two", "three"][wrongSide - 1] || wrongSide} of them the wrong side of even odds, so a coin flip would have scored better. Being right isn't enough; the probability has to be right too.`
          : "A coin flip would have done better on you.";
        pv.textContent = two(pageBrier());
        pt.textContent = `Sealed at ${atText}. ${hits} of ${d.length} came true${open ? `, ${open} still open` : ""}. ${why}`;
      } else {
        pv.textContent = "?";
        pt.textContent = `Sealed at ${atText}. They resolve as you go.`;
      }
    }

    let flashT = 0;
    function resolve(id, hit) {
      const r = R.find(x => x.id === id); if (!r || r.st !== "open") return;
      r.st = hit ? "hit" : "miss"; render();
      box.classList.remove("flash"); void box.offsetWidth; box.classList.add("flash");
      clearTimeout(flashT); flashT = setTimeout(() => box.classList.remove("flash"), 2400);
    }

    const setOpen = open => { body.hidden = !open; pill.setAttribute("aria-expanded", String(open)); };
    pill.addEventListener("click", () => setOpen(body.hidden));
    document.addEventListener("click", e => { if (!box.contains(e.target) && !body.hidden) setOpen(false); });
    document.addEventListener("keydown", e => { if (e.key === "Escape" && !body.hidden) { setOpen(false); pill.focus(); } });

    let reachedClaims = false;
    bus.addEventListener("quiz", e => { if (e.detail.done) resolve("warm", true); render(); });
    once($("#act2"), () => { if (Object.keys(answers).length < QUIZ.length) resolve("warm", false); }, { threshold: .5 });
    const tried = () => { if (!reachedClaims) resolve("demo", true); };
    bus.addEventListener("demo", tried);
    $("#stage").addEventListener("pointerdown", tried);
    once($("#claims"), () => { reachedClaims = true; resolve("demo", false); }, { threshold: .3 });
    once($("#scores"), () => { resolve("end", true); }, { threshold: .3 });
    render();
  });

  /* ======================= the corner, and the agreement matrix ======================= */
  guard("corner", () => {
    const btn = $("#moveIt"), map = $("#map");
    if (!btn || !map) return;
    const label = btn.firstChild;
    btn.addEventListener("click", () => {
      const on = !map.classList.contains("moved");
      map.classList.toggle("moved", on);
      btn.setAttribute("aria-pressed", String(on));
      label.textContent = on ? "Put it back " : "Move it ";
    });
  });

  guard("agree", () => {
    const m = $("#agree");
    if (!m) return;
    // a mouse highlights a row by hovering; a finger highlights it by tapping, and taps it off again
    const set = r => { if (r) m.dataset.row = r; else delete m.dataset.row; };
    // a tap focuses the row before its click lands, so the toggle compares against the state at pointerdown
    let kind = "mouse", before = null;
    m.addEventListener("pointerdown", e => { kind = e.pointerType || "mouse"; before = m.dataset.row || null; });
    $$("[data-r]", m).forEach(el => {
      el.addEventListener("pointerenter", e => { if (e.pointerType === "mouse") set(el.dataset.r); });
      el.addEventListener("focus", () => set(el.dataset.r));
      el.addEventListener("blur", () => set(null));
      el.addEventListener("click", () => { if (kind !== "mouse") set(before === el.dataset.r ? null : el.dataset.r); });
    });
    m.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") set(null); });
  });

  guard("web", () => {
    const cv = $("#web"), ctx = cv.getContext("2d");
    let W = 0, H = 0, dpr = 1, nodes = [], edges = [], pulses = [], rings = [], running = false, raf = 0, lastSpawn = 0;
    let col = {};
    const pointer = { x: -9999, y: -9999, on: false };
    const LABELS = ["cousin Kabir", "the new job", "his mother", "Sunday cricket", "Diwali lunch", "rewrote his CV", "the wedding", "felt small"];
    const readCol = () => { col = { ink: css("--ink"), ink3: css("--ink3"), line: css("--line2"), acc: css("--acc"), bg: css("--bg") }; };
    const rnd = (a, b) => a + Math.random() * (b - a);
    // where a label sits: right of its dot, else left, else centred below. The side is chosen once.
    const labelAt = (n, x, y, l, r, side) => {
      ctx.font = `${n.core ? 600 : 500} ${n.core ? 13 : 12}px "Geist Mono", ui-monospace, monospace`;
      const tw = ctx.measureText(l).width;
      if (!side) side = x + r + 8 + tw <= W - 10 ? "r" : x - r - 8 - tw >= 10 ? "l" : "b";
      const lx = side === "r" ? x + r + 8 : side === "l" ? x - r - 8 - tw : Math.max(10, Math.min(W - 10 - tw, x - tw / 2));
      return { lx, ly: side === "b" ? y + r + 16 : y + 4, tw, side };
    };

    function build() {
      const r = cv.getBoundingClientRect();
      W = r.width; H = r.height; dpr = Math.min(2, window.devicePixelRatio || 1);
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const narrow = W < 760 || H > W * 1.1;
      const textRight = Math.max(0, ...$$(".hero-h .ln > span, .hero-sub").map(el => el.getBoundingClientRect().right - r.left));
      const x0 = textRight ? Math.min(W * .62, Math.max(W * .48, textRight + 40)) : W * .55;
      const ctas = $(".hero .ctas"), cb = ctas ? ctas.getBoundingClientRect().bottom - r.top : 0;
      const ny0 = Math.min(H * .9 - 140, Math.max(H * .5, cb + 36));
      const box = narrow ? { x0: W * .04, x1: W * .96, y0: ny0, y1: H * .9 } : { x0, x1: W * .97, y0: H * .14, y1: H * .82 };
      const area = (box.x1 - box.x0) * (box.y1 - box.y0);
      const N = Math.max(34, Math.min(86, Math.round(area / (narrow ? 2600 : 5200))));
      const minD = Math.sqrt(area / N) * .62;
      nodes = [];
      let guard = 0;
      while (nodes.length < N && guard++ < N * 60) {
        const x = rnd(box.x0, box.x1), y = rnd(box.y0, box.y1);
        if (nodes.every(n => (n.bx - x) ** 2 + (n.by - y) ** 2 > minD * minD)) nodes.push({ bx: x, by: y, x, y, r: rnd(1.6, 3.2), ph: rnd(0, 6.28), sp: rnd(.25, .6), amp: rnd(3, 9), dx: 0, dy: 0 });
      }
      // the core: the one inferred link everything else hangs on
      const cx = (box.x0 + box.x1) / 2, cy = (box.y0 + box.y1) / 2;
      let core = nodes[0], best = 1e9;
      nodes.forEach(n => { const d = (n.bx - cx) ** 2 + (n.by - cy) ** 2; if (d < best) { best = d; core = n; } });
      core.core = true; core.r = 7; core.label = narrow ? "against Kabir" : "measures himself against Kabir";
      // labelled facts: spread around the core. A fact is placed only where its dot and its text
      // stay clear of every label already placed, measured the way frame() will draw it, with room
      // for the drift and the pointer push.
      const others = nodes.filter(n => !n.core).sort((a, b) => Math.atan2(a.by - cy, a.bx - cx) - Math.atan2(b.by - cy, b.bx - cx));
      const labels = narrow ? ["cousin Kabir", "the new job", "the wedding", "felt small", "Sunday cricket"] : LABELS;
      const stp = others.length / labels.length, pad = 11;
      const rect = (n, l, r) => {
        const p = labelAt(n, n.bx, n.by, l, r);
        return { side: p.side, x0: Math.min(p.lx, n.bx - r) - pad, x1: Math.max(p.lx + p.tw, n.bx + r) + pad, y0: Math.min(p.ly - 12, n.by - r) - pad, y1: Math.max(p.ly + 4, n.by + r) + pad };
      };
      const cr = rect(core, core.label, core.r); core.side = cr.side;
      const placed = [cr];
      const hits = (a, b) => a.x0 < b.x1 && b.x0 < a.x1 && a.y0 < b.y1 && b.y0 < a.y1;
      labels.forEach((l, i) => {
        const ok = m => !m.label && !placed.some(b => hits(b, rect(m, l, 4)));
        const slice = others.slice(Math.floor(i * stp), Math.floor((i + 1) * stp));
        const n = slice.find(ok) || others.find(ok);
        if (n) { const q = rect(n, l, 4); n.label = l; n.r = 4; n.fact = true; n.side = q.side; placed.push(q); }
      });
      // no stray dot sits on a label's text
      nodes = nodes.filter(n => n.label || !placed.some(b => n.bx > b.x0 && n.bx < b.x1 && n.by > b.y0 && n.by < b.y1));
      // edges: nearest neighbours, plus every labelled fact to the core (except cricket, which links to nothing)
      edges = []; const seen = new Set();
      const add = (a, b, k) => { const key = a < b ? a + "-" + b : b + "-" + a; if (a !== b && !seen.has(key)) { seen.add(key); edges.push({ a, b, k }); } };
      nodes.forEach((n, i) => {
        nodes.map((m, j) => [j, (m.bx - n.bx) ** 2 + (m.by - n.by) ** 2]).sort((p, q) => p[1] - q[1]).slice(1, 3).forEach(([j]) => add(i, j, 0));
      });
      const ci = nodes.indexOf(core);
      nodes.forEach((n, i) => { if (n.fact && n.label !== "Sunday cricket") add(i, ci, 1); });
      pulses = []; rings = [];
    }

    function spawn(now) {
      if (now - lastSpawn < 520 || pulses.length > 7) return;
      lastSpawn = now;
      const pool = Math.random() < .55 ? edges.filter(e => e.k === 1) : edges;
      const e = pool[Math.floor(Math.random() * pool.length)]; if (!e) return;
      const fwd = Math.random() < .5;
      pulses.push({ e, fwd, t: 0, sp: rnd(.006, .012), hit: Math.random() < .72, k: e.k });
    }

    function frame(now) {
      raf = 0;
      const t = now / 1000;
      ctx.clearRect(0, 0, W, H);
      // move
      nodes.forEach(n => {
        let tx = n.bx + (reduce ? 0 : Math.cos(t * n.sp + n.ph) * n.amp), ty = n.by + (reduce ? 0 : Math.sin(t * n.sp * 1.3 + n.ph) * n.amp);
        if (pointer.on) {
          const dx = tx - pointer.x, dy = ty - pointer.y, d = Math.hypot(dx, dy);
          if (d < 150 && d > .1) { const f = (1 - d / 150) * 22; tx += dx / d * f; ty += dy / d * f; }
        }
        n.x += (tx - n.x) * .12; n.y += (ty - n.y) * .12;
      });
      // edges
      edges.forEach(e => {
        const a = nodes[e.a], b = nodes[e.b];
        let near = 0;
        if (pointer.on) { const mx = (a.x + b.x) / 2 - pointer.x, my = (a.y + b.y) / 2 - pointer.y; near = Math.max(0, 1 - Math.hypot(mx, my) / 170); }
        ctx.globalAlpha = e.k ? .55 + near * .45 : .38 + near * .6;
        ctx.strokeStyle = near > .15 ? col.acc : col.line;
        ctx.lineWidth = e.k ? 1.1 : .8;
        ctx.beginPath(); ctx.moveTo(a.x, a.y);
        if (e.k) { const mx = (a.x + b.x) / 2 + (b.y - a.y) * .12, my = (a.y + b.y) / 2 - (b.x - a.x) * .12; ctx.quadraticCurveTo(mx, my, b.x, b.y); } else ctx.lineTo(b.x, b.y);
        ctx.stroke();
      });
      ctx.globalAlpha = 1;
      // pulses
      if (!reduce && running) spawn(now);
      pulses = pulses.filter(p => {
        p.t += p.sp * (1 + (p.k ? .4 : 0));
        const A = nodes[p.e.a], B = nodes[p.e.b], end = p.fwd ? B : A;
        if (p.t >= 1) { rings.push({ x: end.x, y: end.y, t: 0, hit: p.hit }); return false; }
        const u = p.fwd ? p.t : 1 - p.t;
        let x, y;
        if (p.k) {
          const cx = (A.x + B.x) / 2 + (B.y - A.y) * .12, cy = (A.y + B.y) / 2 - (B.x - A.x) * .12, v = 1 - u;
          x = v * v * A.x + 2 * v * u * cx + u * u * B.x; y = v * v * A.y + 2 * v * u * cy + u * u * B.y;
        } else { x = A.x + (B.x - A.x) * u; y = A.y + (B.y - A.y) * u; }
        ctx.fillStyle = col.acc; ctx.beginPath(); ctx.arc(x, y, 2.4, 0, 6.283); ctx.fill();
        return true;
      });
      rings = rings.filter(r => {
        r.t += .022; if (r.t >= 1) return false;
        ctx.globalAlpha = 1 - r.t; ctx.lineWidth = r.hit ? 1.6 : 1.2;
        ctx.strokeStyle = r.hit ? col.acc : col.ink3;
        ctx.beginPath(); ctx.arc(r.x, r.y, 4 + r.t * 16, 0, 6.283); ctx.stroke();
        if (!r.hit) { ctx.beginPath(); const s = 3.2; ctx.moveTo(r.x - s, r.y - s); ctx.lineTo(r.x + s, r.y + s); ctx.moveTo(r.x + s, r.y - s); ctx.lineTo(r.x - s, r.y + s); ctx.stroke(); }
        return true;
      });
      ctx.globalAlpha = 1;
      // nodes
      nodes.forEach(n => {
        if (n.core) {
          ctx.fillStyle = col.acc; ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, 6.283); ctx.fill();
          ctx.strokeStyle = col.acc; ctx.globalAlpha = .35; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(n.x, n.y, n.r + 7 + (reduce ? 0 : Math.sin(t * 2) * 2), 0, 6.283); ctx.stroke(); ctx.globalAlpha = 1;
        } else {
          ctx.fillStyle = n.fact ? col.ink : col.ink3; ctx.globalAlpha = n.fact ? .9 : .55;
          ctx.beginPath(); ctx.arc(n.x, n.y, n.r, 0, 6.283); ctx.fill(); ctx.globalAlpha = 1;
        }
        if (n.label) {
          let a = n.core ? 1 : .62;
          if (pointer.on) { const d = Math.hypot(n.x - pointer.x, n.y - pointer.y); if (d < 120) a = 1; }
          // placement side is fixed at build time, so drift can never flip a label onto a neighbour
          const p = labelAt(n, n.x, n.y, n.label, n.r, n.side);
          // a halo in the page colour, so edges pass behind the words instead of through them
          ctx.globalAlpha = .92; ctx.strokeStyle = col.bg; ctx.lineWidth = 5; ctx.lineJoin = "round";
          ctx.strokeText(n.label, p.lx, p.ly);
          ctx.globalAlpha = a; ctx.fillStyle = n.core ? col.acc : col.ink;
          ctx.fillText(n.label, p.lx, p.ly); ctx.globalAlpha = 1;
        }
      });
      if (running && !reduce) raf = requestAnimationFrame(frame);
    }
    const start = () => { if (running) return; running = true; if (!raf) raf = requestAnimationFrame(frame); };
    const stop = () => { running = false; };
    readCol(); build();
    requestAnimationFrame(frame);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => { build(); if (!running) requestAnimationFrame(frame); });
    io(cv, e => { if (e.isIntersecting && !document.hidden) start(); else stop(); }, { threshold: 0 });
    document.addEventListener("visibilitychange", () => { if (document.hidden) stop(); else if (cv.getBoundingClientRect().bottom > 0) start(); });
    let rt = 0; addEventListener("resize", () => { clearTimeout(rt); rt = setTimeout(() => { build(); if (!running) requestAnimationFrame(frame); }, 160); });
    bus.addEventListener("theme", () => setTimeout(() => { readCol(); if (!running) requestAnimationFrame(frame); }, 30));
    const hero = $("#top");
    hero.addEventListener("pointermove", e => { const r = cv.getBoundingClientRect(); pointer.x = e.clientX - r.left; pointer.y = e.clientY - r.top; pointer.on = e.pointerType === "mouse"; if (reduce) requestAnimationFrame(frame); });
    hero.addEventListener("pointerleave", () => { pointer.on = false; });
  });

  /* ======================= 4. the person-file demo ======================= */

  guard("demo", () => {
    const svg = $("#graph"), wrap = $(".graph-wrap"), card = $("#nodeCard");
    const NS = "http://www.w3.org/2000/svg";
    const mk = (tag, attrs, parent) => { const el = document.createElementNS(NS, tag); for (const k in attrs) el.setAttribute(k, attrs[k]); if (parent) parent.appendChild(el); return el; };
    const TRUST = ["New", "Familiar", "Trusted"];

    // ---- the person (invented) ----
    const N = {
      f1: { kind: "fact", t: 0, lines: ["Kabir got", "promoted"], where: "chat, Tuesday afternoon", wide: [170, 215], tall: [110, 215] },
      f2: { kind: "fact", t: 0, lines: ["“Good for him.”", "Changed the subject."], where: "chat, Tuesday afternoon", wide: [200, 425], tall: [105, 420] },
      f7: { kind: "fact", t: 0, lines: ["Plays cricket", "on Sundays"], where: "chat, Saturday", wide: [130, 530], tall: [95, 545] },
      f3: { kind: "fact", t: 1, lines: ["Skipped the", "family call"], where: "chat, Sunday night", wide: [470, 565], tall: [290, 535] },
      f4: { kind: "fact", t: 1, lines: ["Mother asks what", "Kabir earns"], where: "voice, evening", wide: [730, 470], tall: [485, 440] },
      f6: { kind: "fact", t: 1, lines: ["Rewrote his CV", "twice this month"], where: "chat, Thursday", wide: [870, 620], tall: [480, 575] },
      f5: { kind: "fact", t: 2, lines: ["Felt small at", "Kabir’s engagement"], where: "voice, 1:10 am", wide: [885, 355], tall: [470, 290] },
      flat: { kind: "flat", t: 0, lines: ["Dislikes", "salary talk"], where: "", wide: [500, 335], tall: [300, 340], side: { wide: [480, 95], tall: [300, 80] } },
      b1: { kind: "belief", t: 0, lines: ["Measures himself", "against Kabir"], where: "", wide: [500, 335], tall: [300, 340] },
      b2: { kind: "belief", t: 1, lines: ["Wants to be seen", "as the capable one"], where: "", wide: [800, 165], tall: [470, 165] },
    };
    const E = [["f1", "b1"], ["f2", "b1"], ["f3", "b1"], ["f4", "b1"], ["f5", "b1"], ["f4", "b2"], ["f6", "b2"], ["b1", "b2"], ["f2", "flat"], ["f4", "flat"]];
    const MSG = [
      { n: ["f1", "f2"], text: "Kabir got promoted again. Good for him.", where: "chat, Tuesday afternoon", t: 0 },
      { n: ["f7"], text: "Cricket on Sunday, as always.", where: "chat, Saturday", t: 0 },
      { n: ["f3"], text: "Skipped the family call. Wasn’t in the mood.", where: "chat, Sunday night", t: 1 },
      { n: ["f4"], text: "Mom asked what Kabir makes now. Again.", where: "voice, evening", t: 1 },
      { n: ["f6"], text: "Redid my CV. Second time this month.", where: "chat, Thursday", t: 1 },
      { n: ["f5"], text: "At his engagement I felt so small. Never told anyone that.", where: "voice, 1:10 am", t: 2 },
    ];
    const P = [
      { id: "p1", text: "Kabir’s wedding, 14 Mar: arrives late, leaves early.", p: .70, deps: ["b1", "f5"], need: 0, out: "hit" },
      { id: "p2", text: "His own job offer: asks what Kabir earns before deciding.", p: .65, deps: ["b1", "b2"], need: 0, out: "miss" },
      { id: "p3", text: "A friend’s salary comes up: he talks about it freely.", p: .60, deps: ["b1"], need: 0, out: "hit", note: "The flat reading predicts the opposite." },
      { id: "p4", text: "Kabir in the room: plays down his own good news.", p: .70, deps: ["f5", "b1"], need: 2, out: "hit" },
    ];
    const P0 = { id: "p0", text: "Joins a gym in February.", p: .50, deps: [], need: 0, out: "excluded", note: "The assistant suggested it, so it doesn’t count." };
    const P2 = [
      { id: "p5", text: "Kabir buys a car: Aarav goes quiet.", p: .75, deps: ["b1"], need: 0, out: "miss" },
      { id: "p6", text: "Kabir’s housewarming: finds a reason to skip it.", p: .70, deps: ["b1"], need: 0, out: "miss" },
      { id: "p7", text: "After his own review: checks Kabir’s LinkedIn.", p: .65, deps: ["b1"], need: 0, out: "miss" },
    ];

    const S = { step: 0, trust: 1, resolved: false, changed: false, answer: null, rows: [], timers: [], layout: "wide", sel: null };
    const later = (fn, ms) => { const id = setTimeout(fn, reduce ? 0 : ms); S.timers.push(id); return id; };
    const clearTimers = () => { S.timers.forEach(clearTimeout); S.timers = []; };

    // ---- build the SVG once per layout ----
    const G = { nodes: {}, edges: [], layer: null };
    function pos(id) { const n = N[id]; if (id === "flat" && S.flatSide) return n.side[S.layout]; return n[S.layout]; }
    function build() {
      svg.innerHTML = "";
      const tall = S.layout === "tall";
      svg.setAttribute("viewBox", tall ? "0 0 600 800" : "0 0 1000 760");
      wrap.dataset.layout = S.layout;
      const eg = mk("g", {}, svg), ng = mk("g", {}, svg); G.layer = mk("g", {}, svg);
      G.edges = E.map(([a, b]) => ({ a, b, el: mk("path", { class: "edge gone" }, eg) }));
      G.nodes = {};
      const fs = tall ? 22 : 19;
      Object.keys(N).forEach(id => {
        const n = N[id], g = mk("g", { class: "node " + n.kind + " hidden", tabindex: "0", role: "button", "data-id": id }, ng);
        const r = n.kind === "belief" ? (tall ? 30 : 34) : n.kind === "flat" ? (tall ? 24 : 26) : (tall ? 11 : 10);
        mk("circle", { class: "halo", r: r + 12 }, g);
        mk("circle", { class: "c", r }, g);
        const tx = mk("text", { "text-anchor": "middle", "font-size": n.kind === "fact" ? fs : fs + 1 }, g);
        n.lines.forEach((l, i) => { const s = mk("tspan", { x: 0, y: r + 24 + i * (fs + 4) }, tx); s.textContent = l; });
        g.setAttribute("aria-label", n.lines.join(" ") + (n.kind === "fact" ? ", shared" : n.kind === "belief" ? ", inferred" : ", the flat reading"));
        G.nodes[id] = { g, r, tx };
        g.addEventListener("click", ev => { ev.stopPropagation(); select(S.selLock === id ? null : id); });
        g.addEventListener("keydown", ev => { if (ev.key === "Enter" || ev.key === " ") { ev.preventDefault(); select(S.selLock === id ? null : id); } });
        g.addEventListener("pointerenter", () => { if (finePointer) show(id); });
        g.addEventListener("pointerleave", () => { if (finePointer) show(S.selLock); });
      });
      place(true);
    }
    function place(instant) {
      Object.keys(G.nodes).forEach(id => {
        const [x, y] = pos(id), g = G.nodes[id].g;
        if (instant) { g.style.transition = "none"; }
        g.style.transform = `translate(${x}px, ${y}px)`;
        if (instant) { void g.getBoundingClientRect(); g.style.transition = ""; }
      });
      G.edges.forEach(e => { const [ax, ay] = pos(e.a), [bx, by] = pos(e.b); const mx = (ax + bx) / 2 + (by - ay) * .1, my = (ay + by) / 2 - (bx - ax) * .1; e.el.setAttribute("d", `M${ax} ${ay} Q${mx} ${my} ${bx} ${by}`); });
    }
    // on a desktop the stage is one screen high and the graph box keeps the wide shape; elsewhere narrow boxes go tall
    const fitMQ = matchMedia(FIT_MQ);
    const pickLayout = () => (fitMQ.matches ? "wide" : wrap.clientWidth < 560 ? "tall" : "wide");

    // ---- derived visibility ----
    const visibleNodes = () => {
      const v = new Set();
      if (S.step >= 0) ["f1", "f2", "f7", "f3", "f4", "f6", "f5"].forEach(id => v.add(id));
      if (S.step >= 1) { v.add("flat"); if (!S.morphing) { v.add("b1"); v.add("b2"); } }
      return v;
    };
    const locked = id => N[id].t > S.trust;
    function paint() {
      const vis = visibleNodes();
      Object.keys(G.nodes).forEach(id => {
        const g = G.nodes[id].g, on = vis.has(id) && !(S.step >= 1 && id === "flat" && false);
        g.classList.toggle("hidden", !on);
        g.classList.toggle("locked", on && N[id].kind === "fact" && locked(id));
        g.classList.toggle("struck", id === "flat" && !!S.flatSide);
        g.classList.toggle("past", id === "b1" && S.answer === "yes");
      });
      const fl = S.flatSide ? ["Dislikes salary talk", "the flat reading"] : N.flat.lines;
      $$("tspan", G.nodes.flat.tx).forEach((t, i) => { t.textContent = fl[i]; });
      const b1 = G.nodes.b1;
      const lines = S.answer === "yes" ? ["Used to measure himself", "against Kabir, until Jan"] : N.b1.lines;
      $$("tspan", b1.tx).forEach((s, i) => { s.textContent = lines[i]; });
      G.edges.forEach(e => {
        const show = vis.has(e.a) && vis.has(e.b) && !(N[e.a].kind === "fact" && locked(e.a)) && (e.b !== "flat" || !S.flatSide) && !(e.b === "flat" && S.step < 1);
        e.el.classList.toggle("gone", !show);
        const rowsFor = S.rows.filter(r => r.deps.includes(e.b) && (r.deps.includes(e.a) || N[e.a].kind === "fact"));
        const strong = S.resolved && e.b === "b1" && S.answer !== "yes";
        const weak = (S.resolved && (e.a === "b1" && e.b === "b2")) || (S.answer === "yes" && (e.b === "b1" || e.a === "b1"));
        e.el.classList.toggle("strong", strong && !weak);
        e.el.classList.toggle("weak", weak);
        void rowsFor;
      });
      paintLedger();
    }

    // ---- ledger ----
    const list = $("#ledgerList"), empty = $("#ledgerEmpty"), score = $("#score"), ledgerBox = $("#ledger");
    // on a desktop the step text and the ledger scroll inside their boxes: keep what just changed in sight,
    // and fade the bottom edge while there is more below
    function keepIn(b, el) {
      if (!el || b.scrollHeight <= b.clientHeight + 1) return;
      const r = el.getBoundingClientRect(), br = b.getBoundingClientRect();
      let top = b.scrollTop;
      if (r.bottom > br.bottom - 8) top += r.bottom - br.bottom + 8;
      else if (r.top < br.top + 34) top -= br.top + 34 - r.top;
      if (top !== b.scrollTop) b.scrollTo({ top, behavior: reduce ? "auto" : "smooth" });
    }
    const keepInView = li => keepIn(ledgerBox, li);
    const moreFade = b => b.classList.toggle("more", b.scrollHeight - b.scrollTop - b.clientHeight > 6);
    function rowEl(r) {
      const li = document.createElement("li");
      li.className = "lrow"; li.dataset.id = r.id;
      li.innerHTML = `<span class="st"></span><span class="tx"></span><span class="p">p ${r.p.toFixed(2).slice(1)}</span>`;
      li.addEventListener("pointerenter", () => hlDeps(r.deps, r.id));
      li.addEventListener("pointerleave", () => hlDeps([], null));
      return li;
    }
    function paintLedger() {
      empty.hidden = S.rows.length > 0;
      ledgerBox.classList.toggle("is-empty", !S.rows.length);
      ledgerBox.parentElement.classList.toggle("ledger-empty", !S.rows.length);
      if (!S.rows.length) ledgerBox.scrollTop = 0;
      let added = null;
      S.rows.forEach(r => {
        let li = list.querySelector(`[data-id="${r.id}"]`);
        if (!li) { li = rowEl(r); list.appendChild(li); added = li; }
        const isLocked = r.need > S.trust && r.status === "open";
        const st = isLocked ? "locked" : r.status;
        li.className = "lrow " + (st === "open" ? "" : st) + (li.classList.contains("hl") ? " hl" : "");
        const icon = { open: "ph-lock-simple", hit: "ph-check", miss: "ph-x", excluded: "ph-minus", locked: "ph-lock-key" }[st] || "ph-lock-simple";
        li.querySelector(".st").innerHTML = `<i class="ph ${icon}" aria-hidden="true"></i>`;
        const meta = st === "locked" ? "Needs Trusted: he hasn’t shared what it rests on" : st === "open" ? `written ${r.written}, locked until it happens` : st === "excluded" ? r.note : (r.note && st === "hit" ? `checked ${r.checked}. ${r.note}` : `checked ${r.checked}`);
        li.querySelector(".tx").innerHTML = `${r.text}<small>${meta}</small>`;
        li.setAttribute("aria-label", `${r.text} Probability ${r.p}. ${st}.`);
      });
      $$(".lrow", list).forEach(li => { if (!S.rows.find(r => r.id === li.dataset.id)) li.remove(); });
      if (added) keepInView(added);
      requestAnimationFrame(() => moreFade(ledgerBox));
      const done = S.rows.filter(r => (r.status === "hit" || r.status === "miss"));
      if (!done.length) { score.textContent = S.rows.length ? `${S.rows.length} written` : ""; return; }
      const hits = done.filter(r => r.status === "hit").length;
      const brier = done.reduce((s, r) => s + Math.pow((r.status === "hit" ? 1 : 0) - r.p, 2), 0) / done.length;
      score.innerHTML = `<b>${hits} of ${done.length}</b> right · Brier ${brier.toFixed(2)}`;
    }
    function hlDeps(deps, rowId) {
      Object.keys(G.nodes).forEach(id => G.nodes[id].g.classList.toggle("hl", deps.includes(id)));
      G.edges.forEach(e => e.el.classList.toggle("hl", deps.includes(e.a) && deps.includes(e.b) || (deps.includes(e.b) && deps.length === 1 && N[e.a].kind === "fact" && false)));
      $$(".lrow", list).forEach(li => li.classList.toggle("hl", li.dataset.id === rowId));
    }

    // ---- node card ----
    function select(id) { S.selLock = id; show(id); }
    function show(id) {
      if (!id || G.nodes[id].g.classList.contains("hidden")) { card.hidden = true; hlDeps([], null); return; }
      const n = N[id], rows = S.rows.filter(r => r.deps.includes(id));
      const linked = E.filter(([a, b]) => a === id || b === id).map(([a, b]) => (a === id ? b : a)).filter(x => visibleNodes().has(x));
      let kind;
      if (n.kind === "fact") kind = locked(id) ? `Not shared yet. Needs ${TRUST[n.t]}.` : `Shared: ${n.where}. Trust: ${TRUST[n.t]}.`;
      else if (n.kind === "flat") kind = "A flat memory’s reading. It explains one reply, and predicts the wrong thing about a friend’s salary.";
      else kind = "Inferred, never said. It stays only while it keeps predicting.";
      const lines = id === "b1" && S.answer === "yes" ? ["Used to measure himself", "against Kabir, until Jan"] : n.lines;
      card.innerHTML = `<span class="k">${n.kind === "fact" ? "Shared" : n.kind === "flat" ? "Flat reading" : "Picture"}</span><b>${lines.join(" ")}</b>${kind}${rows.length ? `<br><br>Supports ${rows.length} prediction${rows.length > 1 ? "s" : ""} in the ledger.` : n.kind === "fact" && !linked.length ? "<br><br>Linked to nothing. Not everything about a person connects." : ""}`;
      const [x, y] = pos(id), vb = svg.viewBox.baseVal, sc = Math.min(wrap.clientWidth / vb.width, wrap.clientHeight / vb.height);
      const ox = (wrap.clientWidth - vb.width * sc) / 2, oy = (wrap.clientHeight - vb.height * sc) / 2;
      card.hidden = false;
      const cw = card.offsetWidth, ch = card.offsetHeight;
      let left = ox + x * sc + 26, top = oy + y * sc - ch / 2;
      if (left + cw > wrap.clientWidth - 10) left = ox + x * sc - cw - 26;
      left = Math.max(10, left); top = Math.max(10, Math.min(wrap.clientHeight - ch - 10, top));
      card.style.left = left + "px"; card.style.top = top + "px";
      hlDeps([id, ...linked], null);
      $$(".lrow", list).forEach(li => li.classList.toggle("hl", rows.some(r => r.id === li.dataset.id)));
    }
    svg.addEventListener("click", () => select(null));

    // ---- trust ----
    const tBox = $("#trustBox"), tSeg = $(".trust-seg");
    function setTrust(v, silent) {
      S.trust = v; tSeg.style.setProperty("--t", v);
      $$("button", tSeg).forEach(b => b.setAttribute("aria-checked", String(+b.dataset.trust === v)));
      paint();
      if (S.step === 0) { paintChat(); if (!silent && v === 2) keepIn(body, $(".bubble:last-child", body)); }
      if (!silent) emit("demo");
    }
    $$("button", tSeg).forEach(b => b.addEventListener("click", () => setTrust(+b.dataset.trust)));

    // ---- pulses from a node to the ledger side ----
    function pulse(fromId, toXY) {
      if (reduce) return;
      const [x, y] = pos(fromId), vb = svg.viewBox.baseVal;
      const [tx, ty] = toXY || [vb.width + 20, y];
      const dot = mk("circle", { class: "pulse", r: 6, cx: x, cy: y }, G.layer);
      const t0 = performance.now(), d = 700;
      const f = now => { const t = Math.min(1, (now - t0) / d), e = 1 - Math.pow(1 - t, 3); dot.setAttribute("cx", x + (tx - x) * e); dot.setAttribute("cy", y + (ty - y) * e - Math.sin(e * Math.PI) * 60); dot.setAttribute("opacity", 1 - t * .6); if (t < 1) requestAnimationFrame(f); else dot.remove(); };
      requestAnimationFrame(f);
    }
    function ring(id, hit) {
      if (reduce) return;
      const [x, y] = pos(id), r0 = G.nodes[id].r;
      const c = mk("circle", { class: "ring", cx: x, cy: y, r: r0 }, G.layer);
      if (!hit) c.style.stroke = css("--ink3");
      const t0 = performance.now();
      const f = now => { const t = Math.min(1, (now - t0) / 900); c.setAttribute("r", r0 + t * 40); c.setAttribute("opacity", 1 - t); if (t < 1) requestAnimationFrame(f); else c.remove(); };
      requestAnimationFrame(f);
    }

    // ---- steps ----
    const body = $("#stepBody"), prev = $("#prev"), next = $("#next");
    const STEPS = [
      { h: "Share", p: "Aarav talks to his assistant over a few weeks. Each thing he shares is filed with where it was said and how much he trusted it then. Move the dial to Trusted: the thing that matters most only comes out late at night." },
      { h: "Picture", p: "A flat memory files “dislikes salary talk”. A connected picture asks why, and finds the link: he measures himself against his cousin. One link explains the short reply, the skipped call and his mother’s question at once." },
      { h: "Predict", p: "Before anything happens, the file writes dated predictions with probabilities, and a hash locks each one so it can't be edited later. Each names the parts of the picture it rests on, so a miss knows where to look." },
      { h: "Check", p: "Real life arrives. Each prediction gets a Brier score against what he actually did, with no AI judge. Links whose predictions scored well get stronger. Choices the assistant itself suggested don’t count, so it can’t win by steering him." },
      { h: "Change", p: "Six weeks into a new job, three predictions resting on Kabir miss in a row. If the picture were still right, that would happen about 1 time in 38 (.25 × .30 × .35). So the file doesn’t decide who he is now. It asks." },
      { h: "Carry", p: "The file is his. He can read it, correct it, and take it to any model, including a small one on his own phone. The test isn’t whether the bytes arrive. It’s whether it still predicts him." },
    ];
    const today = ["2 Feb", "2 Feb", "2 Feb", "2 Feb"];
    function ensureRows(upTo) {
      if (upTo >= 2 && !S.rows.find(r => r.id === "p1")) P.forEach((r, i) => S.rows.push({ ...r, status: "open", written: today[i] }));
      if (upTo >= 3 && !S.resolved) resolveAll(true);
      if (upTo >= 4 && !S.changed) changeAll(true);
    }
    function resolveAll(instant) {
      if (S.resolved) return;
      S.resolved = true;
      const seq = S.rows.filter(r => r.status === "open");
      if (!S.rows.find(r => r.id === "p0")) S.rows.push({ ...P0, status: "excluded", written: "" });
      seq.forEach((r, i) => {
        const go = () => {
          if (r.need > S.trust) { r.status = "open"; paint(); return; }
          r.status = r.out; r.checked = "Mar"; paint();
          const li = list.querySelector(`[data-id="${r.id}"]`); if (li) { li.classList.add("flash"); if (!instant) keepInView(li); }
          ring(r.deps[0] === "f5" ? "b1" : r.deps[0], r.out === "hit");
        };
        if (instant) go(); else later(go, 450 + i * 650);
      });
      if (instant) paint(); else later(() => { paint(); renderBody(); }, 450 + seq.length * 650);
    }
    function changeAll(instant) {
      if (S.changed) return;
      S.changed = true;
      P2.forEach((r, i) => {
        const add = () => { S.rows.push({ ...r, status: "open", written: "Apr" }); paint(); pulse("b1"); };
        const res = () => { const x = S.rows.find(y => y.id === r.id); if (x) { x.status = "miss"; x.checked = "May"; } paint(); const li = list.querySelector(`[data-id="${r.id}"]`); if (li) { li.classList.add("flash"); if (!instant) keepInView(li); } ring("b1", false); };
        if (instant) { add(); res(); } else { later(add, 300 + i * 500); later(res, 1900 + i * 600); }
      });
      if (!instant) later(renderBody, 1900 + P2.length * 600 + 200);
    }
    function paintChat() {
      const box = $(".chat", body); if (!box) return;
      $$(".bubble", box).forEach(b => {
        const m = MSG[+b.dataset.i];
        b.classList.toggle("locked", m.t > S.trust);
        b.querySelector(".bt").textContent = m.t > S.trust ? "Not shared yet." : m.text;
        b.querySelector("small").textContent = m.t > S.trust ? `would need ${TRUST[m.t]}` : `${m.where} · ${TRUST[m.t]}`;
      });
    }
    function fileText() {
      const done = S.rows.filter(r => r.status === "hit" || r.status === "miss");
      const hits = done.filter(r => r.status === "hit").length;
      const b1 = S.answer === "yes" ? "measures himself against Kabir\n    eased since Jan, kept on record" : S.answer === "no" ? "measures himself against Kabir\n    confirmed by him, wider odds" : "measures himself against Kabir";
      const shared = MSG.filter(m => m.t <= S.trust).length;
      return `<span class="k">aarav.person</span>\n<span class="k">picture</span>\n  ${b1}\n  wants to be seen as the capable one\n<span class="k">ledger</span>\n  ${S.rows.length} written: ${hits} hits, ${done.length - hits} misses, ${S.rows.filter(r => r.status === "excluded").length} excluded\n<span class="k">trust</span>\n  ${shared} of ${MSG.length} shared, each with where and when\n<span class="k">owner</span>\n  Aarav: can read, correct, take anywhere`;
    }
    function renderBody() {
      const st = STEPS[S.step];
      let extra = "";
      if (S.step === 0) extra = `<div class="chat">${MSG.map((m, i) => `<p class="bubble" data-i="${i}" style="animation-delay:${reduce ? 0 : i * 140}ms"><span class="bt"></span><small></small></p>`).join("")}</div>`;
      if (S.step === 3 && !S.resolved) extra = `<div class="row" style="margin-top:14px"><button type="button" class="pill solid" id="runMarch"><i class="ph ph-play" aria-hidden="true"></i> Let March happen</button></div>`;
      if (S.step === 4) {
        const allMiss = P2.every(p => { const r = S.rows.find(x => x.id === p.id); return r && r.status === "miss"; });
        if (allMiss) extra = S.answer ? `<div class="ask"><p>“Since the new job, comparing yourself with Kabir seems to matter less. Is that right?”</p><p class="done">${S.answer === "yes" ? "Updated. The old link stays on record with its dates. It just stops driving predictions." : "Kept. The misses stay on record, and new predictions on this link get wider odds until it predicts again."} His answer is logged as a checked prediction too.</p></div>`
          : `<div class="ask"><p>“Since the new job, comparing yourself with Kabir seems to matter less. Is that right?”</p><div class="row"><button type="button" class="pill solid" data-ans="yes">Yes, that’s changed</button><button type="button" class="pill ghost" data-ans="no">No, it’s still there</button></div></div>`;
      }
      if (S.step === 5) extra = `<pre class="file-out">${fileText()}</pre><div class="models"><div class="model"><i class="ph ph-cpu" aria-hidden="true"></i>A frontier model</div><div class="model"><i class="ph ph-graph" aria-hidden="true"></i>A small open model</div><div class="model"><i class="ph ph-device-mobile" aria-hidden="true"></i>On his own phone</div></div>`;
      body.innerHTML = `<div class="enter"><span class="sb-n">Step ${S.step + 1} of 6</span><h3>${st.h}</h3><p>${st.p}</p>${extra}</div>`;
      if (S.step === 0) paintChat();
      const run = $("#runMarch"); if (run) run.addEventListener("click", () => { run.disabled = true; resolveAll(false); emit("demo"); });
      $$("[data-ans]", body).forEach(b => b.addEventListener("click", () => { S.answer = b.dataset.ans; paint(); renderBody(); if (S.answer === "yes") ring("b1", true); emit("demo"); }));
      $$("#steps button").forEach(b => { const i = +b.dataset.step; b.toggleAttribute("aria-current", i === S.step); if (i === S.step) b.setAttribute("aria-current", "step"); b.classList.toggle("done", i < S.step); });
      const sr = $("#steps"), cur = sr && sr.querySelector('[aria-current="step"]');
      if (sr && cur && sr.scrollWidth > sr.clientWidth + 2) { const a = sr.getBoundingClientRect(), c = cur.getBoundingClientRect(); sr.scrollTo({ left: Math.max(0, sr.scrollLeft + c.left - a.left - (a.width - c.width) / 2), behavior: reduce ? "auto" : "smooth" }); }
      if (body.dataset.step !== String(S.step)) { body.scrollTop = 0; body.dataset.step = S.step; }
      requestAnimationFrame(() => { moreFade(body); keepIn(body, $(".ask", body)); });
      prev.disabled = S.step === 0;
      next.innerHTML = S.step === 5 ? `Start over <i class="ph ph-arrow-counter-clockwise" aria-hidden="true"></i>` : `Next <i class="ph ph-arrow-right" aria-hidden="true"></i>`;
    }
    function finalize() {
      S.morphing = false;
      Object.keys(G.nodes).forEach(id => { G.nodes[id].g.style.opacity = ""; });
      if (S.resolved) {
        S.rows.forEach(r => { if (P.find(p => p.id === r.id) && r.status === "open" && r.need <= S.trust) { r.status = r.out; r.checked = "Mar"; } });
        if (!S.rows.find(r => r.id === "p0")) S.rows.push({ ...P0, status: "excluded", written: "" });
      }
      if (S.changed) P2.forEach(p => { let r = S.rows.find(x => x.id === p.id); if (!r) { r = { ...p, status: "open", written: "Apr" }; S.rows.push(r); } r.status = "miss"; r.checked = "May"; });
    }
    function go(step, fromUser) {
      clearTimers(); finalize();
      const from = S.step; S.step = step;
      select(null);
      if (step === 0 && from === 5) { S.rows = []; S.resolved = false; S.changed = false; S.answer = null; S.flatSide = false; $("#ledgerList").innerHTML = ""; setTrust(1, true); }
      if (step < 1) S.flatSide = false;
      if (step < 4) { S.changed = false; S.answer = null; S.rows = S.rows.filter(r => !P2.find(p => p.id === r.id)); }
      if (step < 3) { S.resolved = false; S.rows = S.rows.filter(r => r.id !== "p0"); S.rows.forEach(r => { r.status = "open"; }); }
      if (step < 2) S.rows = [];
      ensureRows(Math.min(step, 2));
      // animations for the step being entered
      if (step === 0) { paint(); stagger(["f1", "f2", "f7", "f3", "f4", "f6", "f5"]); }
      if (step === 1) {
        if (from < 1 && !reduce) {
          S.flatSide = false; S.morphing = true; place(); paint();
          later(() => { S.morphing = false; S.flatSide = true; place(); G.nodes.b1.g.style.opacity = 0; G.nodes.b2.g.style.opacity = 0; paint();
            later(() => { G.nodes.b1.g.style.opacity = ""; ring("b1", true); }, 380); later(() => { G.nodes.b2.g.style.opacity = ""; }, 760); }, 1500);
        } else { S.flatSide = true; place(); paint(); }
      }
      if (step === 2) { S.flatSide = true; place(); paint(); if (from < 2) S.rows.forEach((r, i) => later(() => pulse(r.deps[0] === "f5" ? "f5" : "b1"), i * 220)); }
      if (step === 3) { S.flatSide = true; place(); paint(); }
      if (step === 4) { S.flatSide = true; place(); ensureRows(3); if (from < 4) changeAll(false); else changeAll(true); paint(); }
      if (step === 5) { S.flatSide = true; place(); ensureRows(4); P2.forEach(p => { const r = S.rows.find(x => x.id === p.id); if (r && r.status === "open") { r.status = "miss"; r.checked = "May"; } }); paint(); }
      renderBody();
      if (fromUser) {
        emit("demo");
        if (innerWidth <= 1080) { const r = body.getBoundingClientRect(); if (r.top < 0 || r.top > innerHeight * .6) body.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); }
      }
    }
    function stagger(ids) {
      if (reduce) return;
      ids.forEach((id, i) => { const g = G.nodes[id].g; g.style.opacity = 0; later(() => { g.style.opacity = ""; }, 120 + i * 160); });
    }
    [body, ledgerBox].forEach(b => { b.addEventListener("scroll", () => moreFade(b), { passive: true }); new ResizeObserver(() => moreFade(b)).observe(b); });
    prev.addEventListener("click", () => go(Math.max(0, S.step - 1), true));
    next.addEventListener("click", () => go(S.step === 5 ? 0 : S.step + 1, true));
    $$("#steps button").forEach(b => b.addEventListener("click", () => go(+b.dataset.step, true)));
    svg.addEventListener("click", () => emit("demo"), { capture: true });

    S.layout = pickLayout(); build(); setTrust(1, true); go(0);
    let started = false;
    once($("#stage"), () => { if (!started) { started = true; if (S.step === 0) go(0); tBox.classList.add("pulse-me"); } }, { threshold: .35 });
    let rt = 0;
    new ResizeObserver(() => { clearTimeout(rt); rt = setTimeout(() => { const l = pickLayout(); if (l !== S.layout) { S.layout = l; build(); paint(); } select(null); }, 120); }).observe(wrap);
  });

  /* ======================= 5. the page predicting its reader ======================= */
})();
