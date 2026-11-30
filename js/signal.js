// Mycelium Lab · hidden network (type) — brought over from Biotype Lab's mycelium
// ------------------------------------------------------------------
// The letters sit quietly on the page, but underneath them a fungal network ties the whole word
// together. It is invisible until something wakes it:
//   network   threads grow out of each letter's edge, wander, branch, bend toward the neighbouring
//             letters and fuse with whatever they meet, so every letter is wired to the others
//   signals   messages keep travelling through the network on their own, hopping from thread to
//             thread and sometimes splitting in two (Activity)
//   reveal    where the pointer is, the network surfaces: threads thicken into view and slowly sink
//             back when it moves on; signals passing near the pointer light their path (Reveal size)
//   breathing the whole network sways very slightly, as if it were alive
//   wander    with no pointer (e.g. while recording a clip), an unseen hand drifts over the word so
//             the network keeps showing itself (Explore on its own)
function createSignalEngine(env, S, geo) {
  const p = env.p, W = env.W, H = env.H, f = geo.fontPx;
  const intricacy = 0.4 + 1.2 * (S.intricacy ?? 0.5), activity = 2 * (S.activity ?? 0.5), revealR = f * (0.35 + 0.9 * (S.reveal ?? 0.5));
  const step = Math.max(3, f / 42), maxN = Math.round(9000 * intricacy * Math.max(0.5, Math.min(1.5, (W * H) / (1200 * 700))));
  const xs = [], ys = [], tree = [], dep = [], anch = [], adj = [], lid = [];
  const hcell = step * 1.3, hash = new Map(), hkey = (x, y) => ((x / hcell) | 0) + "," + ((y / hcell) | 0);
  const add = (x, y, tr, d, a, li) => { const id = xs.length; xs.push(x); ys.push(y); tree.push(tr); dep.push(d); anch.push(a); adj.push([]); lid.push(li); const k = hkey(x, y); let b = hash.get(k); if (!b) hash.set(k, (b = [])); b.push(id); return id; };
  const link = (a, b) => { if (a !== b && !adj[a].includes(b)) { adj[a].push(b); adj[b].push(a); } };
  const near = (x, y, r, skipTree, d) => {
    const cx = (x / hcell) | 0, cy = (y / hcell) | 0; let best = -1, bd = r;
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) { const b = hash.get((cx + i) + "," + (cy + j)); if (!b) continue;
      for (const id of b) { if (tree[id] === skipTree && Math.abs(dep[id] - d) < 10) continue; const dd = Math.hypot(xs[id] - x, ys[id] - y); if (dd < bd) { bd = dd; best = id; } } }
    return best;
  };
  const outward = (c) => { let ox = 0, oy = 0; for (let d = 0; d < 12; d++) { const a = (d / 12) * 6.283; if (!geo.inside(c.x + Math.cos(a) * step, c.y + Math.sin(a) * step)) { ox += Math.cos(a); oy += Math.sin(a); } } return Math.atan2(oy, ox); };

  // ---- grow the network once ----
  const tips = []; let treeId = 0;
  geo.letters.forEach((L) => {
    const li = L.li, rim = L.cells.filter((c) => c.depth === 0);
    const n = Math.round((8 + Math.random() * 8) * intricacy) + 3;
    for (let k = 0; k < n && rim.length; k++) {
      const c = rim[(Math.random() * rim.length) | 0], id = add(c.x, c.y, treeId, 0, true, li);
      tips.push({ id, ang: outward(c) + (Math.random() - 0.5) * 0.8, li, tr: treeId++, steps: 0, max: 60 + Math.random() * 120, drift: Math.random() - 0.5 });
    }
  });
  while (tips.length && xs.length < maxN) {
    const tp = tips.shift(), x = xs[tp.id], y = ys[tp.id];
    let tgt = null, td = Infinity;   // a gentle pull toward the nearest other letter ties the word together
    geo.letters.forEach((L) => { if (L.li === tp.li) return; const d = Math.hypot(L.cx - x, L.cy - y); if (d < td) { td = d; tgt = L; } });
    tp.ang += (Math.random() - 0.5) * 0.75 + tp.drift * 0.02;
    if (tgt) { let da = Math.atan2(tgt.cy - y, tgt.cx - x) - tp.ang; da = Math.atan2(Math.sin(da), Math.cos(da)); tp.ang += da * 0.05; }
    const nx = x + Math.cos(tp.ang) * step, ny = y + Math.sin(tp.ang) * step;
    if (nx < 10 || nx > W - 10 || ny < 10 || ny > H - 10) continue;
    const lt = geo.letterAt(nx, ny);
    if (lt >= 0) {
      if (lt !== tp.li && tp.steps > 2) { const a = add(nx, ny, tp.tr, dep[tp.id] + 1, true, lt); link(tp.id, a); continue; }   // reached another letter
      if (lt === tp.li && tp.steps > 3) continue;
    }
    const other = near(nx, ny, step * 0.85, tp.tr, dep[tp.id] + 1);
    if (other >= 0) { link(tp.id, other); if (Math.random() < 0.75) continue; }   // fusion
    const id = add(nx, ny, tp.tr, dep[tp.id] + 1, false, -1); link(tp.id, id);
    if (tp.steps < tp.max) tips.push({ ...tp, id, steps: tp.steps + 1 });
    if (Math.random() < 0.1) tips.push({ ...tp, id, ang: tp.ang + (Math.random() < 0.5 ? -1 : 1) * (0.45 + Math.random() * 0.6), steps: 0, max: tp.max * 0.65 });
  }
  const n = xs.length, v = new Float32Array(n), px = new Float32Array(n), py = new Float32Array(n);
  const anchors = []; for (let i = 0; i < n; i++) if (anch[i]) anchors.push(i);
  let pulses = [], acc = 0, hacc = 0, idle = 0;
  const hand = { x: W / 2, y: H / 2, k: 0, active: false };

  function spawn(i) { const nb = adj[i]; if (!nb.length || pulses.length > 500) return; pulses.push({ a: i, b: nb[(Math.random() * nb.length) | 0], t: 0, hops: 0, max: 40 + Math.random() * 60 }); }
  function pointer() {   // the real pointer, or the unseen hand when nobody is touching
    if (env.pointer.active) return { x: env.pointer.x, y: env.pointer.y, k: 1 };
    return hand.active ? hand : { x: 0, y: 0, k: 0 };
  }
  const hover = (i, ps) => { if (ps.k <= 0.01) return 0; const d = Math.hypot(px[i] - ps.x, py[i] - ps.y); return d < revealR ? Math.pow(1 - d / revealR, 1.2) * ps.k : 0; };

  return {
    step(dt) {
      if (!n) return;
      // the unseen hand drifts slowly over the word when nobody is touching
      idle = env.pointer.active ? 0 : idle + dt;
      const auto = (S.explore ?? true) && idle > 1.2;
      hand.active = auto; hand.k += ((auto ? 0.9 : 0) - hand.k) * Math.min(1, dt * 1.5);
      if (auto) { const t = env.t * 0.13; let mx = 0, my = 0, mw = 0, mh = 0; for (const L of geo.letters) { mx += L.cx; my += L.cy; } mx /= geo.letters.length || 1; my /= geo.letters.length || 1;
        for (const L of geo.letters) { mw = Math.max(mw, Math.abs(L.cx - mx)); mh = Math.max(mh, Math.abs(L.cy - my)); }
        hand.x = mx + Math.sin(t * 2.1) * (mw + f * 0.3) * 0.95 + Math.sin(t * 5.3) * f * 0.25; hand.y = my + Math.sin(t * 3.4 + 1) * (mh + f * 0.35) + Math.cos(t * 4.1) * f * 0.2; }
      const ps = pointer();
      // signals: the letters keep talking to each other; the pointer sends signals too
      acc += dt * 6 * activity;
      while (acc > 1) { acc -= 1; spawn(anchors.length ? anchors[(Math.random() * anchors.length) | 0] : (Math.random() * n) | 0); }
      if (ps.k > 0.3 && activity > 0) {
        hacc += dt * 5 * activity;
        while (hacc > 1) { hacc -= 1; let best = -1, bd = f * 0.4; for (let k = 0; k < 120; k++) { const i = (Math.random() * n) | 0, d = Math.hypot(px[i] - ps.x, py[i] - ps.y); if (d < bd) { bd = d; best = i; } } if (best >= 0) spawn(best); }
      }
      const next = [];
      for (const q of pulses) {
        q.t += dt * 11;
        if (q.t < 1) { next.push(q); continue; }
        q.hops++;
        if (ps.k > 0.01) { const r2 = revealR * 1.6, d = Math.hypot(px[q.b] - ps.x, py[q.b] - ps.y); if (d < r2) v[q.b] = Math.max(v[q.b], Math.max(hover(q.b, ps), 0.75 * ps.k * (1 - d / r2))); }
        if (q.hops > q.max) continue;
        const opts = adj[q.b].filter((j) => j !== q.a); if (!opts.length) continue;
        next.push({ a: q.b, b: opts[(Math.random() * opts.length) | 0], t: q.t - 1, hops: q.hops, max: q.max, prev: q.a });
        if (opts.length > 1 && Math.random() < 0.22 && next.length < 300) next.push({ a: q.b, b: opts[(Math.random() * opts.length) | 0], t: 0, hops: q.hops + 6, max: q.max, prev: q.a });
      }
      pulses = next;
      // the network sways, and surfaces near the pointer (quickly), sinking back slowly
      const amp = step * 0.45, tt = env.t * 0.3;
      for (let i = 0; i < n; i++) {
        px[i] = xs[i] + (p.noise(xs[i] * 0.02, ys[i] * 0.02, tt) - 0.5) * amp * 2;
        py[i] = ys[i] + (p.noise(xs[i] * 0.02 + 20, ys[i] * 0.02, tt) - 0.5) * amp * 2;
        const target = hover(i, ps);
        v[i] += (target - v[i]) * (target > v[i] ? Math.min(1, dt * 7) : dt * 0.55);
      }
    },
    pointerDown(x, y) { let c = 0; for (let k = 0; k < 400 && c < 12; k++) { const i = (Math.random() * n) | 0; if (Math.hypot(px[i] - x, py[i] - y) < f * 0.5) { spawn(i); c++; } } },
    command() {},
    status() { return `${n.toLocaleString()} hyphae · ${pulses.length} signals · ${env.pointer.active ? "the network surfaces under your hand" : "hover to reveal the network"}`; },
    render(ctx, screen, ink) {
      ctx.fillStyle = ink; ctx.strokeStyle = ink; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.globalAlpha = 1;
      geo.drawText(ctx);
      if (!n) return;
      const wt = S.weight ?? 1, r0 = Math.max(0.6, f * 0.011) * wt, sm = (a, b, x) => { const t = Math.max(0, Math.min(1, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
      // the whole network is always there, faintly: a fine texture of hyphae over the page
      ctx.globalAlpha = 0.13; ctx.lineWidth = 0.6 * wt; ctx.beginPath();
      for (let i = 0; i < n; i++) for (const j of adj[i]) if (j < i) { ctx.moveTo(px[i], py[i]); ctx.lineTo(px[j], py[j]); }
      ctx.stroke();
      // where your hand is, it surfaces: brighter and a little heavier, still hair-fine
      const groups = new Map();
      for (let i = 0; i < n; i++) for (const j of adj[i]) {
        if (j < i) continue; const vis = Math.max(v[i], v[j]); if (vis < 0.04) continue;
        const k = Math.round(sm(0, 0.8, vis) * 6) / 6; let g = groups.get(k); if (!g) groups.set(k, (g = [])); g.push(i, j);
      }
      ctx.active = true;
      for (const [k, list] of groups) { ctx.globalAlpha = 0.2 + 0.8 * k; ctx.lineWidth = (0.6 + 1.3 * k) * wt; ctx.beginPath(); for (let q = 0; q < list.length; q += 2) { ctx.moveTo(px[list[q]], py[list[q]]); ctx.lineTo(px[list[q + 1]], py[list[q + 1]]); } ctx.stroke(); }
      // signals: light running along the threads, with a short fading wake (no dots)
      for (const q of pulses) {
        const t = Math.min(1, q.t), ax = px[q.a], ay = py[q.a], bx = px[q.b], by = py[q.b];
        const hx = ax + (bx - ax) * t, hy = ay + (by - ay) * t, vis = Math.max(0.35, v[q.a], v[q.b]);
        if (q.prev !== undefined) { ctx.globalAlpha = 0.45 * vis; ctx.lineWidth = 1.2 * wt; ctx.beginPath(); ctx.moveTo(px[q.prev], py[q.prev]); ctx.lineTo(ax, ay); ctx.stroke(); }
        ctx.globalAlpha = vis; ctx.lineWidth = 1.8 * wt; ctx.beginPath(); ctx.moveTo(ax, ay); ctx.lineTo(hx, hy); ctx.stroke();
      }
      ctx.active = false; ctx.globalAlpha = 1;
    },
  };
}
