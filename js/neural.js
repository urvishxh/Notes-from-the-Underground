// Mycelium Lab · neural (how an AI makes connections)
// ------------------------------------------------------------------
// A stylised diagram of a language model reading your sentence (not a real AI running here):
//   read       the sentence is split into tokens (word pieces) along the bottom, one by one
//   attention  each word looks at the others: arcs join words that matter to each other, heavier for
//              stronger attention, pulsing as each word is read
//   layers     a signal rises through stacked layers of units; every unit in a layer connects to every
//              unit in the next, and the lines carry it more or less strongly (their weight)
//   training   at first every connection is a tangle of similar, random weights; with each pass the
//              useful ones grow heavier and the rest fade away (strengthen what is used, prune the rest,
//              much like mycelium thickening its busy routes)
//   Layers · Attention · Training speed. Click to send a new pass through the network.
function createNeuralEngine(env, S) {
  const p = env.p, W = env.W, H = env.H;
  const nL = 3 + Math.round(4 * (S.density ?? 0.5)), att = S.spread ?? 0.6, speed = 0.4 + 1.6 * (S.extra ?? 0.5);
  const fam = S.font || "Roboto Mono", wgt = S.fontWeight || 400;
  const tokens = String(S.text || "the tree feeds the fungus").trim().split(/\s+/).filter(Boolean).slice(0, 10);
  if (!tokens.length) tokens.push("hello");
  const rnd = (() => { let s = 1234567; for (const c of tokens.join(" ")) s = (s * 31 + c.charCodeAt(0)) | 0; return () => ((s = (s * 1103515245 + 12345) | 0) >>> 0) / 4294967296; })();
  // ---- layout ----
  const fs = Math.max(14, Math.min(42, (W * 0.8) / Math.max(1, tokens.join(" ").length) * 1.5));
  const yTok = H * 0.66, yTop = H * 0.08, mx = W * 0.08, arcMax = H * 0.95 - yTok - fs * 0.5;
  const mc = document.createElement("canvas").getContext("2d"); mc.font = `${wgt} ${fs}px "${fam}", monospace`;
  const widths = tokens.map((t) => mc.measureText(t).width), total = widths.reduce((a, b) => a + b, 0), gap = Math.max(fs * 0.8, (W - 2 * mx - total) / Math.max(1, tokens.length - 1));
  let x = (W - (total + gap * (tokens.length - 1))) / 2;
  const tok = tokens.map((t, i) => { const o = { t, x, w: widths[i], cx: x + widths[i] / 2 }; x += widths[i] + gap; return o; });
  // layers of units (the first row sits just above the words)
  const layers = [];
  for (let l = 0; l < nL; l++) {
    const y = yTok - fs * 1.8 - (l + 0.4) * ((yTok - fs * 1.8 - yTop) / nL), k = l === nL - 1 ? tokens.length : 7 + Math.round(rnd() * 6);
    layers.push(Array.from({ length: k }, (_, i) => ({ x: mx + ((i + 0.5) / k) * (W - 2 * mx), y })));
  }
  layers.unshift(tok.map((o) => ({ x: o.cx, y: yTok - fs * 1.1 })));   // the words themselves feed the first layer
  // connections: each starts at a random weight and is heading for a target (strong for a few, near zero for most)
  const edges = [];
  for (let l = 0; l < layers.length - 1; l++) for (const a of layers[l]) for (const b of layers[l + 1]) {
    const strong = rnd() < 0.16;
    edges.push({ l, a, b, w0: 0.25 + rnd() * 0.5, w1: strong ? 0.75 + rnd() * 0.25 : rnd() * 0.06 });
  }
  // attention: each word attends most to two others
  const arcs = [];
  tok.forEach((o, i) => {
    const sc = tok.map((q, j) => (j === i ? -1 : rnd() + (q.t.length > 3 ? 0.4 : 0) + 0.3 / (1 + Math.abs(i - j))));
    const top = sc.map((s, j) => [s, j]).sort((a, b) => b[0] - a[0]).slice(0, 1 + Math.round(att * 2));
    for (const [s, j] of top) if (s > 0) arcs.push({ i, j, s: Math.min(1, s / 1.6) });
  });
  // ---- timeline ----
  const T_READ = 0.4 * tokens.length + 0.6, T_ATT = T_READ + 4, PASS = 2.4 / speed;
  let passes = [], lastPass = 0;
  const train = () => Math.max(0, Math.min(1, ((env.t - T_ATT) * speed) / 22));
  const ease = (x) => x * x * (3 - 2 * x);
  const weight = (e) => e.w0 + (e.w1 - e.w0) * ease(train());
  return {
    step() {
      const t = env.t;
      if (t > T_ATT && t - lastPass > PASS) { lastPass = t; passes.push({ t0: t }); }
      passes = passes.filter((ps) => t - ps.t0 < 0.35 * layers.length + 1.5);
    },
    pointerDown() { passes.push({ t0: env.t }); },
    command() {},
    status() { const t = env.t; return t < T_READ ? "reading the sentence" : t < T_ATT ? "attention: which words matter to each other" : `training · ${Math.round(train() * 100)}% · useful connections strengthen, the rest fade`; },
    render(ctx, screen, ink) {
      const t = env.t, wt = S.weight ?? 1;
      ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = ink; ctx.fillStyle = ink;
      // the words, appearing one by one
      ctx.font = `${wgt} ${fs}px "${fam}", monospace`; ctx.textBaseline = "alphabetic";
      tok.forEach((o, i) => { const a = Math.max(0, Math.min(1, (t - 0.4 * i) / 0.4)); if (!a) return; ctx.globalAlpha = a; ctx.fillText(o.t, o.x, yTok); });
      // small labels
      ctx.globalAlpha = 0.45; ctx.font = `${Math.max(9, fs * 0.32)}px "IBM Plex Mono", monospace`;
      ctx.fillText("tokens", 12, yTok);
      if (t > T_READ) layers.slice(1).forEach((L, l) => ctx.fillText(l === layers.length - 2 ? "output" : "layer " + (l + 1), 12, L[0].y + 3));
      // attention arcs under the words
      if (t > T_READ) {
        const g = Math.min(1, (t - T_READ) / 1.5), reading = Math.floor((t - T_READ) * 2) % tokens.length;
        for (const a of arcs) {
          const x1 = tok[a.i].cx, x2 = tok[a.j].cx, hh = fs * 0.4 + (arcMax - fs * 0.4) * Math.min(1, Math.abs(x2 - x1) / (W * 0.8)), pulse = a.i === reading && t < T_ATT + 2 ? 1 : 0;
          ctx.globalAlpha = g * (0.2 + 0.6 * a.s + 0.2 * pulse); ctx.lineWidth = (0.6 + 2.2 * a.s + pulse) * wt;
          ctx.beginPath(); for (let k = 0; k <= 24; k++) { const u = k / 24, xx = x1 + (x2 - x1) * u, yy = yTok + fs * 0.35 + Math.sin(u * Math.PI) * hh; if (k) ctx.lineTo(xx, yy); else ctx.moveTo(xx, yy); } ctx.stroke();
        }
      }
      // connections: weight shown as thickness and strength
      if (t > T_READ + 1) {
        const g = Math.min(1, (t - T_READ - 1) / 2);
        const groups = new Map();
        for (const e of edges) { const w = weight(e); if (w < 0.03) continue; const k = Math.round(w * 6) / 6; let b = groups.get(k); if (!b) groups.set(k, (b = [])); b.push(e); }
        for (const [w, list] of groups) { ctx.globalAlpha = g * (0.06 + 0.5 * w); ctx.lineWidth = (0.4 + 1.8 * w * w) * wt; ctx.beginPath(); for (const e of list) { ctx.moveTo(e.a.x, e.a.y); ctx.lineTo(e.b.x, e.b.y); } ctx.stroke(); }
        // units: small squares
        ctx.globalAlpha = g;
        for (const L of layers.slice(1)) for (const u of L) { const r = 2.2 * wt; ctx.beginPath(); ctx.moveTo(u.x - r, u.y - r); ctx.lineTo(u.x + r, u.y - r); ctx.lineTo(u.x + r, u.y + r); ctx.lineTo(u.x - r, u.y + r); ctx.closePath(); ctx.fill(); }
      }
      // a pass: the signal rising layer by layer along the connections, brightest where the weights are strong
      ctx.active = true;
      for (const ps of passes) {
        const k = (t - ps.t0) / 0.35;
        for (const e of edges) {
          const d = k - e.l; if (d < 0 || d > 1.6) continue;
          const w = weight(e); if (w < 0.2) continue;
          const u = Math.min(1, d), fade = d > 1 ? 1 - (d - 1) / 0.6 : 1;
          ctx.globalAlpha = fade * w; ctx.lineWidth = (1 + 2 * w) * wt;
          ctx.beginPath(); ctx.moveTo(e.a.x, e.a.y); ctx.lineTo(e.a.x + (e.b.x - e.a.x) * u, e.a.y + (e.b.y - e.a.y) * u); ctx.stroke();
        }
      }
      ctx.active = false; ctx.globalAlpha = 1;
    },
  };
}
