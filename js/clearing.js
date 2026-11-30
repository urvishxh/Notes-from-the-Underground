// Mycelium Lab · clearing (type)
// ------------------------------------------------------------------
// The word as a clearing in the mycelium. Colonies start at a few spots on the page and spread outward
// ring by ring as dense, cottony hair. They refuse to grow into the letters: tips that reach a letter
// stop, or turn and run along its edge, so hyphae pile up around every letterform and the word appears
// as a clean void in the felt.
//   Density   how cottony the felt is
//   Colonies  how many colonies start on the page (few big fronts or many small ones)
//   Edge      0 keeps a clean gap around the letters; higher lets the hyphae press in and creep over the edge
// Grown hairs are drawn once onto a cached layer, so it stays smooth.
function createClearingEngine(env, S, geo) {
  const p = env.p, W = env.W, H = env.H, f = geo.fontPx;
  const dens = S.density ?? 0.6, edge = S.edge ?? 0.35, nCol = Math.round(2 + 22 * (S.colonies ?? 0.3));
  const STEP = Math.max(1.6, f / 120), curl = 0.09;
  // distance from every spot to the nearest letter (coarse grid), to keep the clearing clean
  // (a two-pass chamfer distance on a fine grid, so the gap around each letter follows its curves smoothly)
  const G = 2, gw = Math.ceil(W / G), gh = Math.ceil(H / G), dist = new Float32Array(gw * gh).fill(1e9);
  for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) if (geo.inside(x * G + G / 2, y * G + G / 2)) dist[y * gw + x] = 0;
  { const D = G * Math.SQRT2;
    for (let y = 0; y < gh; y++) for (let x = 0; x < gw; x++) { const i = y * gw + x; let d = dist[i]; if (x > 0) d = Math.min(d, dist[i - 1] + G); if (y > 0) { d = Math.min(d, dist[i - gw] + G); if (x > 0) d = Math.min(d, dist[i - gw - 1] + D); if (x < gw - 1) d = Math.min(d, dist[i - gw + 1] + D); } dist[i] = d; }
    for (let y = gh - 1; y >= 0; y--) for (let x = gw - 1; x >= 0; x--) { const i = y * gw + x; let d = dist[i]; if (x < gw - 1) d = Math.min(d, dist[i + 1] + G); if (y < gh - 1) { d = Math.min(d, dist[i + gw] + G); if (x < gw - 1) d = Math.min(d, dist[i + gw + 1] + D); if (x > 0) d = Math.min(d, dist[i + gw - 1] + D); } dist[i] = d; } }
  const dAt = (x, y) => { const X = Math.min(gw - 1, Math.max(0, (x / G) | 0)), Y = Math.min(gh - 1, Math.max(0, (y / G) | 0)); return dist[Y * gw + X]; };
  const margin = f * 0.035 * (1 - edge * 1.6);   // can go below zero: the hyphae creep over the outline
  const blocked = (x, y) => geo.inCounter(x, y) ? margin > 0 || Math.random() > edge * 0.2 : margin >= 0 ? dAt(x, y) < margin : geo.inside(x, y) && Math.random() > edge * 0.35;

  const hairs = [];
  // one hair: grows from (x, y) along ang; at the letters it stops, or turns and runs along the edge
  function hair(x, y, ang, len, w, a, born, depth) {
    const pts = [[x, y]]; let h = ang, turn = 0, hugged = 0;
    const n = Math.max(3, Math.round(len / STEP));
    for (let s = 0; s < n; s++) {
      turn = turn * 0.8 + (Math.random() - 0.5) * curl; h += turn;
      let nx = x + Math.cos(h) * STEP, ny = y + Math.sin(h) * STEP;
      if (nx < 0 || ny < 0 || nx > W || ny > H) break;
      if (blocked(nx, ny)) {
        if (hugged > 14 || Math.random() < 0.35) break;
        let ok = false;   // turn along the letter's edge
        for (let k = 1; k <= 8 && !ok; k++) for (const sg of [1, -1]) { const h2 = h + sg * k * 0.25, tx = x + Math.cos(h2) * STEP, ty = y + Math.sin(h2) * STEP; if (!blocked(tx, ty)) { h = h2; nx = tx; ny = ty; ok = true; break; } }
        if (!ok) break; hugged++;
      }
      x = nx; y = ny; pts.push([x, y]);
    }
    if (pts.length < 2) return;
    const dur = 0.3 + pts.length * 0.02;
    hairs.push({ pts, w, a: a * (hugged ? 1.5 : 1), born, dur });
    if (depth > 0 && pts.length > 4) for (let k = 0; k < 2; k++) { const at = pts[Math.max(1, Math.round(pts.length * p.random(0.4, 1)) - 1)]; hair(at[0], at[1], h + p.random(-0.6, 0.6), len * p.random(0.55, 0.8), w * 0.8, a * 0.85, born + dur * 0.6, depth - 1); }
  }

  // colonies spread outward through a grid of cells, ring after ring, never through the letters
  const C = Math.max(16, f * 0.09), cw = Math.ceil(W / C), ch = Math.ceil(H / C);
  const cd = new Int16Array(cw * ch).fill(-1), from = new Int32Array(cw * ch).fill(-1), q = [];
  const free = (i) => dAt((i % cw + 0.5) * C, (((i / cw) | 0) + 0.5) * C) > Math.max(0, margin) + C * 0.3;
  for (let k = 0, tries = 0; k < nCol && tries < 500; tries++) { const i = (Math.random() * cw * ch) | 0; if (cd[i] < 0 && free(i)) { cd[i] = 0; q.push(i); k++; } }
  const N8 = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [-1, 1], [1, -1], [-1, -1]];
  for (let h = 0; h < q.length; h++) { const i = q[h], x = i % cw, y = (i / cw) | 0; p.shuffle(N8, true); for (const [dx, dy] of N8) { const X = x + dx, Y = y + dy; if (X < 0 || Y < 0 || X >= cw || Y >= ch) continue; const j = Y * cw + X; if (cd[j] < 0) { cd[j] = cd[i] + 1; from[j] = i; q.push(j); } } }
  const ring = 0.22;
  for (let j = 0; j < cd.length; j++) {
    if (cd[j] < 0) continue;
    const cx = (j % cw + 0.5) * C, cy = (((j / cw) | 0) + 0.5) * C, born = 0.3 + cd[j] * ring * p.random(0.85, 1.2);
    if (cd[j] === 0) { for (let k = 0; k < 18; k++) hair(cx, cy, (k / 18) * 6.283, C * p.random(1, 2), 0.8, 0.5, born, 2); continue; }   // the spot where a colony starts
    const i = from[j], ox = (i % cw + 0.5) * C, oy = (((i / cw) | 0) + 0.5) * C, ang = Math.atan2(cy - oy, cx - ox);
    const n = 1 + Math.round(dens * 2.5);
    for (let k = 0; k < n; k++) hair(ox + p.random(-C / 3, C / 3), oy + p.random(-C / 3, C / 3), ang + p.random(-0.5, 0.5), C * p.random(1.2, 2.2), p.random(0.45, 0.8), p.random(0.22, 0.4), born + Math.random() * 0.3, 2 + (Math.random() < dens ? 1 : 0));
    // where the front meets a letter, extra hairs pile up against its edge
    if (dAt(cx, cy) < C * 1.6) for (let k = 0; k < 2 + Math.round(4 * dens); k++) hair(cx + p.random(-C / 2, C / 2), cy + p.random(-C / 2, C / 2), ang + p.random(-0.8, 0.8), C * p.random(0.8, 1.6), 0.6, 0.4, born + 0.2 + Math.random() * 0.4, 1);
  }
  hairs.sort((a, b) => a.born + a.dur - (b.born + b.dur));
  const end = hairs.length ? hairs[hairs.length - 1].born + hairs[hairs.length - 1].dur : 0;

  function strokeHair(ctx, h, frac, wt) {
    const m = Math.min(h.pts.length, Math.max(2, Math.round(h.pts.length * frac))); if (m < 2) return;
    ctx.globalAlpha = Math.min(1, h.a); ctx.lineWidth = h.w * wt;
    ctx.beginPath(); ctx.moveTo(h.pts[0][0], h.pts[0][1]); for (let i = 1; i < m; i++) ctx.lineTo(h.pts[i][0], h.pts[i][1]); ctx.stroke();
  }
  let layer = null, cached = 0;
  return {
    step() {},
    pointerDown(x, y) { const t = env.t; for (let k = 0; k < 16; k++) hair(x, y, (k / 16) * 6.283, f * 0.15, 0.8, 0.5, t + k * 0.02, 3); hairs.sort((a, b) => a.born + a.dur - (b.born + b.dur)); layer = null; },
    command() {},
    status() { return env.t < end ? "colonies spreading" : "the word is a clearing in the mycelium"; },
    render(ctx, screen, ink) {
      const wt = S.weight ?? 1, t = env.t;
      ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = ink; ctx.fillStyle = ink;
      if (!screen) {
        for (const h of hairs) if (t >= h.born) { ctx.active = t < h.born + h.dur; strokeHair(ctx, h, Math.min(1, (t - h.born) / h.dur), wt); }
        ctx.active = false; ctx.globalAlpha = 1; return;
      }
      const d = p.pixelDensity();
      if (!layer || layer.ink !== ink || layer.d !== d) { const c = document.createElement("canvas"); c.width = Math.round(W * d); c.height = Math.round(H * d); const x = c.getContext("2d"); x.setTransform(d, 0, 0, d, 0, 0); x.lineCap = "round"; x.strokeStyle = ink; layer = { c, x, ink, d }; cached = 0; }
      while (cached < hairs.length && hairs[cached].born + hairs[cached].dur <= t) strokeHair(layer.x, hairs[cached++], 1, wt);
      ctx.globalAlpha = 1; ctx.drawImage(layer.c, 0, 0, W, H);
      for (let i = cached; i < hairs.length; i++) { const h = hairs[i]; if (t >= h.born) strokeHair(ctx, h, Math.min(1, (t - h.born) / h.dur), wt); }
      ctx.globalAlpha = 1;
    },
  };
}
