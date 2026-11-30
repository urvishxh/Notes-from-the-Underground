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
// Signs of life (each can be switched off):
//   breathing  slow bands of brightness roll outward from the word, as if the web inhales and exhales
//   flutter    the finest tips sway gently, as if touched by air
//   droplets   tiny water beads form on the hyphae, swell, glisten and shrink away (as mycelium really does)
//   fusion     where a new thread meets the web, a small knot flashes as they join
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

  // ---- what travels through the web ----
  // food: strings of tiny nutrient granules flowing slowly along a route from the far web back to the word
  // messages: a brightening that runs along the threads out from the word, splitting at every fork
  let flows = [], fronts = [], glow = [], lastFood = 0, lastMsg = 0, lastHover = -9;
  const grown = (h) => env.t >= h.born + h.dur;
  function route(h) {   // from this hair back to the word: its points, then its parent's, and so on
    const pts = []; let n = h, k = 0;
    while (n && k++ < 80) { for (let i = n.pts.length - 1; i >= 0; i -= 2) pts.push(n.pts[i]); n = n.parent; }
    return pts;
  }
  function randomHair(near, leaf) {
    for (let k = 0; k < 60; k++) {
      const w = waves[(Math.random() * waves.length) | 0]; if (!w) return null;
      const h = w.hairs[(Math.random() * w.hairs.length) | 0];
      if (!h || !grown(h) || (leaf && h.kids.length)) continue;
      if (near) { const q = h.pts[(h.pts.length / 2) | 0]; if (Math.hypot(q[0] - near.x, q[1] - near.y) > near.r) continue; }
      return h;
    }
    return null;
  }
  function sendFood(h) {
    if (!h) return; const pts = route(h); if (pts.length < 20) return;
    flows.push({ pts, pos: 0, speed: 0.9 + Math.random() * 0.6, n: 4 + ((Math.random() * 5) | 0), gap: 3 + Math.random() * 2 });
  }
  function sendMessage(h, budget) { if (h && grown(h)) fronts.push({ hair: h, pos: 0, budget: budget ?? 40 }); }
  function stepTravel(dt) {
    for (const fl of flows) fl.pos += fl.speed * dt * 14;
    flows = flows.filter((fl) => fl.pos - fl.n * fl.gap < fl.pts.length);
    const born = [];
    fronts = fronts.filter((fr) => {
      fr.pos += dt * 190 / STEP;
      if (fr.pos < fr.hair.pts.length + 10) return true;
      // reached a fork: the thread it crossed keeps a brief afterglow, and the message splits into every grown branch
      glow.push({ hair: fr.hair, t: env.t });
      const ks = fr.hair.kids.filter(grown);
      if (fr.budget > 0) for (const k of ks.slice(0, Math.max(1, Math.min(ks.length, fr.budget)))) born.push({ hair: k, pos: 0, budget: Math.floor((fr.budget - 1) / Math.max(1, ks.length)) + 1 });
      return false;
    });
    fronts.push(...born.slice(0, Math.max(0, 600 - fronts.length)));
    glow = glow.filter((g) => env.t - g.t < 1.6);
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
    while (set.cached < set.hairs.length && set.hairs[set.cached].born + set.hairs[set.cached].dur <= t) {
      const h = set.hairs[set.cached++];
      if (doFlutter && !h.kids.length && h.pts.length > 5 && (set.flut || (set.flut = [])).length < 240 && Math.random() < 0.3) { h.fl = Math.random() * 6.283; set.flut.push(h); continue; }
      strokeHair(set.layer.x, h, 1, wt);
      if (doFusion && set !== wordSet && !h.kids.length && Math.random() < 0.025 && flashes.length < 40) { const e = h.pts[h.pts.length - 1]; flashes.push({ x: e[0], y: e[1], t: env.t }); }
    }
    ctx.globalAlpha = alpha; ctx.drawImage(set.layer.c, 0, 0, W, H);
    // the finest tips sway: fixed at the base, moving more toward the tip
    if (set.flut) for (const h of set.flut) {
      const n = h.pts.length, a0 = h.pts[0], a1 = h.pts[n - 1], dx = a1[0] - a0[0], dy = a1[1] - a0[1], L = Math.hypot(dx, dy) || 1, nx = -dy / L, ny = dx / L;
      const amp = Math.min(6, L * 0.12);
      ctx.globalAlpha = h.a * alpha; ctx.lineWidth = h.w * wt; ctx.beginPath();
      for (let i = 0; i < n; i++) { const u = i / (n - 1), o = amp * u * u * Math.sin(t * 1.3 + h.fl + u * 2.2) + amp * 0.35 * u * Math.sin(t * 2.9 + h.fl * 2); const x = h.pts[i][0] + nx * o, y = h.pts[i][1] + ny * o; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
      ctx.stroke();
    }
    for (let i = set.cached; i < set.hairs.length; i++) { const h = set.hairs[i]; if (t < h.born) continue; const a = h.a; h.a = a * alpha; strokeHair(ctx, h, Math.min(1, (t - h.born) / h.dur), wt); h.a = a; }
  }
  const wordSet = { hairs: word, layer: null, cached: 0 };
  const doBreathe = S.breathe ?? true, doFlutter = S.flutter ?? true, doDrops = S.droplets ?? true, doFusion = S.fusion ?? true;
  let flashes = [], drops = [], lastDrop = 0;
  // breathing: a small mask (one value per page cell) of bands rolling outward from the word
  const maskC = document.createElement("canvas"); maskC.width = cw; maskC.height = ch;
  const maskX = maskC.getContext("2d"), maskImg = maskX.createImageData(cw, ch);
  let breath = null;
  function drawBreath(ctx, ink) {
    const t = env.t, swell = 0.65 + 0.35 * Math.sin(t * 0.45);
    for (let i = 0; i < dist.length; i++) { const d = Math.max(0, dist[i]), v = Math.pow(Math.max(0, Math.sin(d * 0.32 - t * 1.1)), 2) * swell * (0.5 + 0.5 * Math.exp(-d / 14)); maskImg.data[i * 4 + 3] = Math.round(255 * v); }
    maskX.putImageData(maskImg, 0, 0);
    if (!breath || breath.d !== p.pixelDensity()) breath = mkLayer(ink);
    const bx = breath.x;
    bx.save(); bx.setTransform(1, 0, 0, 1, 0, 0); bx.clearRect(0, 0, breath.c.width, breath.c.height); bx.restore();
    bx.globalCompositeOperation = "source-over";
    for (const w of waves) if (w.layer) { bx.globalAlpha = waveAlpha(w); bx.drawImage(w.layer.c, 0, 0, W, H); }
    if (wordSet.layer) { bx.globalAlpha = 1; bx.drawImage(wordSet.layer.c, 0, 0, W, H); }
    bx.globalAlpha = 1; bx.globalCompositeOperation = "destination-in"; bx.imageSmoothingEnabled = true; bx.drawImage(maskC, 0, 0, W, H);
    bx.globalCompositeOperation = "source-over";
    ctx.globalAlpha = 1; ctx.drawImage(breath.c, 0, 0, W, H);
  }
  // droplets sit on a point of a grown hair
  function spawnDrop() {
    const h = Math.random() < 0.25 ? word[(Math.random() * word.length) | 0] : randomHair(null, false);
    if (!h || !grown(h)) return;
    const q = h.pts[(Math.random() * h.pts.length) | 0];
    drops.push({ x: q[0], y: q[1], r: 1.8 + Math.pow(Math.random(), 2) * 4.2, t0: env.t, life: 6 + Math.random() * 8 });
  }
  const waveAlpha = (w) => { const age = env.t - w.t0; return age < LIFE ? 1 : Math.max(0, 1 - (age - LIFE) / FADE); };

  return {
    step(dt) {
      if (spread > 0 && env.t >= nextWave) { waves.push(makeWave(env.t)); nextWave += PERIOD; }
      for (let k = waves.length - 1; k >= 0; k--) if (waveAlpha(waves[k]) <= 0) waves.splice(k, 1);
      if (signals > 0 && env.t > 4) {
        if (env.t - lastFood > 1 / (signals * 6)) { lastFood = env.t; sendFood(randomHair(null, true)); }
        if (env.t - lastMsg > 1 / (signals * 0.9)) { lastMsg = env.t; const w = waves[(Math.random() * waves.length) | 0]; if (w) sendMessage(w.roots[(Math.random() * w.roots.length) | 0], 50); }
      }
      if (env.pointer.active && !env.pointer.down && env.t - lastHover > 0.5) { lastHover = env.t; sendMessage(randomHair({ x: env.pointer.x, y: env.pointer.y, r: C * 2 }), 25); }
      stepTravel(dt);
      if (doDrops && env.t > 3 && env.t - lastDrop > 0.25 && drops.length < 110) { lastDrop = env.t; spawnDrop(); }
      drops = drops.filter((d) => env.t - d.t0 < d.life);
      flashes = flashes.filter((f) => env.t - f.t < 1.2);
    },
    pointerDown(x, y) { for (let k = 0; k < 6; k++) sendMessage(randomHair({ x, y, r: C * 2.5 }), 60); for (let k = 0; k < 8; k++) sendFood(randomHair({ x, y, r: C * 4 }, true)); },
    command() {},
    status() { return env.t < 2.5 ? "the letters are weaving themselves from hair" : `alive · food flowing to the word · ${fronts.length ? "a message is spreading" : "listening"} · hover or click to send a message`; },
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
      if (doBreathe) drawBreath(ctx, ink);
      // fusion: a small knot flashes where a thread joins the web
      for (const fx of flashes) {
        const k = (env.t - fx.t) / 1.2;
        ctx.globalAlpha = 0.5 * (1 - k); ctx.lineWidth = 0.8; ctx.beginPath(); ctx.arc(fx.x, fx.y, 1.5 + 7 * Math.sqrt(k), 0, 6.283); ctx.stroke();
        ctx.globalAlpha = 0.9 * (1 - k) * (1 - k); ctx.beginPath(); ctx.arc(fx.x, fx.y, 1.8, 0, 6.283); ctx.fill();
      }
      // droplets: swell, glisten, then shrink away
      for (const d of drops) {
        const u = (env.t - d.t0) / d.life, g = u < 0.4 ? Math.sin((u / 0.4) * Math.PI / 2) : u > 0.85 ? 1 - (u - 0.85) / 0.15 : 1, r = d.r * g;
        if (r < 0.3) continue;
        ctx.globalAlpha = 0.14; ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, 6.283); ctx.fill();
        ctx.globalAlpha = 0.25; ctx.lineWidth = 0.5; ctx.beginPath(); ctx.arc(d.x + r * 0.2, d.y + r * 0.25, r * 0.7, 0.2, 1.9); ctx.stroke();   // a faint inner reflection
        ctx.globalAlpha = 0.5; ctx.lineWidth = 0.6; ctx.beginPath(); ctx.arc(d.x, d.y, r, 0, 6.283); ctx.stroke();
        ctx.globalAlpha = 0.95 * g; ctx.beginPath(); ctx.arc(d.x - r * 0.35, d.y - r * 0.35, Math.max(0.4, r * 0.28), 0, 6.283); ctx.fill();
      }
      // messages: the thread itself brightens as the message runs along it
      for (const g of glow) {
        const k = 1 - (env.t - g.t) / 1.6, pts = g.hair.pts;
        ctx.globalAlpha = 0.55 * k * k; ctx.lineWidth = 1.1 * wt;
        ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]); ctx.stroke();
      }
      ctx.lineWidth = 1.6 * wt;
      for (const fr of fronts) {
        const pts = fr.hair.pts, e = Math.min(pts.length - 1, Math.floor(fr.pos)), b = 0;
        if (e - b < 1) continue;
        for (let k = b + 1; k <= e; k++) { ctx.globalAlpha = (0.35 + 0.6 * ((k - b) / (e - b))) * Math.min(1, (pts.length + 10 - fr.pos) / 10 + 0.3); ctx.beginPath(); ctx.moveTo(pts[k - 1][0], pts[k - 1][1]); ctx.lineTo(pts[k][0], pts[k][1]); ctx.stroke(); }
      }
      // food: tiny granules in a string, moving steadily toward the word
      for (const fl of flows) {
        const L = fl.pts.length;
        for (let k = 0; k < fl.n; k++) {
          const at = fl.pos - k * fl.gap, i0 = Math.floor(at); if (i0 < 0 || i0 >= L) continue;
          const q = fl.pts[i0], edge = Math.min(1, at / 6, (L - at) / 6);
          ctx.globalAlpha = 0.75 * edge; ctx.beginPath(); ctx.arc(q[0], q[1], 1.15 * wt, 0, 6.283); ctx.fill();
        }
      }
      ctx.globalAlpha = 1;
    },
  };
}
