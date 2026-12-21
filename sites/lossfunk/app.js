/* lossfunk.vyakti.ai, December 2026. No libraries, no build step.
   1. the hero web (canvas)          4. the person-file demo (SVG state machine)
   2. small reveals and counters      5. the page predicting its reader
   3. theme, nav, magnetic buttons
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

  /* ======================= 3. theme, nav, buttons ======================= */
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
    const links = new Map($$(".links a").map(a => [a.getAttribute("href").slice(1), a]));
    io($$(".deck > .slide"), e => {
      if (!e.isIntersecting) return;
      links.forEach(a => a.classList.remove("on"));
      const a = links.get(e.target.id) || (e.target.id === "rivals" ? links.get("claims") : e.target.id === "taxila" ? links.get("claims") : null);
      if (a) a.classList.add("on");
    }, { rootMargin: "-45% 0px -50% 0px" });
    if (!(window.CSS && CSS.supports && CSS.supports("animation-timeline: scroll()"))) $(".progress").style.display = "none";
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

  /* ======================= 2. reveals and counters ======================= */
  guard("ready", () => {
    const go = () => requestAnimationFrame(() => root.classList.add("ready"));
    if (document.fonts && document.fonts.ready) Promise.race([document.fonts.ready, new Promise(r => setTimeout(r, 900))]).then(go); else go();
  });

  guard("kinetic", () => {
    $$("[data-kinetic]").forEach(p => {
      const words = p.textContent.trim().split(/\s+/);
      p.innerHTML = words.map((w, i) => `<span class="w" style="--w:${i}">${w.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</span>`).join(" ");
      once(p, el => el.classList.add("lit"), { threshold: .4 });
    });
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
    once($(".guess"), el => setTimeout(() => el.classList.add("seen"), 1400), { threshold: .8 });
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

  // the eight claims: a card turns over to show what would prove it wrong
  guard("claims", () => {
    const cards = $$(".claim"), all = $("#flipAll");
    if (!cards.length || !all) return;
    const set = (c, on) => { c.classList.remove("peek"); c.classList.toggle("on", on); $(".flip", c).setAttribute("aria-pressed", String(on)); };
    const sync = () => all.setAttribute("aria-pressed", String(cards.every(c => c.classList.contains("on"))));
    cards.forEach(c => c.addEventListener("click", e => { if (e.target.closest("a")) return; set(c, !c.classList.contains("on")); sync(); }));
    all.addEventListener("click", () => { const on = all.getAttribute("aria-pressed") !== "true"; cards.forEach(c => set(c, on)); sync(); });
    // once, the first time the cards are seen: the first one turns over and back, so turning is discoverable
    if (!reduce) once($("#stack"), () => {
      const c = cards[0];
      setTimeout(() => { if (c.classList.contains("on")) return; c.classList.add("peek"); setTimeout(() => c.classList.remove("peek"), 1500); }, 450);
    }, { threshold: .55 });
  });

  // desktop: each section is one screen. CSS does the work; this only zooms a section down if it still overflows
  guard("fit", () => {
    const mq = matchMedia(FIT_MQ);
    if (!(window.CSS && CSS.supports && CSS.supports("zoom", "0.9"))) return;
    const boxes = $$(".deck > .slide:not(.hero):not(.demo):not(.who) > .wrap, .who-main > .wrap");
    // zoom scales max-width too; dividing it back out keeps the section as wide as before, so text rewraps into fewer lines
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
    let t = 0;
    const later = () => { clearTimeout(t); t = setTimeout(fitAll, 150); };
    addEventListener("resize", later);
    mq.addEventListener("change", fitAll);
    $$(".r").forEach(d => d.addEventListener("toggle", () => fitOne(d.closest(".wrap"))));
    fitAll();
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fitAll);
    addEventListener("load", fitAll);
  });

  /* ======================= 1. the hero web ======================= */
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
  guard("reader", () => {
    const pill = $("#readerPill"), bodyEl = $("#readerBody"), list = $("#readerList"), sum = $("#readerSum"), short = $("#readerShort"), box = $("#reader");
    const at = new Date();
    $("#readerAt").textContent = at.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" });
    const R = [
      { id: "demo", text: "You’ll try the demo before you reach the eight claims.", p: .55, st: "open" },
      { id: "dwell", text: "You’ll spend longer on the claims than on the evidence.", p: .60, st: "open" },
      { id: "end", text: "You’ll reach the end of the page.", p: .40, st: "open" },
    ];
    let demoUsed = false, reachedClaims = false;
    const dwell = { claims: 0, evidence: 0 }, inView = {};
    function render() {
      list.innerHTML = R.map(r => `<li class="${r.st === "open" ? "" : r.st}"><span class="st"><i class="ph ${r.st === "hit" ? "ph-check" : r.st === "miss" ? "ph-x" : "ph-lock-simple"}" aria-hidden="true"></i></span><span>${r.text}</span><span class="p">p ${r.p.toFixed(2).slice(1)}</span></li>`).join("");
      const done = R.filter(r => r.st !== "open").length;
      const hits = R.filter(r => r.st === "hit").length;
      sum.textContent = done ? `This page predicted you: ${hits} of ${done} right` : "This page is predicting you";
      short.textContent = done ? `${hits} of ${done}` : `${R.length} locked`;
    }
    let wideT = 0;
    const widen = ms => { box.classList.add("wide"); clearTimeout(wideT); wideT = setTimeout(() => box.classList.remove("wide"), ms); };
    function resolve(id, hit) {
      const r = R.find(x => x.id === id); if (!r || r.st !== "open") return;
      r.st = hit ? "hit" : "miss"; render();
      box.classList.remove("flash"); void box.offsetWidth; box.classList.add("flash");
      widen(3200);
    }
    pill.addEventListener("click", () => { const open = bodyEl.hidden; bodyEl.hidden = !open; pill.setAttribute("aria-expanded", String(open)); });
    document.addEventListener("click", e => { if (!box.contains(e.target) && !bodyEl.hidden) { bodyEl.hidden = true; pill.setAttribute("aria-expanded", "false"); } });
    bus.addEventListener("demo", () => { demoUsed = true; if (!reachedClaims) resolve("demo", true); });
    $("#stage").addEventListener("pointerdown", () => { demoUsed = true; if (!reachedClaims) resolve("demo", true); });
    once($("#claims"), () => { reachedClaims = true; resolve("demo", demoUsed); }, { threshold: .2 });
    io([$("#claims"), $("#evidence")], e => { inView[e.target.id] = e.isIntersecting && e.intersectionRatio > .2; }, { threshold: [0, .2, .5] });
    setInterval(() => { if (document.hidden) return; ["claims", "evidence"].forEach(k => { if (inView[k]) dwell[k] += 1; }); }, 1000);
    once($("#who .foot") || $("#who"), () => {
      resolve("end", true);
      if (dwell.claims + dwell.evidence > 3) resolve("dwell", dwell.claims > dwell.evidence);
      const done = R.filter(r => r.st !== "open"), hits = done.filter(r => r.st === "hit").length;
      const brier = done.reduce((s, r) => s + Math.pow((r.st === "hit" ? 1 : 0) - r.p, 2), 0) / Math.max(1, done.length);
      const v = $("#verdict");
      $("#verdictText").textContent = `When you arrived, this page wrote ${R.length} predictions about you and locked them. ${done.length} could be checked against what you did here, and it got ${hits} right (Brier ${brier.toFixed(2)}). That is the whole proposal, on one reader in one visit: write it down first, then let what you actually do decide.`;
      v.hidden = false;
    }, { threshold: .1 });
    render();
    widen(4500);
  });
})();
