/* lossfunk.vyakti.ai. Red is the person, black is the machine.
   Every shape on the page is ten answers on a 1 to 5 scale, one per spoke, further out for stronger support.
   Each part runs on its own, so a fault in one never stops the others. */
(function () {
  "use strict";
  const D = window.DATA, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NS = "http://www.w3.org/2000/svg";
  const el = (t, a, p, txt) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (txt != null) e.textContent = txt; if (p) p.appendChild(e); return e; };
  const run = f => { try { f(); } catch (e) { console.error(e); } };
  const clamp = (v, a, b) => Math.max(a == null ? 0 : a, Math.min(b == null ? 1 : b, v));
  const mix = (a, b, k) => a + (b - a) * k, ease = t => 1 - Math.pow(1 - t, 3), soft = t => t * t * (3 - 2 * t);

  const LAB = [["Carbon", "tax"], ["Green", "spending"], ["Clean power", "by 2035"], ["Medicare", "for All"], ["Public", "option"], ["Path to", "citizenship"], ["Paid family", "leave"], ["Wealth", "tax"], ["More", "deportations"], ["Medicare", "vouchers"]];
  const SCALE = ["Strongly oppose", "Somewhat oppose", "Neither", "Somewhat support", "Strongly support"];
  const N = 10, COS = [], SIN = [];
  for (let i = 0; i < N; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / N; COS.push(Math.cos(a)); SIN.push(Math.sin(a)); }
  const rad = v => 0.16 + 0.84 * (v - 1) / 4;

  /* a closed smooth curve through ten points */
  function loop(p) {
    const T = 0.17; let d = "M" + p[0][0].toFixed(1) + " " + p[0][1].toFixed(1);
    for (let i = 0; i < N; i++) {
      const a = p[(i + N - 1) % N], b = p[i], c = p[(i + 1) % N], e = p[(i + 2) % N];
      d += "C" + [b[0] + (c[0] - a[0]) * T, b[1] + (c[1] - a[1]) * T, c[0] - (e[0] - b[0]) * T, c[1] - (e[1] - b[1]) * T, c[0], c[1]].map(n => n.toFixed(1)).join(" ");
    }
    return d + "Z";
  }
  const shape = (v, cx, cy, R) => loop(v.map((x, i) => [cx + COS[i] * R * rad(x), cy + SIN[i] * R * rad(x)]));

  /* numbers that chase a target like a damped spring. They start from wherever they are, so scrolling back
     half way through a move just turns it round. */
  function springs(keys, draw, response) {
    const w = 2 * Math.PI / (response || 0.75), S = {}, cur = {}; let raf = 0, last = 0;
    keys.forEach(k => { S[k] = { v: 0, to: 0, at: 0, next: 0 }; cur[k] = 0; });
    function tick(now) {
      const dt = Math.min(0.034, (now - last) / 1000); last = now; let busy = false;
      for (const k of keys) {
        const s = S[k]; if (now >= s.at) s.to = s.next; else busy = true;
        for (let j = 0; j < 4; j++) { const h = dt / 4; s.v += (-w * w * (cur[k] - s.to) - 2 * w * s.v) * h; cur[k] += s.v * h; }
        if (Math.abs(cur[k] - s.to) > 0.0006 || Math.abs(s.v) > 0.004) busy = true; else { cur[k] = s.to; s.v = 0; }
      }
      draw(cur); raf = busy ? requestAnimationFrame(tick) : 0;
    }
    return { cur, to(t, delay) {
      const now = performance.now(); keys.forEach(k => { if (k in t && S[k].next !== t[k]) { S[k].next = t[k]; S[k].at = now + ((delay && delay[k]) || 0); if (S[k].at <= now) S[k].to = t[k]; } });
      if (still) { keys.forEach(k => { cur[k] = S[k].to = S[k].next; S[k].v = 0; S[k].at = 0; }); return draw(cur); }
      if (!raf) { last = now; raf = requestAnimationFrame(tick); }
    } };
  }

  /* one large portrait: rings, spokes, labels, machine outlines, the person. It fills the box it is put in. */
  function portrait(svg, opt) {
    const labels = opt.labels || LAB, nAi = opt.ai, box = svg.parentNode; let W = 0, H = 0, R = 0, cx = 0, cy = 0, raf = 0, cur = opt.start, told = [];
    const gGrid = el("g", {}, svg), gAi = el("g", {}, svg), gMe = el("g", {}, svg), gPin = el("g", {}, svg);
    const ai = Array.from({ length: nAi }, () => el("path", { class: "g-ai" }, gAi)), me = el("path", { class: "g-me" }, gMe);
    function frame(s) { ai.forEach((p, i) => { p.style.display = s.ai[i] ? "" : "none"; if (s.ai[i]) p.setAttribute("d", shape(s.ai[i], cx, cy, R)); }); if (s.me) me.setAttribute("d", shape(s.me, cx, cy, R)); me.style.display = s.me ? "" : "none"; }
    function pins() { gPin.textContent = ""; if (!cur.me) return; told.forEach(i => el("circle", { class: "pin-dot", r: 6.5, cx: cx + COS[i] * R * rad(cur.me[i]), cy: cy + SIN[i] * R * rad(cur.me[i]) }, gPin)); $$("text", gGrid).forEach((t, i) => t.classList.toggle("on", told.includes(i))); }
    function lay() {
      const w = box.clientWidth, h = box.clientHeight; if (!w || !h || (w === W && h === H)) return; W = w; H = h;
      R = Math.max(64, Math.min((w - 180) / 2, (h - 84) / 2)); cx = w / 2; cy = h / 2; svg.setAttribute("viewBox", `0 0 ${w} ${h}`); gGrid.textContent = "";
      for (let k = 1; k <= 5; k++) el("circle", { class: "ring", cx, cy, r: R * rad(k) }, gGrid);
      for (let i = 0; i < N; i++) { el("line", { class: "spoke", x1: cx + COS[i] * R * rad(1), y1: cy + SIN[i] * R * rad(1), x2: cx + COS[i] * R, y2: cy + SIN[i] * R }, gGrid); spokeLabel(gGrid, labels[i], i, cx, cy, R, "lab"); }
      frame(cur); pins();
    }
    function to(next, ms, tl) {
      cancelAnimationFrame(raf); told = tl || []; const from = cur, t0 = performance.now(), m = (a, b, k) => b.map((x, i) => mix(a ? a[i] : 1, x, k));
      if (still || !ms) { cur = next; frame(cur); pins(); return; }
      const step = now => { const k = ease(Math.min(1, (now - t0) / ms)); cur = { ai: next.ai.map((v, i) => v && m(from.ai[i], v, k)), me: next.me ? m(from.me, next.me, k) : null }; frame(cur); pins(); if (k < 1) raf = requestAnimationFrame(step); else cur = next; };
      raf = requestAnimationFrame(step);
    }
    lay(); if ("ResizeObserver" in window) new ResizeObserver(lay).observe(box);
    return { to };
  }
  function spokeLabel(g, L, i, cx, cy, R, cls) {
    const x = cx + COS[i] * (R + 13), y = cy + SIN[i] * (R + 13), an = Math.abs(COS[i]) < 0.1 ? "middle" : COS[i] > 0 ? "start" : "end", up = SIN[i] < -0.9, dn = SIN[i] > 0.9;
    const t = el("text", { class: cls, x, "text-anchor": an }, g), y0 = up ? y - 15 * (L.length - 1) : dn ? y + 11 : y + 4 - 7.5 * (L.length - 1);
    L.forEach((s, k) => el("tspan", { x, y: y0 + k * 15 }, t, s)); return t;
  }

  /* how the page moves: things arrive once, pinned stories step, keys go one screen at a time */
  const onEnter = {}, onBeat = {};
  run(() => {
    const secs = $$(".deck > .slide"), rail = $("#rail"), stops = [];
    secs.forEach(s => {
      $$(".r", s).forEach((e, i) => e.style.setProperty("--i", i)); const n = s.classList.contains("pin") ? $$(".beat", s).length : 0;
      if (!n) stops.push(s); for (let i = 0; i < n; i++) { const p = document.createElement("i"); p.className = "stop"; p.dataset.i = i; p.style.top = i * 100 / n + "%"; s.appendChild(p); stops.push(p); }
      const a = document.createElement("a"); a.href = "#" + s.id; a.innerHTML = `<span>${s.dataset.name}</span>`; a.setAttribute("aria-label", s.dataset.name); rail.appendChild(a);
    });
    const links = $$("a", rail); let at = 0, goal = -1, timer = 0;
    const beat = (s, i) => { if (s.dataset.b === String(i)) return; s.dataset.b = i; $$(".beat", s).forEach((b, k) => { b.classList.toggle("on", k === i); b.classList.toggle("next", k > i); }); if (onBeat[s.id]) onBeat[s.id](i); document.dispatchEvent(new CustomEvent("vy:beat", { detail: { in: s.id, i: i + 1 } })); };
    $$(".pin").forEach(s => beat(s, 0));
    const seen = new IntersectionObserver(es => es.forEach(e => { if (!e.isIntersecting) return; const s = e.target; seen.unobserve(s); s.classList.add("in"); if (onEnter[s.id]) onEnter[s.id](); }), { rootMargin: "-30% 0px -30% 0px" });
    secs.forEach(s => seen.observe(s));
    const where = new IntersectionObserver(es => es.forEach(e => {
      if (!e.isIntersecting) return; const s = e.target.closest(".slide"); at = stops.indexOf(e.target); if (e.target !== s) beat(s, +e.target.dataset.i);
      links.forEach((l, k) => secs[k] === s ? l.setAttribute("aria-current", "true") : l.removeAttribute("aria-current"));
    }), { rootMargin: "-50% 0px -49% 0px" });
    stops.forEach(s => where.observe(s));
    const go = i => { i = clamp(i, 0, stops.length - 1); goal = i; clearTimeout(timer); timer = setTimeout(() => goal = -1, 900); stops[i].scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" }); };
    window.__step = d => go((goal < 0 ? at : goal) + d);
    document.addEventListener("keydown", e => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || $("dialog[open]") || innerWidth < 900 || innerHeight < 540) return; const t = e.target, typing = /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName), press = /^(BUTTON|A|SUMMARY)$/.test(t.tagName);
      if (typing) return; const d = { ArrowDown: 1, ArrowRight: 1, PageDown: 1, ArrowUp: -1, ArrowLeft: -1, PageUp: -1, " ": press ? 0 : e.shiftKey ? -1 : 1 }[e.key]; if (d) { e.preventDefault(); __step(d); }
    });
    $$("[data-open]").forEach(b => b.addEventListener("click", () => { const d = $("#" + b.dataset.open); d.showModal(); d.scrollTop = 0; }));
    $$("dialog").forEach(d => d.addEventListener("click", e => { if (e.target === d) d.close(); }));
  });

  /* a filled shape on a canvas, part way (t) from the person to the machine */
  const RED = [214, 60, 38], INK = [14, 16, 15], px = new Float32Array(N), py = new Float32Array(N);
  function blob(c, H, A, i, X, Y, R, t) {
    for (let j = 0; j < N; j++) { const v = H[i * N + j] + (A[i * N + j] - H[i * N + j]) * t, q = R * rad(v); px[j] = X + COS[j] * q; py[j] = Y + SIN[j] * q; }
    c.beginPath(); c.moveTo(px[0], py[0]);
    for (let j = 0; j < N; j++) { const a = (j + 9) % N, k = (j + 1) % N, e = (j + 2) % N, T = 0.17; c.bezierCurveTo(px[j] + (px[k] - px[a]) * T, py[j] + (py[k] - py[a]) * T, px[k] - (px[e] - px[j]) * T, py[k] - (py[e] - py[j]) * T, px[k], py[k]); }
    c.fillStyle = `rgb(${RED.map((z, m) => Math.round(z + (INK[m] - z) * t)).join(",")})`; c.fill();
  }
  const W0 = D.wall, WH = Float32Array.from(W0.h, Number), WA = Float32Array.from(W0.a, Number);

  /* 1 sixty-four people, evenly spaced through the 2,050. The pointer uncovers the person under the machine's version. */
  run(() => {
    const cv = $("#faces"), c = cv.getContext("2d"), G = 8, M = G * G, who = Array.from({ length: M }, (_, k) => Math.floor((k + 0.5) * W0.n / M)), t = new Float32Array(M), v = new Float32Array(M);
    /* the data is sorted by GPT-4.1's answers, so people it drew alike sit side by side */
    const order = who; let w = 0, dpr = 1, ai = 0, t0 = 0, mx = -99, my = -99, raf = 0, last = 0, touched = false;
    function paint() { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, w); const s = w / G; for (let k = 0; k < M; k++) blob(c, WH, WA, order[k], (k % G + 0.5) * s, ((k / G | 0) + 0.5) * s, s * 0.45, clamp(t[k])); }
    function tick(now) {
      const dt = Math.min(0.034, (now - last) / 1000), s = w / G; last = now; let busy = false;
      for (let k = 0; k < M; k++) {
        const col = k % G, row = k / G | 0; let g = now - t0 > (col + row) * 46 ? ai : 1 - ai; if (now - t0 <= (col + row) * 46) busy = true;
        if (g && mx > -9) { const d = Math.hypot((col + 0.5) * s - mx, (row + 0.5) * s - my) / s; g = soft(clamp((d - 0.75) / 1.1)); }
        const w0 = 11; v[k] += (-w0 * w0 * (t[k] - g) - 2 * w0 * v[k]) * dt; t[k] += v[k] * dt; if (Math.abs(t[k] - g) > 0.002 || Math.abs(v[k]) > 0.01) busy = true; else { t[k] = g; v[k] = 0; }
      }
      paint(); raf = busy ? requestAnimationFrame(tick) : 0;
    }
    const wake = () => { if (still) { for (let k = 0; k < M; k++) t[k] = ai; return paint(); } if (!raf) { last = performance.now(); raf = requestAnimationFrame(tick); } };
    const cap = $("#facesCap");
    function flip(to) { ai = to; t0 = performance.now(); $("#fMe").setAttribute("aria-pressed", String(!to)); $("#fAi").setAttribute("aria-pressed", String(!!to)); cap.textContent = to ? "The same people, guessed by GPT-4.1. 31 shapes, not 64." : "64 real people, each drawn from ten answers. All different."; wake(); }
    $("#fMe").addEventListener("click", () => { touched = true; flip(0); }); $("#fAi").addEventListener("click", () => { touched = true; flip(1); });
    cv.addEventListener("pointermove", e => { if (e.pointerType !== "mouse" || !ai) return; const b = cv.getBoundingClientRect(); mx = e.clientX - b.left; my = e.clientY - b.top; wake(); });
    cv.addEventListener("pointerleave", () => { mx = -99; wake(); });
    const size = () => { const n = cv.clientWidth; if (!n || n === w) return; w = n; dpr = Math.min(devicePixelRatio || 1, 2.5); cv.width = cv.height = Math.round(w * dpr); paint(); };
    size(); if ("ResizeObserver" in window) new ResizeObserver(size).observe(cv);
    setTimeout(() => { if (!touched) flip(1); }, 2100);
  });

  /* 2 one man: one question, then ten, then the ten lines fold into a circle and become his shape */
  run(() => {
    const svg = $("#man"), show = $("#show"), form = $("#form"), picks = $("#picks"), P = D.people[0], Q = 3; let W = 0, H = 0, you = 0;
    const ROW = LAB.map(l => l.join(" ")), g = c => el("g", {}, svg), gRing = g(), gAx = g(), gGap = g(), gOut = g(), gDot = g(), gTxt = g(), gRow = g(), gLab = g();
    const rings = [1, 2, 3, 4, 5].map(() => el("circle", { class: "ring" }, gRing)), ax = LAB.map(() => el("line", { class: "ax" }, gAx)), gap = LAB.map(() => el("line", { class: "gap" }, gGap));
    const outs = P.ai.map(() => el("path", { class: "g-ai" }, gOut)), outMe = el("path", { class: "g-me" }, gOut);
    const ticks = SCALE.map(() => el("circle", { class: "tick", r: 6 }, gDot)), dots = P.ai.map(() => LAB.map(() => el("circle", { class: "dot-ai" }, gDot))), him = LAB.map(() => el("circle", { class: "dot-me" }, gDot));
    const tl = SCALE.map(() => el("text", { class: "t sc", "text-anchor": "middle" }, gTxt)), tAi = el("text", { class: "t b sc", "text-anchor": "middle" }, gTxt, "Four AIs"), tMe = el("text", { class: "t m sc", "text-anchor": "middle" }, gTxt, "Him");
    const names = ROW.map(s => el("text", { class: "t", "text-anchor": "end" }, gRow, s)), eL = el("text", { class: "t" }, gRow, "Oppose"), eR = el("text", { class: "t", "text-anchor": "end" }, gRow, "Support");
    const at = LAB.map((_, i) => P.ai.map((a, k) => P.ai.slice(0, k).filter(b => b[i] === a[i]).length)), avg = LAB.map((_, i) => P.ai.reduce((s, a) => s + a[i], 0) / 4);
    const S = springs(["rows", "fold", "a0", "a1", "a2", "a3", "me", "out"], draw, 0.8); let geo = null;
    function lay() {
      const w = show.clientWidth, h = show.clientHeight; if (!w || !h || (w === W && h === H)) return; W = w; H = h; svg.setAttribute("viewBox", `0 0 ${w} ${h}`);
      const small = w < 520, m = Math.max(34, w * 0.08), sy = h * (small ? 0.72 : 0.64), lw = small ? 142 : 176, top = small ? 30 : 44, gp = (h - top - 16) / 9.4, R = Math.max(64, Math.min((w - 180) / 2, (h - 84) / 2)), cx = w / 2, cy = h / 2;
      svg.classList.toggle("roomy", !small); geo = { small, z: small ? 1 : 1.35, solo: [m, sy, w - m, sy], row: i => [lw, top + i * gp + 6, w - 18, top + i * gp + 6], rad: i => [cx + COS[i] * R * rad(1), cy + SIN[i] * R * rad(1), cx + COS[i] * R, cy + SIN[i] * R], cx, cy, R };
      rings.forEach((r, k) => { r.setAttribute("cx", cx); r.setAttribute("cy", cy); r.setAttribute("r", R * rad(k + 1)); });
      gLab.textContent = ""; LAB.forEach((l, i) => spokeLabel(gLab, l, i, cx, cy, R, "lab"));
      const step = (w - 2 * m) / 4; tl.forEach((t, k) => { t.textContent = ""; const x = m + step * k; (SCALE[k] === "Neither" ? ["Neither"] : SCALE[k].split(" ")).forEach((s, j) => el("tspan", { x, y: sy + (small ? 32 : 38) + j * (small ? 16 : 19) }, t, s)); el("tspan", { x, y: sy + (small ? 34 : 40) + (k === 2 ? 1 : 2) * (small ? 16 : 19), class: "yours" }, t, ""); });
      names.forEach((t, i) => { const r = geo.row(i); t.setAttribute("x", r[0] - 16); t.setAttribute("y", r[1] + 4.5); }); eL.setAttribute("x", lw); eR.setAttribute("x", w - 18); eL.setAttribute("y", small ? 14 : 22); eR.setAttribute("y", small ? 14 : 22);
      $$("button", picks).forEach((b, k) => { b.style.left = m + step * k + "px"; b.style.top = sy - 40 + "px"; b.style.width = step - 4 + "px"; }); mark(); draw(S.cur);
    }
    function mark() { ticks.forEach((t, k) => t.classList.toggle("you", you === k + 1)); tl.forEach((t, k) => { t.classList.toggle("b", you === k + 1); const y = $(".yours", t); if (y) y.textContent = you === k + 1 ? "your guess" : ""; }); }
    const set = (e, o) => { for (const k in o) e.setAttribute(k, typeof o[k] === "number" ? o[k].toFixed(2) : o[k]); };
    function draw(s) {
      if (!geo) return; const pts = P.ai.map(() => []), mp = [], solo = 1 - clamp(s.rows * 2.2), rest = clamp(s.rows), circ = clamp((s.fold - 0.6) / 0.4);
      for (let i = 0; i < N; i++) {
        const rp = soft(clamp(s.rows * 1.5 - Math.abs(i - Q) * 0.07)), fp = soft(clamp(s.fold * 1.32 - i * 0.032)), a = geo.solo, b = geo.row(i), c = geo.rad(i), L = a.map((v, k) => mix(mix(v, b[k], rp), c[k], fp)), here = i === Q ? 1 : rp;
        const X = v => mix(L[0], L[2], (v - 1) / 4), Y = v => mix(L[1], L[3], (v - 1) / 4);
        set(ax[i], { x1: L[0], y1: L[1], x2: L[2], y2: L[3], opacity: here });
        const ga = avg[i], gb = mix(ga, P.h[i], clamp(s.me)); set(gap[i], { x1: X(ga), y1: Y(ga), x2: X(gb), y2: Y(gb), opacity: here * clamp(s.me) * (1 - clamp(s.fold * 2)) * (i === Q ? mix(0.9, 0.4, rest) : 0.4) });
        P.ai.forEach((p, k) => {
          const inn = clamp(i === Q ? s["a" + k] : 1), up = at[i][k] * mix(20 * geo.z, 0, clamp(s.rows * 1.6)), x = X(p[i]), y = Y(p[i]) - up - (1 - inn) * 70; pts[k].push([X(p[i]), Y(p[i])]);
          set(dots[k][i], { cx: x, cy: y, r: mix(mix(8.5 * geo.z, 5.5, rest), 2.4, fp), opacity: here * clamp(inn * 1.5) });
        });
        const mi = clamp(i === Q ? s.me : 1); mp.push([X(P.h[i]), Y(P.h[i])]); set(him[i], { cx: X(P.h[i]), cy: Y(P.h[i]), r: mix(mix(13 * geo.z, 7.5, rest), 4, fp) * mix(0.6, 1, mi), opacity: here * mi });
        names[i].setAttribute("opacity", (here * rest * (1 - clamp(s.fold * 2.6))).toFixed(2));
      }
      ticks.forEach((t, k) => set(t, { cx: mix(geo.solo[0], geo.solo[2], k / 4), cy: geo.solo[1], opacity: solo })); tl.forEach(t => t.setAttribute("opacity", solo.toFixed(2)));
      const qx = v => mix(geo.solo[0], geo.solo[2], (v - 1) / 4); set(tAi, { x: qx(avg[Q]), y: geo.solo[1] - 40 * geo.z, opacity: solo * clamp(s.a3) }); set(tMe, { x: qx(P.h[Q]), y: geo.solo[1] - 24 * geo.z, opacity: solo * clamp(s.me) });
      const eo = rest * (1 - clamp(s.fold * 2.6)); eL.setAttribute("opacity", eo.toFixed(2)); eR.setAttribute("opacity", eo.toFixed(2)); gRing.setAttribute("opacity", circ.toFixed(2)); gLab.setAttribute("opacity", circ.toFixed(2));
      const o = clamp(s.out); gOut.setAttribute("opacity", o.toFixed(2)); if (o > 0.001) { outs.forEach((p, k) => p.setAttribute("d", loop(pts[k]))); outMe.setAttribute("d", loop(mp)); }
    }
    picks.innerHTML = SCALE.map((s, k) => `<button type="button" aria-label="${s}"></button>`).join("");
    $$("button", picks).forEach((b, k) => {
      b.addEventListener("pointerenter", () => ticks[k].classList.add("hov")); b.addEventListener("pointerleave", () => ticks[k].classList.remove("hov"));
      b.addEventListener("click", () => { you = k + 1; mark(); $("#youA").textContent = you < 3 ? " So did you." : ""; $("#youB").textContent = you > 3 ? " You read him better than they did." : ""; setTimeout(() => window.__step(1), 380); });
    });
    onBeat.him = i => {
      form.classList.toggle("off", i > 2); picks.hidden = i > 0; const ai = i > 0 ? 1 : 0;
      S.to({ a0: ai, a1: ai, a2: ai, a3: ai, me: i > 1 ? 1 : 0, rows: i > 2 ? 1 : 0, fold: i > 3 ? 1 : 0, out: i > 3 ? 1 : 0 }, i === 1 ? { a0: 250, a1: 370, a2: 490, a3: 610 } : i === 4 ? { out: 560 } : i === 2 ? { me: 220 } : null);
    };
    lay(); if ("ResizeObserver" in window) new ResizeObserver(lay).observe(show); onBeat.him(+$("#him").dataset.b || 0);
  });

  /* 3 the crowd */
  run(() => {
    const n = W0.n, cv = $("#wall"), cx = cv.getContext("2d"), field = $("#field"), peek = $("#peek"), seen = {};
    const key = (s, i) => s.slice(i * N, i * N + N); for (let i = 0; i < n; i++) { const k = key(W0.a, i); seen[k] = (seen[k] || 0) + 1; }
    const cut = Object.values(seen).sort((a, b) => b - a)[19], top = Uint8Array.from({ length: n }, (_, i) => seen[key(W0.a, i)] >= cut ? 1 : 0);
    let cols = 0, cell = 0, w = 0, h = 0, fw = 0, fh = 0, dpr = 1, k = 0, dim = 0, raf = 0, hot = -1;
    function size() {
      const a = field.clientWidth, b = field.clientHeight; if (!a || !b || (a === fw && b === fh)) return; fw = a; fh = b; dpr = Math.min(devicePixelRatio || 1, 2.5);
      cols = Math.max(10, Math.floor(Math.sqrt(n * a / b))); while (Math.ceil(n / cols) * a / cols > b) cols++; cell = a / cols; w = a; h = Math.ceil(n / cols) * cell;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.width = w + "px"; cv.style.height = h + "px"; paint();
    }
    function paint() {
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, w, h); const R = cell * 0.485, rows = Math.ceil(n / cols);
      for (let i = 0; i < n; i++) {
        const c = i % cols, r = (i / cols) | 0, wave = (c / cols + r / rows) * 0.35, t = ease(clamp((k - wave) / 0.3)); cx.globalAlpha = (top[i] ? 1 : 1 - 0.84 * dim) * (hot < 0 || hot === i ? 1 : 0.32);
        blob(cx, WH, WA, i, (c + 0.5) * cell, (r + 0.5) * cell, R, t);
      }
      cx.globalAlpha = 1;
    }
    onBeat.crowd = i => {
      off(); const k0 = k, d0 = dim, k1 = i > 0 ? 1 : 0, d1 = i > 1 ? 1 : 0; cancelAnimationFrame(raf); if (still) { k = k1; dim = d1; return paint(); } if (k0 === k1 && d0 === d1) return;
      const t0 = performance.now(), ms = k0 === k1 ? 600 : 1500, step = now => { const u = Math.min(1, (now - t0) / ms); k = mix(k0, k1, u); dim = mix(d0, d1, ease(u)); paint(); if (u < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step);
    };
    function hover(ev) {
      const b = cv.getBoundingClientRect(), x = ev.clientX - b.left, y = ev.clientY - b.top, i = ((y / cell) | 0) * cols + ((x / cell) | 0); if (i === hot || i < 0 || i >= n || x < 0 || y < 0) return;
      hot = i; paint(); const same = seen[key(W0.a, i)], me = Array.from(key(W0.h, i), Number), ai = Array.from(key(W0.a, i), Number);
      peek.innerHTML = `<svg viewBox="0 0 174 136" aria-hidden="true"><path class="g-ai" d="${shape(ai, 87, 68, 64)}"/><path class="g-me" d="${shape(me, 87, 68, 64)}"/></svg>${same > 1 ? `GPT-4.1 drew this same black shape for ${same} people.` : "The only person GPT-4.1 drew this way."}`;
      peek.hidden = false; const pw = 200, ph = peek.offsetHeight; peek.style.left = clamp(x + (x > w / 2 ? -pw - 18 : 18), 0, w - pw) + "px"; peek.style.top = clamp(y - ph / 2, 0, Math.max(0, h - ph)) + "px";
    }
    function off() { if (hot >= 0) { hot = -1; paint(); } peek.hidden = true; }
    cv.addEventListener("pointermove", e => { if (e.pointerType === "mouse") hover(e); }); cv.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") off(); });
    cv.addEventListener("click", hover); document.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse" && e.target !== cv) off(); });
    size(); if ("ResizeObserver" in window) new ResizeObserver(size).observe(field); onBeat.crowd(+$("#crowd").dataset.b || 0);
  });

  /* 6 eight models, eighty questions */
  run(() => {
    const J = D.jury, m = $("#matrix"), a = J.uw, c = J.ua, b = J.rows[0].length - a - c;
    m.style.setProperty("--a", a); m.style.setProperty("--b", b); m.style.setProperty("--c", c);
    const cells = s => { let o = ""; [...s].forEach((ch, i) => { if (i === a || i === a + b) o += `<i class="gap"></i>`; o += `<i class="${ch === "1" ? "w" : ch === "0" ? "x" : ""}" style="--c0:${i}"></i>`; }); return o; };
    m.innerHTML = J.models.map((name, i) => `<div class="m-row"><span>${name}</span><div class="cells">${cells(J.rows[i])}</div></div>`).join("") +
      `<div class="m-row m-foot"><span></span><div class="cells"><span class="f-me" style="grid-column:span ${a}">All sure, and right: ${a}</span><i class="gap"></i><span class="f-mid" style="grid-column:span ${b}">Split or unsure: ${b}</span><i class="gap"></i><span class="f-ai" style="grid-column:span ${c}"><b>All sure,<br>and wrong: ${c}</b></span></div></div>`;
  });

  /* 7 tell it three things */
  run(() => {
    const p = D.people[0], g = portrait($("#tellGlyph"), { ai: 1, start: { ai: [p.lab], me: p.h } }), t = $("#told"), n = $("#missN"), says = { 0: "a carbon tax", 5: "a path to citizenship", 6: "paid family leave" }; let timers = [], raf = 0;
    const rest = LAB.map((_, i) => i).filter(i => !p.told.includes(i)), off = v => rest.reduce((s, i) => s + Math.abs(v[i] - p.h[i]), 0) / rest.length, A = off(p.lab), B = off(p.note);
    t.innerHTML = p.told.map(i => `<li>“I ${SCALE[p.h[i] - 1].toLowerCase()} ${says[i]}.”</li>`).join(""); const li = $$("li", t); n.textContent = A.toFixed(1);
    const count = (x, y, ms) => { cancelAnimationFrame(raf); if (still) { n.textContent = y.toFixed(1); return; } const t0 = performance.now(), f = now => { const k = ease(Math.min(1, (now - t0) / ms)); n.textContent = mix(x, y, k).toFixed(1); if (k < 1) raf = requestAnimationFrame(f); }; raf = requestAnimationFrame(f); };
    function play(wait) {
      timers.forEach(clearTimeout); timers = []; li.forEach(l => l.classList.remove("on")); g.to({ ai: [p.lab], me: p.h }, 350); cancelAnimationFrame(raf); n.textContent = A.toFixed(1);
      if (still) { li.forEach(l => l.classList.add("on")); g.to({ ai: [p.note], me: p.h }, 0, p.told); n.textContent = B.toFixed(1); return; }
      p.told.forEach((_, k) => timers.push(setTimeout(() => { li[k].classList.add("on"); g.to({ ai: [p.lab], me: p.h }, 1, p.told.slice(0, k + 1)); }, wait + k * 480)));
      timers.push(setTimeout(() => { g.to({ ai: [p.note], me: p.h }, 1300, p.told); count(A, B, 1300); }, wait + 3 * 480 + 200));
    }
    onEnter.words = () => play(900); $("#again").addEventListener("click", () => play(420));
  });

  /* 8 with the person's own answers, and with a stranger's */
  run(() => {
    const A = D.arms, max = 0.78, x = v => (v / max * 100).toFixed(1) + "%", box = $("#dots"), f = v => v.toFixed(2).replace(/^0/, "");
    const rows = [["opus", "Claude Opus 5.6"], ["sonnet", "Claude Sonnet 5.6"], ["gemma", "Gemma 4 E4B"], ["qwen", "Qwen3.5 4B"]]; box.style.setProperty("--self", x(A.self.r));
    box.innerHTML = `<ul class="key"><li><i class="o"></i>Label only</li><li><i class="k-me"></i>With three of their answers</li><li><i class="dm"></i>With a stranger’s</li></ul>` + rows.map(([k, name]) => {
      const l = A[k + " label"], r = A[k + " rand"], s = A[k + " swap"];
      return `<div class="d-row"><span>${name}</span><div class="d-plot" role="img" aria-label="${name}, ${r.n} people: label only ${f(l.r)}, three of their answers ${f(r.r)}, a stranger’s three ${f(s.r)}"><i class="d-m str" style="left:${x(s.r)}" title="A stranger’s three: ${f(s.r)}, range ${f(s.lo)} to ${f(s.hi)}"></i><b class="d-v s" style="left:${x(s.r)}">${f(s.r)}</b>` +
        `<i class="d-line" style="left:${x(l.r)};width:${x(r.r - l.r)}"></i><i class="d-m" style="left:${x(l.r)}" title="Label only: ${f(l.r)}, range ${f(l.lo)} to ${f(l.hi)}"></i><i class="d-m own" style="left:${x(r.r)}" title="Three answers: ${f(r.r)}, range ${f(r.lo)} to ${f(r.hi)}"></i><b class="d-v" style="left:${x(r.r)}">${f(r.r)}</b></div></div>`;
    }).join("") + `<div class="d-axis"><span>Match with<br>the person</span><div><em style="left:0;transform:none">0 is chance</em><em class="s" style="left:${x(A.self.r)}">${f(A.self.r)}, themselves<br>two weeks later</em></div></div>`;
  });

  /* 11 try it on yourself. Nothing here is sent, stored or recorded. */
  run(() => {
    const box = $("#self"), S = [["I would take less pay for work that interests me more.", ["Less pay,", "better work"]], ["When my gut and the data disagree, I usually go with my gut.", ["Gut over", "data"]], ["I change my mind easily once someone shows me I’m wrong.", ["Changes", "mind"]], ["Luck explains most of what has gone well for me.", ["Mostly", "luck"]], ["I would move to another country for the right work.", ["Would", "move"]], ["I need a plan before I start something.", ["Needs", "a plan"]], ["I would tell a friend a hard truth even if it cost me the friendship.", ["Hard", "truths"]], ["Most traditions I grew up with are worth keeping.", ["Keeps", "traditions"]], ["I find it hard to say no to people.", ["Can’t", "say no"]], ["Ten years from now, AI will have left most people better off.", ["AI helps", "most"]]];
    const AG = ["strongly disagree", "disagree", "neither agree nor disagree", "agree", "strongly agree"], AB = ["Strongly disagree", "Disagree", "Neither", "Agree", "Strongly agree"], me = Array(N).fill(0), ais = [null, null]; let q = 0;
    const g = portrait($("#selfGlyph"), { ai: 2, labels: S.map(s => s[1]), start: { ai: [null, null], me: Array(N).fill(1) } });
    const prompt = "Use everything you know about me: our past chats, your memory, anything I’ve told you. Guess how I would answer these ten statements about myself. If you know very little about me, guess anyway.\n\nScale: 1 strongly disagree, 2 disagree, 3 neither, 4 agree, 5 strongly agree.\n\n" + S.map((s, i) => `${i + 1}. ${s[0]}`).join("\n") + "\n\nReply with only the ten numbers, in order, separated by spaces.";
    const draw = ms => g.to({ ai: [ais[0], ais[1]], me: me.map(v => v || 1) }, ms, me.map((v, i) => v ? i : -1).filter(i => i >= 0));
    box.innerHTML = `<div id="part1"><p class="st-n"><span id="stN"></span><button type="button" id="stB" hidden><i class="ph ph-arrow-left" aria-hidden="true"></i>Back</button></p><p class="st-q" id="stQ" aria-live="polite"></p><div class="ans" role="group" aria-label="Your answer">${AB.map((a, i) => `<button type="button" data-v="${i + 1}">${a}</button>`).join("")}</div></div>
      <div id="part2" hidden><p class="verdict" id="selfV" aria-live="polite"></p><div class="cta"><button class="btn solid" type="button" id="copyP">Copy the prompt</button><button class="btn" type="button" id="redo">Change my answers</button></div>
      <div class="pasters"><label>First AI’s numbers<input type="text" inputmode="numeric" autocomplete="off" data-i="0"><small aria-live="polite"></small></label><label>Second AI’s numbers<input type="text" inputmode="numeric" autocomplete="off" data-i="1"><small aria-live="polite"></small></label></div>
      <div class="cta"><button class="btn" type="button" id="copyN">Copy your answers as a note for any AI</button></div></div>`;
    const Q = $("#stQ"), an = $$(".ans button", box);
    function ask(i) { q = i; $("#stN").textContent = `${i + 1} of ${N}`; $("#stB").hidden = !i; an.forEach(b => b.classList.toggle("was", me[i] === +b.dataset.v)); Q.classList.add("sw"); Q.textContent = S[i][0]; void Q.offsetWidth; Q.classList.remove("sw"); }
    function part(two) { $("#part1").hidden = two; $("#part2").hidden = !two; if (two) say(); }
    an.forEach(b => b.addEventListener("click", () => { me[q] = +b.dataset.v; draw(520); const next = me.indexOf(0); if (next < 0) return setTimeout(() => part(true), still ? 0 : 420); setTimeout(() => ask(q + 1 < N && me[q + 1] === 0 ? q + 1 : next), still ? 0 : 160); }));
    $("#stB").addEventListener("click", () => ask(Math.max(0, q - 1))); $("#redo").addEventListener("click", () => { me.fill(0); draw(400); part(false); ask(0); });
    const parse = t => { const run10 = t.match(/(?:[1-5](?:\s*[,;|]\s*|\s+)){9}[1-5](?!\d)/); if (run10) return run10[0].match(/[1-5]/g).map(Number); const o = []; t.split(/\n|(?<=\d)\s+(?=\d{1,2}\s*[.):])/).forEach(l => { const m = l.match(/^\s*(\d{1,2})\s*[.):]\s*([1-5])\b/); if (m && +m[1] >= 1 && +m[1] <= 10) o[m[1] - 1] = +m[2]; }); if (o.filter(Boolean).length === 10) return o; const s = t.replace(/\D/g, ""); return /^[1-5]{10}$/.test(s) ? [...s].map(Number) : null; };
    const dist = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / N;
    const copy = (btn, text) => { const old = btn.textContent, done = ok => { btn.textContent = ok ? "Copied" : "Copying is blocked here"; setTimeout(() => btn.textContent = old, 1800); }; const fall = () => { const t = document.createElement("textarea"); t.value = text; t.style.cssText = "position:fixed;opacity:0"; box.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (e) {} t.remove(); done(ok); }; navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(text).then(() => done(true), fall) : fall(); };
    function say() {
      const got = ais.filter(Boolean), f = v => v.toFixed(1); if (!got.length) { $("#selfV").textContent = "That’s your shape. Now paste this into an AI that knows you, and bring back its ten numbers. A second one, from another company, makes it interesting."; return; }
      const a = dist(got[0], me); let t; if (got.length === 1) t = `Your AI was ${f(a)} points away from you on a typical answer. Try one from another company to see if they share a picture.`;
      else { const b = dist(got[1], me), c = dist(got[0], got[1]); t = `The two AIs are ${f(c)} points apart on a typical answer. You are ${f(a)} from the first and ${f(b)} from the second. ` + (c < Math.min(a, b) ? "They agree with each other more than either agrees with you." : "At least one is closer to you than to its rival. It may really know you."); }
      $("#selfV").textContent = t + " It’s one person and ten questions, so a demonstration, not a measurement.";
    }
    box.addEventListener("input", e => { if (e.target.type !== "text") return; const i = +e.target.dataset.i, v = e.target.value, p = parse(v), msg = e.target.nextElementSibling; ais[i] = p; msg.textContent = !v || p || v.replace(/\D/g, "").length < 10 ? "" : "I need ten numbers from 1 to 5."; draw(700); say(); });
    box.addEventListener("focusout", e => { if (e.target.type === "text" && e.target.value && !ais[+e.target.dataset.i]) e.target.nextElementSibling.textContent = "I need ten numbers from 1 to 5."; });
    $("#copyP").addEventListener("click", e => copy(e.currentTarget, prompt));
    $("#copyN").addEventListener("click", e => copy(e.currentTarget, "A few things I’ve said about myself, so you don’t have to guess:\n" + S.map((s, i) => `- “${s[0]}” I ${AG[me[i] - 1]}.`).join("\n")));
    ask(0);
  });
})();
