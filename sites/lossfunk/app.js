/* lossfunk.vyakti.ai. Red is the person, black is the machine.
   Every shape on the page is ten answers on a 1 to 5 scale, one per spoke, further out for stronger support.
   Each part runs on its own, so a fault in one never stops the others. */
(function () {
  "use strict";
  const D = window.DATA, $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
  const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const NS = "http://www.w3.org/2000/svg";
  const el = (t, a, p) => { const e = document.createElementNS(NS, t); for (const k in a) e.setAttribute(k, a[k]); if (p) p.appendChild(e); return e; };
  const run = f => { try { f(); } catch (e) { console.error(e); } };
  const ease = t => 1 - Math.pow(1 - t, 3);
  const once = (node, f, amount) => {
    if (!("IntersectionObserver" in window)) return f();
    const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { o.disconnect(); f(); } }), { threshold: amount || 0.35 }); o.observe(node);
  };

  const LAB = [["Carbon", "tax"], ["Green", "spending"], ["Clean power", "by 2035"], ["Medicare", "for All"], ["Public", "option"], ["Path to", "citizenship"], ["Paid family", "leave"], ["Wealth", "tax"], ["More", "deportations"], ["Medicare", "vouchers"]];
  const SCALE = ["Strongly oppose", "Somewhat oppose", "Neither", "Somewhat support", "Strongly support"];
  const N = 10, COS = [], SIN = [];
  for (let i = 0; i < N; i++) { const a = -Math.PI / 2 + i * 2 * Math.PI / N; COS.push(Math.cos(a)); SIN.push(Math.sin(a)); }
  const rad = v => 0.16 + 0.84 * (v - 1) / 4;

  /* a closed smooth curve through ten points */
  function shape(v, cx, cy, R) {
    const p = v.map((x, i) => [cx + COS[i] * R * rad(x), cy + SIN[i] * R * rad(x)]), T = 0.17;
    let d = "M" + p[0][0].toFixed(1) + " " + p[0][1].toFixed(1);
    for (let i = 0; i < N; i++) {
      const a = p[(i + N - 1) % N], b = p[i], c = p[(i + 1) % N], e = p[(i + 2) % N];
      d += "C" + [b[0] + (c[0] - a[0]) * T, b[1] + (c[1] - a[1]) * T, c[0] - (e[0] - b[0]) * T, c[1] - (e[1] - b[1]) * T, c[0], c[1]].map(n => n.toFixed(1)).join(" ");
    }
    return d + "Z";
  }

  /* one large portrait: rings, spokes, labels, machine outlines, the person */
  function portrait(svg, opt) {
    const labels = opt.labels || LAB, nAi = opt.ai; let W = 0, R = 0, cx = 0, cy = 0, raf = 0;
    let cur = opt.start, told = [];
    const gGrid = el("g", {}, svg), gAi = el("g", {}, svg), gMe = el("g", {}, svg), gPin = el("g", {}, svg);
    const ai = Array.from({ length: nAi }, () => el("path", { class: "g-ai" }, gAi)), me = el("path", { class: "g-me" }, gMe);
    function frame(s) { ai.forEach((p, i) => { p.style.display = s.ai[i] ? "" : "none"; if (s.ai[i]) p.setAttribute("d", shape(s.ai[i], cx, cy, R)); }); if (s.me) me.setAttribute("d", shape(s.me, cx, cy, R)); me.style.display = s.me ? "" : "none"; }
    function pins() { gPin.textContent = ""; if (!cur.me) return; told.forEach(i => el("circle", { class: "pin", r: 6.5, cx: cx + COS[i] * R * rad(cur.me[i]), cy: cy + SIN[i] * R * rad(cur.me[i]) }, gPin)); $$("text", gGrid).forEach((t, i) => t.classList.toggle("on", told.includes(i))); }
    function lay() {
      const w = svg.clientWidth || svg.parentNode.clientWidth; if (!w || w === W) return; W = w;
      R = Math.max(70, Math.min((w - 176) / 2, opt.max || 186)); cx = w / 2; cy = R + 44; const H = 2 * R + 88;
      svg.setAttribute("viewBox", `0 0 ${w} ${H}`); svg.setAttribute("height", H); svg.style.height = H + "px"; gGrid.textContent = "";
      for (let k = 1; k <= 5; k++) el("circle", { class: "ring", cx, cy, r: R * rad(k) }, gGrid);
      for (let i = 0; i < N; i++) {
        el("line", { class: "spoke", x1: cx + COS[i] * R * rad(1), y1: cy + SIN[i] * R * rad(1), x2: cx + COS[i] * R, y2: cy + SIN[i] * R }, gGrid);
        const x = cx + COS[i] * (R + 13), y = cy + SIN[i] * (R + 13), an = Math.abs(COS[i]) < 0.1 ? "middle" : COS[i] > 0 ? "start" : "end", L = labels[i];
        const t = el("text", { class: "lab", x, "text-anchor": an }, gGrid), up = SIN[i] < -0.9, dn = SIN[i] > 0.9;
        const y0 = up ? y - 15 * (L.length - 1) : dn ? y + 11 : y + 4 - 7.5 * (L.length - 1);
        L.forEach((s, k) => { const u = el("tspan", { x, y: y0 + k * 15 }, t); u.textContent = s; });
      }
      frame(cur); pins();
    }
    function to(next, ms, tl) {
      cancelAnimationFrame(raf); told = tl || []; const from = cur, t0 = performance.now(); const mix = (a, b, k) => b.map((x, i) => (a ? a[i] : 1) + (x - (a ? a[i] : 1)) * k);
      if (still || !ms) { cur = next; frame(cur); pins(); return; }
      gPin.textContent = "";
      const step = now => { const k = ease(Math.min(1, (now - t0) / ms)); cur = { ai: next.ai.map((v, i) => mix(from.ai[i], v, k)), me: next.me ? mix(from.me, next.me, k) : null }; frame(cur); if (k < 1) raf = requestAnimationFrame(step); else { cur = next; pins(); } };
      raf = requestAnimationFrame(step);
    }
    lay(); if ("ResizeObserver" in window) new ResizeObserver(lay).observe(svg.parentNode);
    return { to, get state() { return cur; } };
  }

  const faith = p => /particular/.test(p.rel) ? "no religion in particular" : p.rel === "Atheist" ? "atheist" : p.rel === "Roman Catholic" ? "Catholic" : p.rel;
  const party = p => p.party === "Independent" ? "independent" : p.party;
  const age = p => p.age === "over 65" ? "65 or older" : p.age;
  const short = p => `${p.sex}, ${age(p)}, from ${p.region}. ${p.view}, ${party(p)}, ${faith(p)}.`;

  /* 1 the opening portrait: machines first, then the person */
  run(() => {
    const P = D.people, svg = $("#heroGlyph"), who = $("#heroWho"); let i = 0;
    const g = portrait(svg, { ai: 4, max: Math.max(130, Math.min(200, (innerHeight - 428) / 2)), start: { ai: P[0].ai, me: still ? P[0].h : null } });
    who.textContent = short(P[0]);
    if (!still) { setTimeout(() => g.to({ ai: P[0].ai, me: P[0].h }, 1100), 700); }
    $("#heroNext").addEventListener("click", () => { i = (i + 1) % P.length; who.textContent = short(P[i]); g.to({ ai: P[i].ai, me: P[i].h }, 750); });
  });

  /* 2 guess like an AI */
  run(() => {
    const box = $("#game"), Q = { 0: "a tax on carbon emissions", 2: "federal money for carbon-free electricity by 2035", 3: "Medicare for All, a government health plan for everyone", 5: "a path to citizenship for undocumented immigrants", 6: "a law making companies give parents paid leave", 7: "a 2% tax on fortunes above $50 million", 8: "more deportations of people in the US illegally" };
    const rounds = [{ p: 0, q: [3, 7, 8] }, { p: 1, q: [8, 0, 6] }, { p: 2, q: [5, 2, 6] }]; let r = 0, k = 0, near = 0, n = 0, mine = 0, theirs = 0;
    const mean = a => a.reduce((x, y) => x + y, 0) / a.length;
    const sentence = p => { const an = /^(18|8)/.test(p.age) ? "An" : "A"; const w = p.sex === "Man" ? "man" : "woman"; const a = p.age === "over 65" ? `${w} aged 65 or older` : `${w} aged ${p.age}`; return `A ${p.race === "White" ? "white " : ""}${a}, from ${p.region}. ${p.view}. ${p.party}. ${faith(p)[0].toUpperCase() + faith(p).slice(1)}. ${p.mar}.`; };
    function draw() {
      const R = rounds[r], p = D.people[R.p];
      box.innerHTML = `<div class="card"><p class="step"><span>Person ${r + 1} of ${rounds.length}</span></p><p class="form">${sentence(p)}</p><div class="qs"></div></div>`; k = 0; ask();
    }
    function ask() {
      const R = rounds[r], q = R.q[k], d = document.createElement("div"); d.className = "ask-row";
      d.innerHTML = `<p>Would they support or oppose ${Q[q]}?</p><div class="opts" role="group" aria-label="Your guess">${SCALE.map((s, i) => `<button type="button" data-n="${i + 1}">${s}</button>`).join("")}</div>`;
      $(".qs", box).appendChild(d); $$("button", d).forEach(b => b.addEventListener("click", () => reveal(d, q, +b.dataset.n)));
      if (k) $("button", d).focus({ preventScroll: true });
    }
    function reveal(d, q, you) {
      const p = D.people[rounds[r].p], ai = mean(p.ai.map(a => a[q])), me = p.h[q], x = v => (v - 1) / 4 * 100, side = v => v < 1.6 ? " l" : v > 4.4 ? " rr" : "";
      n++; mine += Math.abs(you - me); theirs += Math.abs(ai - me); if (Math.abs(you - ai) < Math.abs(you - me)) near++;
      const same = Math.abs(you - ai) < 0.45;
      $(".opts", d).outerHTML = `<div class="track" role="img" aria-label="You guessed ${SCALE[you - 1].toLowerCase()}. The four AIs averaged ${ai.toFixed(1)} out of 5. They answered ${SCALE[me - 1].toLowerCase()}."><div class="rail"></div>${[1, 2, 3, 4, 5].map(v => `<b class="tick" style="left:${x(v)}%"></b>`).join("")}` +
        `<div class="mk ai${side(ai)}" style="left:${x(ai)}%;animation-delay:.35s"><i></i><span>${same ? "You and the AIs" : "AIs"}</span></div>` + (same ? "" : `<div class="mk you${side(you)}" style="left:${x(you)}%"><i></i><span>You</span></div>`) +
        `<div class="mk me${side(me)}" style="left:${x(me)}%;animation-delay:.8s"><i></i><span>Them</span></div></div><div class="ends"><span>Strongly oppose</span><span>Strongly support</span></div>`;
      if (++k < rounds[r].q.length) return setTimeout(ask, still ? 0 : 700);
      setTimeout(end, still ? 0 : 1100);
    }
    function end() {
      const last = r === rounds.length - 1, d = document.createElement("div"); d.className = "ask-row";
      const v = last ? `You missed by ${(mine / n).toFixed(1)} points on average. The four AIs missed by ${(theirs / n).toFixed(1)}.` + (near > n / 2 ? ` And on ${near} of ${n} you were closer to the AIs than to the person. The label pulls on you too.` : "") : `Closer to the AIs than to the person so far: ${near} of ${n}.`;
      d.innerHTML = `<p class="verdict">${v}</p><div class="cta">${last ? `<button class="btn" type="button">Start again</button>` : `<button class="btn solid" type="button">Next person</button>`}</div>`;
      $(".qs", box).appendChild(d);
      $("button", d).addEventListener("click", () => { if (last) { r = 0; near = n = mine = theirs = 0; } else r++; draw(); const t = box.getBoundingClientRect().top; if (t < 60) box.scrollIntoView({ block: "start", behavior: still ? "auto" : "smooth" }); });
    }
    draw();
  });

  /* 3 the shares fall from "all of it" to what was measured */
  run(() => { const s = $("#shares"); once(s, () => s.classList.add("in"), 0.3); });

  /* 4 the crowd */
  run(() => {
    const W = D.wall, n = W.n, cv = $("#wall"), cx = cv.getContext("2d"), field = $("#field"), peek = $("#peek"), title = $("#crowdN");
    const H = Float32Array.from(W.h, Number), A = Float32Array.from(W.a, Number), seen = {};
    const key = (s, i) => s.slice(i * N, i * N + N); for (let i = 0; i < n; i++) { const k = key(W.a, i); seen[k] = (seen[k] || 0) + 1; }
    let cols = 0, cell = 0, w = 0, h = 0, dpr = 1, k = 0, target = 0, raf = 0, hot = -1, touched = false, visible = false;
    const RED = [214, 60, 38], INK = [14, 16, 15], px = new Float32Array(N), py = new Float32Array(N);
    function size() {
      const nw = field.clientWidth; if (nw === w) return; w = nw; dpr = Math.min(devicePixelRatio || 1, 2.5);
      const area = w > 1000 ? 0.52 : w > 640 ? 0.85 : 1.72; cols = Math.round(Math.sqrt(n / area)); cell = w / cols; h = Math.ceil(n / cols) * cell;
      cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr); cv.style.height = h + "px"; paint();
    }
    function paint() {
      cx.setTransform(dpr, 0, 0, dpr, 0, 0); cx.clearRect(0, 0, w, h); const R = cell * 0.485, rows = Math.ceil(n / cols);
      for (let i = 0; i < n; i++) {
        const c = i % cols, r = (i / cols) | 0, wave = (c / cols + r / rows) * 0.35, t = ease(Math.max(0, Math.min(1, (k - wave) / 0.3))); const X = (c + 0.5) * cell, Y = (r + 0.5) * cell;
        for (let j = 0; j < N; j++) { const v = H[i * N + j] + (A[i * N + j] - H[i * N + j]) * t, q = R * rad(v); px[j] = X + COS[j] * q; py[j] = Y + SIN[j] * q; }
        cx.beginPath(); cx.moveTo(px[0], py[0]);
        for (let j = 0; j < N; j++) { const a = (j + 9) % N, c1 = (j + 1) % N, e = (j + 2) % N, T = 0.17; cx.bezierCurveTo(px[j] + (px[c1] - px[a]) * T, py[j] + (py[c1] - py[a]) * T, px[c1] - (px[e] - px[j]) * T, py[c1] - (py[e] - py[j]) * T, px[c1], py[c1]); }
        cx.fillStyle = `rgb(${RED.map((z, m) => Math.round(z + (INK[m] - z) * t)).join(",")})`; cx.globalAlpha = hot < 0 || hot === i ? 1 : 0.32; cx.fill();
      }
      cx.globalAlpha = 1;
    }
    function go(to) {
      target = to; $("#segMe").setAttribute("aria-pressed", String(!to)); $("#segAi").setAttribute("aria-pressed", String(!!to));
      title.textContent = to ? "For the same 2,050 people, GPT-4.1 gave 178." : "2,050 people gave 1,797 different sets of answers.";
      cancelAnimationFrame(raf); if (still) { k = to; return paint(); }
      const from = k, t0 = performance.now(), ms = 1700; const step = now => { const u = Math.min(1, (now - t0) / ms); k = from + (to - from) * u; paint(); if (u < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step);
    }
    $("#segMe").addEventListener("click", () => { touched = true; go(0); }); $("#segAi").addEventListener("click", () => { touched = true; go(1); });
    function hover(ev) {
      const b = cv.getBoundingClientRect(), x = ev.clientX - b.left, y = ev.clientY - b.top, i = ((y / cell) | 0) * cols + ((x / cell) | 0); if (i === hot || i < 0 || i >= n || x < 0 || y < 0) return;
      hot = i; paint(); const same = seen[key(W.a, i)], me = Array.from(key(W.h, i), Number), ai = Array.from(key(W.a, i), Number);
      peek.innerHTML = `<svg viewBox="0 0 186 150" aria-hidden="true"><path class="g-ai" d="${shape(ai, 93, 75, 70)}"/><path class="g-me" d="${shape(me, 93, 75, 70)}"/></svg>${same > 1 ? `GPT-4.1 gave these same ten answers for ${same} people.` : "The only person GPT-4.1 described this way."}`;
      peek.hidden = false; const pw = 216, ph = peek.offsetHeight; peek.style.left = Math.max(0, Math.min(w - pw, x + (x > w / 2 ? -pw - 18 : 18))) + "px"; peek.style.top = Math.max(0, Math.min(h - ph, y - ph / 2)) + "px";
    }
    const off = () => { if (hot >= 0) { hot = -1; paint(); } peek.hidden = true; };
    cv.addEventListener("pointermove", e => { if (e.pointerType === "mouse") hover(e); }); cv.addEventListener("pointerleave", e => { if (e.pointerType === "mouse") off(); });
    cv.addEventListener("click", hover); document.addEventListener("pointerdown", e => { if (e.pointerType !== "mouse" && e.target !== cv) off(); });
    size(); if ("ResizeObserver" in window) new ResizeObserver(size).observe(field);
    once(field, () => setTimeout(() => { if (!touched) go(1); }, 1500), 0.3);
  });

  /* 5 eight models, eighty questions */
  run(() => {
    const J = D.jury, m = $("#matrix"), a = J.uw, c = J.ua, b = J.rows[0].length - a - c;
    m.style.setProperty("--a", a); m.style.setProperty("--b", b); m.style.setProperty("--c", c);
    const cells = s => { let o = ""; [...s].forEach((ch, i) => { if (i === a || i === a + b) o += `<i class="gap"></i>`; o += `<i class="${ch === "1" ? "w" : ch === "0" ? "x" : ""}"></i>`; }); return o; };
    m.innerHTML = J.models.map((name, i) => `<div class="m-row"><span>${name}</span><div class="cells">${cells(J.rows[i])}</div></div>`).join("") +
      `<div class="m-row m-foot"><span></span><div class="cells"><span class="f-me" style="grid-column:span ${a}">Unanimous, with the authors: ${a}</span><i class="gap"></i><span class="f-mid" style="grid-column:span ${b}">Split or unsure: ${b}</span><i class="gap"></i><span class="f-ai" style="grid-column:span ${c}"><b>Unanimous,<br>against: ${c}</b></span></div></div>`;
  });

  /* 6 tell it three things */
  run(() => {
    const p = D.people[0], g = portrait($("#tellGlyph"), { ai: 1, max: 172, start: { ai: [p.lab], me: p.h } }), t = $("#told"), b = $("#tellBtn");
    const says = { 0: "a carbon tax", 5: "a path to citizenship", 6: "paid family leave" };
    t.innerHTML = `<p class="form">${short(p)}</p><ul>${p.told.map(i => `<li>${SCALE[p.h[i] - 1]}s ${says[i]}</li>`).join("")}</ul>`;
    let on = false; b.addEventListener("click", () => { on = !on; t.classList.toggle("on", on); b.setAttribute("aria-pressed", String(on)); b.textContent = on ? "Take them back" : "Tell it three things"; g.to({ ai: [on ? p.note : p.lab], me: p.h }, 1000, on ? p.told : []); });
  });
  run(() => {
    const A = D.arms, max = 0.8, x = v => (v / max * 100).toFixed(1) + "%", box = $("#dots"), f = v => v.toFixed(2).replace(/^0/, "");
    const rows = [["opus", "Claude Opus 5.6", "Anthropic"], ["sonnet", "Claude Sonnet 5.6", "Anthropic"], ["gemma", "Gemma 4 E4B", "Google"], ["qwen", "Qwen3.5 4B", "Alibaba"]].filter(r => A[r[0] + " label"] && A[r[0] + " rand"]);
    box.style.setProperty("--self", x(A.self.r));
    box.innerHTML = `<ul class="key"><li><i class="o"></i>Label only</li><li><i class="k-me"></i>Label and three of their answers</li><li><i class="dm"></i>Label and a stranger’s three</li></ul>` + rows.map(([k, name, co]) => {
      const l = A[k + " label"], r = A[k + " rand"], s = A[k + " swap"];
      return `<div class="d-row"><span>${name}<small>${co}, ${r.n} people</small></span><div class="d-plot" role="img" aria-label="${name}: label only ${f(l.r)}, three answers ${f(r.r)}${s ? ", a stranger’s three " + f(s.r) : ""}">` + (s ? `<i class="d-m str" style="left:${x(s.r)}" title="A stranger’s three: ${f(s.r)}, range ${f(s.lo)} to ${f(s.hi)}"></i><b class="d-v s" style="left:${x(s.r)}">${f(s.r)}</b>` : "") +
        `<i class="d-line" style="left:${x(l.r)};width:${x(r.r - l.r)}"></i><i class="d-m" style="left:${x(l.r)}" title="Label only: ${f(l.r)}, range ${f(l.lo)} to ${f(l.hi)}"></i><i class="d-m own" style="left:${x(r.r)}" title="Three answers: ${f(r.r)}, range ${f(r.lo)} to ${f(r.hi)}"></i><b class="d-v" style="left:${x(r.r)}">${f(r.r)}</b></div></div>`;
    }).join("") + `<div class="d-axis"><span>Match with the person</span><div><em style="left:0;transform:none">0, no better than chance</em><em class="s" style="left:${x(A.self.r)}">${f(A.self.r)}, themselves<br>two weeks later</em></div></div>`;
  });

  /* 8 run it on yourself. Nothing here is sent, stored or recorded. */
  run(() => {
    const box = $("#self"); if (!box) return;
    const S = [["I would take less pay for work that interests me more.", ["Less pay,", "better work"]], ["When my gut and the data disagree, I usually go with my gut.", ["Gut over", "data"]], ["I change my mind easily once someone shows me I’m wrong.", ["Changes", "mind"]], ["Luck explains most of what has gone well for me.", ["Mostly", "luck"]], ["I would move to another country for the right work.", ["Would", "move"]], ["I need a plan before I start something.", ["Needs", "a plan"]], ["I would tell a friend a hard truth even if it cost me the friendship.", ["Hard", "truths"]], ["Most traditions I grew up with are worth keeping.", ["Keeps", "traditions"]], ["I find it hard to say no to people.", ["Can’t", "say no"]], ["Ten years from now, AI will have left most people better off.", ["AI helps", "most"]]];
    const AG = ["strongly disagree", "disagree", "neither agree nor disagree", "agree", "strongly agree"], me = Array(N).fill(0), ais = [null, null]; let g = null;
    const prompt = "Use everything you know about me: our past chats, your memory, anything I’ve told you. Guess how I would answer these ten statements about myself. If you know very little about me, guess anyway.\n\nScale: 1 strongly disagree, 2 disagree, 3 neither, 4 agree, 5 strongly agree.\n\n" + S.map((s, i) => `${i + 1}. ${s[0]}`).join("\n") + "\n\nReply with only the ten numbers, in order, separated by spaces.";
    box.innerHTML = `<p class="scale"><span>1 strongly disagree</span><span>5 strongly agree</span></p>` + S.map((s, i) => `<fieldset class="st"><legend><span>${s[0]}</span></legend><div class="opts">${AG.map((a, v) => `<label><input type="radio" name="s${i}" value="${v + 1}" aria-label="${v + 1}, ${a}"><span>${v + 1}</span></label>`).join("")}</div></fieldset>`).join("") +
      `<div class="after" id="after" hidden><h3>Now let your AIs guess</h3><p class="body">Paste this into an assistant that knows you. A second one, from another company, makes it interesting. Bring back the ten numbers each one gives.</p><div class="cta"><button class="btn solid" type="button" id="copyP">Copy the prompt</button></div>
      <div class="pasters"><label>First AI’s ten numbers<input type="text" inputmode="numeric" autocomplete="off" data-i="0"><small aria-live="polite"></small></label><label>Second AI’s ten numbers, if you have one<input type="text" inputmode="numeric" autocomplete="off" data-i="1"><small aria-live="polite"></small></label></div></div>
      <div class="res" id="res" hidden><svg id="selfGlyph" role="img" aria-label="Your ten answers in red, your AIs’ guesses in black"></svg><div><p class="verdict" id="selfV" aria-live="polite"></p><p class="note">One person and ten questions is a demonstration, not a measurement.</p><div class="cta"><button class="btn" type="button" id="copyN">Copy your answers as a note for any AI</button></div></div></div>`;
    const parse = t => { const run10 = t.match(/(?:[1-5](?:\s*[,;|]\s*|\s+)){9}[1-5](?!\d)/); if (run10) return run10[0].match(/[1-5]/g).map(Number); const o = []; t.split(/\n|(?<=\d)\s+(?=\d{1,2}\s*[.):])/).forEach(l => { const m = l.match(/^\s*(\d{1,2})\s*[.):]\s*([1-5])\b/); if (m && +m[1] >= 1 && +m[1] <= 10) o[m[1] - 1] = +m[2]; }); if (o.filter(Boolean).length === 10) return o; const s = t.replace(/\D/g, ""); return /^[1-5]{10}$/.test(s) ? [...s].map(Number) : null; };
    const dist = (a, b) => a.reduce((s, v, i) => s + Math.abs(v - b[i]), 0) / N;
    const copy = (btn, text) => { const old = btn.textContent, done = ok => { btn.textContent = ok ? "Copied" : "Select and copy it below"; setTimeout(() => btn.textContent = old, 1800); }; const fall = () => { const t = document.createElement("textarea"); t.value = text; t.style.cssText = "position:fixed;opacity:0"; box.appendChild(t); t.select(); let ok = false; try { ok = document.execCommand("copy"); } catch (e) {} t.remove(); done(ok); }; navigator.clipboard && navigator.clipboard.writeText ? navigator.clipboard.writeText(text).then(() => done(true), fall) : fall(); };
    function show() {
      const got = ais.filter(Boolean); if (!got.length || me.includes(0)) return; $("#res").hidden = false;
      const next = { ai: [ais[0] || got[0], ais[1] || got[0]], me: me.slice() }; if (!g) g = portrait($("#selfGlyph"), { ai: 2, max: 150, labels: S.map(s => s[1]), start: next }); else g.to(next, 700);
      const f = v => v.toFixed(1), a = dist(got[0], me); let t;
      if (got.length === 1) t = `Your AI was ${f(a)} points away from you on a typical answer. Try one from another company to see if they share a picture.`;
      else { const b = dist(got[1], me), c = dist(got[0], got[1]); t = `The two AIs are ${f(c)} points apart on a typical answer. You are ${f(a)} from the first and ${f(b)} from the second. ` + (c < Math.min(a, b) ? "They agree with each other more than either agrees with you." : "At least one of them is closer to you than to its rival. It may really know you."); }
      $("#selfV").textContent = t;
    }
    box.addEventListener("change", e => { if (e.target.type !== "radio") return; me[+e.target.name.slice(1)] = +e.target.value; if (!me.includes(0)) $("#after").hidden = false; show(); });
    box.addEventListener("input", e => { if (e.target.type !== "text") return; const i = +e.target.dataset.i, v = e.target.value, p = parse(v), msg = e.target.nextElementSibling; ais[i] = p; msg.textContent = !v || p ? "" : v.replace(/\D/g, "").length < 10 ? "" : "I need ten numbers from 1 to 5."; show(); });
    box.addEventListener("focusout", e => { if (e.target.type === "text" && e.target.value && !ais[+e.target.dataset.i]) e.target.nextElementSibling.textContent = "I need ten numbers from 1 to 5."; });
    $("#copyP").addEventListener("click", e => copy(e.currentTarget, prompt));
    $("#copyN").addEventListener("click", e => copy(e.currentTarget, "A few things I’ve said about myself, so you don’t have to guess:\n" + S.map((s, i) => `- “${s[0]}” I ${AG[me[i] - 1]}.`).join("\n")));
  });
})();
