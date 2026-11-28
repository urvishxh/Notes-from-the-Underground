// Mycelium Lab · hair (type)
// ------------------------------------------------------------------
// Letters of fine, translucent hyphae, with a living web that keeps growing out of them over the page.
//   felt     fine hairs wander along inside each stroke; the word is a soft, luminous presence (Density)
//   knots    at a few spots on the outline hyphae cluster into a bright knot and fan outward, splitting
//            into ever finer, fainter hairs (Knots and fans, How far they reach)
//   waves    the colony grows outward from the word without stopping: wave after wave of fans grows out
//            of the letters and ripples across the page, each fan growing from the one before it. Older
//            waves slowly fade as new ones arrive, so the page is always covered and always moving
//            (Spread over the page)
//   signals  glowing signals travel through the web: out from the word across the page, hopping from
//            fan to fan, and back toward the word (Signals). Hover sends signals from the pointer,
//            click sends a burst.
// Grown hairs are drawn once onto a cached layer per wave (the word has its own), so it stays smooth.
function createHairEngine(env, S, geo) {
  const p = env.p, W = env.W, H = env.H, f = geo.fontPx;
  const dens = S.density ?? 0.45, fluff = S.fluff ?? 0.5, reach = S.reach ?? 0.5, spread = S.spread ?? 0.75, curl = 0.02 + 0.22 * (S.wander ?? 0.35);
  const signals = S.signals ?? 0.6;
  const inside = (x, y) => geo.inside(x, y), counter = (x, y) => geo.inCounter(x, y);
  const STEP = Math.max(1.6, f / 110);
  const PERIOD = 7, LIFE = 2 * PERIOD, FADE = 6;   // a new wave every 7 s; each lives about 2 waves, then fades

  // a fine hair that wanders along inside a letter, turning back at the outline (so it follows the stroke)
  function feltHair(out, x, y, len, w, a, born) {
    let h = Math.random() * 6.283, turn = 0; const pts = [[x, y]];
    for (let s = 0; s < len; s++) {
      turn = turn * 0.85 + (Math.random() - 0.5) * curl; h += turn;
      let nx = x + Math.cos(h) * STEP, ny = y + Math.sin(h) * STEP;
      if (!inside(nx, ny) && Math.random() > 0.06) {
        let ok = false;
        for (let k = 1; k <= 10 && !ok; k++) for (const sg of [1, -1]) { const h2 = h + sg * k * 0.3, tx = x + Math.cos(h2) * STEP, ty = y + Math.sin(h2) * STEP; if (inside(tx, ty)) { h = h2; nx = tx; ny = ty; ok = true; break; } }
        if (!ok) break;
      }
      if (counter(nx, ny)) break;
      x = nx; y = ny; pts.push([x, y]);
    }
    if (pts.length > 3) out.push({ pts, w, a, born, dur: 0.6 + pts.length * 0.012, kids: [] });
  }
  // a fan: one hair that grows outward and splits into finer, fainter hairs; returns the first hair
  function fan(out, x, y, ang, len, w, a, born, depth, parent) {
    const pts = [[x, y]]; let h = ang, turn = 0;
    const n = Math.max(3, Math.round(len / STEP));
    for (let s = 0; s < n; s++) {
      turn = turn * 0.8 + (Math.random() - 0.5) * curl * 0.8; h += turn;
      x += Math.cos(h) * STEP; y += Math.sin(h) * STEP;
      if (x < 0 || y < 0 || x > W || y > H || counter(x, y)) break;
      pts.push([x, y]);
    }
    if (pts.length < 2) return null;
    const hair = { pts, w, a, born, dur: 0.3 + pts.length * 0.02, kids: [], parent };
    out.push(hair); if (parent) parent.kids.push(hair);
    if (depth > 0 && pts.length >= 4) {
      const n2 = Math.random() < 0.35 ? 3 : 2;
      for (let k = 0; k < n2; k++) {
        const at = pts[Math.max(1, Math.round(pts.length * p.random(0.45, 1)) - 1)];
        fan(out, at[0], at[1], h + p.random(-0.55, 0.55), len * p.random(0.55, 0.8), w * 0.75, a * 0.8, born + hair.dur * 0.6, depth - 1, hair);
      }
    }
    return hair;
  }
  const outward = (c) => { let ox = 0, oy = 0; for (let d = 0; d < 12; d++) { const a = (d / 12) * 6.283, cx = Math.cos(a), cy = Math.sin(a); if (!inside(c.x + cx * f * 0.03, c.y + cy * f * 0.03)) { ox += cx; oy += cy; } } return ox || oy ? Math.atan2(oy, ox) : null; };

  // ---- the word: soft felt, a few cords, knots with fans (built once) ----
  const word = [], letterEdges = [];
  geo.letters.forEach((L, li) => {
    const at = li * 0.1, cells = L.cells.filter((c) => !counter(c.x, c.y)), area = cells.length * geo.cell * geo.cell;
    const nFelt = Math.round((area / (f * f)) * (150 + 900 * dens));
    for (let k = 0; k < nFelt; k++) { const c = cells[(Math.random() * cells.length) | 0]; feltHair(word, c.x, c.y, Math.round(p.random(15, 70)), p.random(0.3, 0.7), p.random(0.08, 0.22), at + Math.random() * 2.2); }
    const deep = cells.filter((c) => c.depth >= 1);
    for (let k = 0; k < 2 + Math.round(4 * dens); k++) { const c = (deep.length ? deep : cells)[(Math.random() * (deep.length || cells.length)) | 0]; feltHair(word, c.x, c.y, Math.round(p.random(60, 160)), p.random(0.8, 1.3), 0.35, at + Math.random() * 1.2); }
    const edge = cells.filter((c) => c.depth === 0);
    for (const c of edge) if (Math.random() < 0.25) { const d = outward(c); if (d !== null) letterEdges.push({ x: c.x, y: c.y, d }); }
    const nKnots = Math.max(1, Math.round((edge.length * geo.cell / f) * (0.08 + 0.4 * fluff)));
    for (let k = 0; k < nKnots && edge.length; k++) {
      const c = edge[(Math.random() * edge.length) | 0], dir = outward(c); if (dir === null) continue;
      const born = at + 1.4 + Math.random() * 2.5, big = p.random(0.6, 1.2);
      for (let m = 0; m < Math.round(26 * big * (0.5 + dens)); m++) { const r = Math.abs(p.randomGaussian(0, f * 0.03 * big)), a = dir + p.random(-1.6, 1.6); fan(word, c.x + Math.cos(a) * r * 0.4, c.y + Math.sin(a) * r * 0.4, a, f * p.random(0.02, 0.06) * big, p.random(0.4, 0.8), p.random(0.25, 0.5), born + Math.random() * 0.6, 0); }
      for (let m = 0; m < Math.round((6 + 12 * fluff) * big); m++) fan(word, c.x, c.y, dir + p.random(-1.1, 1.1), f * (0.08 + 0.4 * reach) * p.random(0.5, 1.1) * big, p.random(0.6, 1), p.random(0.3, 0.5), born + 0.3 + Math.random() * 1.2, 3 + Math.round(2 * reach));
    }
  });

  // ---- the page: a grid of cells, each knowing how far it is from the word and which cell it grows from ----
  const C = Math.max(26, f * 0.2), cw = Math.ceil(W / C), ch = Math.ceil(H / C);
  const dist = new Int16Array(cw * ch).fill(-1), from = new Int32Array(cw * ch).fill(-1);
  { const q = [];
    for (const L of geo.letters) for (const c of L.cells) { const i = Math.min(ch - 1, (c.y / C) | 0) * cw + Math.min(cw - 1, (c.x / C) | 0); if (dist[i] < 0) { dist[i] = 0; q.push(i); } }
    const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
    for (let h = 0; h < q.length; h++) { const i = q[h], x = i % cw, y = (i / cw) | 0; p.shuffle(N8, true); for (const [dx, dy] of N8) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= cw || Y >= ch) continue; const j = Y * cw + X; if (dist[j] < 0) { dist[j] = dist[i] + 1; from[j] = i; q.push(j); } } } }
  let maxD = 1; for (const d of dist) maxD = Math.max(maxD, d);
  const order = [...dist.keys()].filter((j) => dist[j] > 0).sort((a, b) => dist[a] - dist[b]);
  const ring = 0.38;   // seconds per ring: how fast a wave travels across the page

  // one wave: fans grow outward ring by ring, each from the fans of the ring before (so signals can follow)
  function makeWave(t0) {
    const hairs = [], head = new Map();   // cell -> a hair that grew into it
    // the wave sets out from the word's edge
    for (const e of letterEdges) if (Math.random() < 0.5) { const i = Math.min(ch - 1, (e.y / C) | 0) * cw + Math.min(cw - 1, (e.x / C) | 0); const h = fan(hairs, e.x, e.y, e.d + p.random(-0.5, 0.5), C * p.random(0.8, 1.6), p.random(0.5, 0.8), p.random(0.25, 0.4), t0 + Math.random() * 0.8, 1, null); if (h && !head.has(i)) head.set(i, h); }
    for (const j of order) {
      if (Math.random() > 0.35 + 0.6 * spread) continue;
      const i = from[j], src = head.get(i);
      const ox = src ? src.pts[src.pts.length - 1][0] : (i % cw + 0.5) * C, oy = src ? src.pts[src.pts.length - 1][1] : (((i / cw) | 0) + 0.5) * C;
      const tx = (j % cw + 0.5) * C + p.random(-C / 3, C / 3), ty = (((j / cw) | 0) + 0.5) * C + p.random(-C / 3, C / 3);
      const k = dist[j] / maxD, born = t0 + 0.6 + dist[j] * ring * p.random(0.85, 1.2);
      const h = fan(hairs, ox, oy, Math.atan2(ty - oy, tx - ox) + p.random(-0.3, 0.3), Math.hypot(tx - ox, ty - oy) * p.random(1.1, 1.7), p.random(0.4, 0.7), (0.24 - 0.1 * k) * p.random(0.8, 1.15), born, 2 + (Math.random() < spread ? 1 : 0), src || null);
      if (h) head.set(j, h);
      if (Math.random() < 0.02 * (0.4 + fluff)) {   // now and then a small knot out on the page
        for (let m = 0; m < 12; m++) fan(hairs, tx, ty, Math.random() * 6.283, f * p.random(0.02, 0.05), p.random(0.4, 0.8), 0.35, born + Math.random() * 0.4, 0, null);
        for (let m = 0; m < 6; m++) fan(hairs, tx, ty, Math.atan2(ty - oy, tx - ox) + p.random(-1.3, 1.3), C * p.random(1, 2), p.random(0.5, 0.8), 0.32, born + 0.3, 3, h);
      }
    }
    hairs.sort((a, b) => a.born + a.dur - (b.born + b.dur));
    return { t0, hairs, layer: null, cached: 0, roots: hairs.filter((h) => !h.parent) };
  }
  word.sort((a, b) => a.born + a.dur - (b.born + b.dur));
  const waves = spread > 0 ? [makeWave(2.4)] : [];
  let nextWave = 2.4 + PERIOD;

  // ---- signals: a glowing pulse travelling along the hairs, hopping to the next fan at each end ----
  let pulses = [], lastSignal = 0, lastHover = -9;
  const grown = (h) => env.t >= h.born + h.dur;
  function launch(hair, dir) {
    if (!hair || !grown(hair)) return;
    pulses.push({ hair, pos: dir > 0 ? 0 : hair.pts.length - 1, dir, speed: 55 + Math.random() * 45, hops: 0, trail: [] });
  }
  function randomHair(near) {
    for (let k = 0; k < 40; k++) {
      const w = waves[(Math.random() * waves.length) | 0]; if (!w) return null;
      const h = w.hairs[(Math.random() * w.hairs.length) | 0];
      if (!h || !grown(h)) continue;
      if (near) { const q = h.pts[(h.pts.length / 2) | 0]; if (Math.hypot(q[0] - near.x, q[1] - near.y) > near.r) continue; }
      return h;
    }
    return null;
  }
  function stepPulses(dt) {
    pulses = pulses.filter((pl) => {
      pl.pos += pl.dir * (pl.speed * dt) / STEP;
      const i = Math.round(pl.pos);
      if (i >= 0 && i < pl.hair.pts.length) { pl.trail.push(pl.hair.pts[i]); if (pl.trail.length > 14) pl.trail.shift(); return true; }
      // reached the end of this hair: hop on (outward to a child, inward to the parent)
      const ks = pl.hair.kids.filter(grown), next = pl.dir > 0 ? ks[(Math.random() * ks.length) | 0] : pl.hair.parent;
      if (!next || ++pl.hops > 60) return false;
      pl.hair = next; pl.pos = pl.dir > 0 ? 0 : next.pts.length - 1; return true;
    });
  }

  // ---- drawing ----
  function strokeHair(ctx, h, frac, wt) {
    const m = Math.min(h.pts.length, Math.max(2, Math.round(h.pts.length * frac)));
    if (m < 2) return;
    ctx.globalAlpha = h.a; ctx.lineWidth = h.w * wt;
    ctx.beginPath(); ctx.moveTo(h.pts[0][0], h.pts[0][1]); for (let i = 1; i < m; i++) ctx.lineTo(h.pts[i][0], h.pts[i][1]); ctx.stroke();
  }
  function mkLayer(ink) {
    const d = p.pixelDensity(), c = document.createElement("canvas"); c.width = Math.round(W * d); c.height = Math.round(H * d);
    const x = c.getContext("2d"); x.setTransform(d, 0, 0, d, 0, 0); x.lineCap = "round"; x.lineJoin = "round"; x.strokeStyle = ink;
    return { c, x, ink, d };
  }
  // draws one set of hairs: finished ones onto its layer once, growing ones live
  function drawSet(ctx, set, ink, wt, alpha) {
    if (!set.layer || set.layer.ink !== ink || set.layer.d !== p.pixelDensity()) { set.layer = mkLayer(ink); set.cached = 0; }
    const t = env.t;
    while (set.cached < set.hairs.length && set.hairs[set.cached].born + set.hairs[set.cached].dur <= t) { strokeHair(set.layer.x, set.hairs[set.cached], 1, wt); set.cached++; }
    ctx.globalAlpha = alpha; ctx.drawImage(set.layer.c, 0, 0, W, H);
    for (let i = set.cached; i < set.hairs.length; i++) { const h = set.hairs[i]; if (t < h.born) continue; const a = h.a; h.a = a * alpha; strokeHair(ctx, h, Math.min(1, (t - h.born) / h.dur), wt); h.a = a; }
  }
  const wordSet = { hairs: word, layer: null, cached: 0 };
  const waveAlpha = (w) => { const age = env.t - w.t0; return age < LIFE ? 1 : Math.max(0, 1 - (age - LIFE) / FADE); };

  return {
    step(dt) {
      if (spread > 0 && env.t >= nextWave) { waves.push(makeWave(env.t)); nextWave += PERIOD; }
      for (let k = waves.length - 1; k >= 0; k--) if (waveAlpha(waves[k]) <= 0) waves.splice(k, 1);
      // signals: mostly outward from the word, some coming back toward it
      const rate = signals * 14;
      if (rate > 0 && env.t > 4 && env.t - lastSignal > 1 / rate) {
        lastSignal = env.t;
        const w = waves[(Math.random() * waves.length) | 0];
        if (w && Math.random() < 0.65) launch(w.roots[(Math.random() * w.roots.length) | 0], 1);
        else launch(randomHair(null), -1);
      }
      if (env.pointer.active && !env.pointer.down && env.t - lastHover > 0.35) { lastHover = env.t; for (let k = 0; k < 2; k++) { const h = randomHair({ x: env.pointer.x, y: env.pointer.y, r: C * 2 }); launch(h, Math.random() < 0.5 ? 1 : -1); } }
      stepPulses(dt);
    },
    pointerDown(x, y) { for (let k = 0; k < 30; k++) launch(randomHair({ x, y, r: C * 3 }), Math.random() < 0.6 ? 1 : -1); },
    command() {},
    status() { return env.t < 2.5 ? "the letters are weaving themselves from hair" : `alive · ${pulses.length} signals in the web · hover or click to send more`; },
    render(ctx, screen, ink) {
      const wt = S.weight ?? 1;
      ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = ink; ctx.fillStyle = ink;
      if (!screen) {   // export: every hair as a clean vector line, faded waves at their current strength
        for (const w of waves) { const a = waveAlpha(w); for (const h of w.hairs) if (env.t >= h.born) { const o = h.a; h.a = o * a; strokeHair(ctx, h, Math.min(1, (env.t - h.born) / h.dur), wt); h.a = o; } }
        for (const h of word) if (env.t >= h.born) strokeHair(ctx, h, Math.min(1, (env.t - h.born) / h.dur), wt);
        ctx.globalAlpha = 1; return;
      }
      for (const w of waves) drawSet(ctx, w, ink, wt, waveAlpha(w));
      drawSet(ctx, wordSet, ink, wt, 1);
      // signals: a soft halo, a fading trail and a bright head
      for (const pl of pulses) {
        const tr = pl.trail; if (!tr.length) continue;
        for (let k = 1; k < tr.length; k++) { ctx.globalAlpha = (k / tr.length) * 0.85; ctx.lineWidth = 1.6 * wt; ctx.beginPath(); ctx.moveTo(tr[k - 1][0], tr[k - 1][1]); ctx.lineTo(tr[k][0], tr[k][1]); ctx.stroke(); }
        const hd = tr[tr.length - 1];
        ctx.globalAlpha = 0.12; ctx.beginPath(); ctx.arc(hd[0], hd[1], 9, 0, 6.283); ctx.fill();
        ctx.globalAlpha = 0.3; ctx.beginPath(); ctx.arc(hd[0], hd[1], 4, 0, 6.283); ctx.fill();
        ctx.globalAlpha = 1; ctx.beginPath(); ctx.arc(hd[0], hd[1], 1.8, 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
    },
  };
}
