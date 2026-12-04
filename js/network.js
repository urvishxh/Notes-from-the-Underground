// Mycelium Lab · network (no type)
// ------------------------------------------------------------------
// A fungus on a blank page: spores germinate, hyphae grow from their tips, branch, avoid crowded ground
// and fuse where colonies meet, until the page is one network. Then it stays alive: messages ripple out
// through the threads from one point, travelling hop by hop and splitting at every fork, lighting the
// threads they pass (no dots). Hover sends a small message; click sends a big one.
//   Spores · Branching · Messages
function createNetworkLiveEngine(env, S) {
  const p = env.p, W = env.W, H = env.H;
  const nSp = Math.round(2 + 10 * (S.density ?? 0.4)), br = 0.015 + 0.06 * (S.spread ?? 0.5), life = S.extra ?? 0.6;
  const STEP = 4, HC = 8, MAXN = 32000, DT = 1 / 16;   // about 64 px per second: the growth is easy to watch
  const nodes = [], adj = [], hash = new Map();
  const key = (x, y) => ((x / HC) | 0) + "," + ((y / HC) | 0);
  const near = (x, y, r, fn) => { const c0 = ((x - r) / HC) | 0, c1 = ((x + r) / HC) | 0, r0 = ((y - r) / HC) | 0, r1 = ((y + r) / HC) | 0; for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) { const b = hash.get(cx + "," + cy); if (b) for (const n of b) fn(n); } };
  function add(x, y, parent, tip, born) {
    const n = { x, y, parent, tip, born, id: nodes.length };
    nodes.push(n); adj.push([]);
    if (parent) { adj[n.id].push(parent.id); adj[parent.id].push(n.id); }
    const k = key(x, y); let b = hash.get(k); if (!b) hash.set(k, (b = [])); b.push(n);
    return n;
  }
  // ---- grow the whole network once (each piece knows when it is born) ----
  let tipSeq = 0; const tips = [];
  for (let k = 0; k < nSp; k++) {
    const x = W * (0.1 + 0.8 * Math.random()), y = H * (0.1 + 0.8 * Math.random()), t0 = Math.random() * 4;
    const root = add(x, y, null, -1, t0);
    for (let m = 0; m < 7; m++) tips.push({ node: root, h: (m / 7) * 6.283 + Math.random() * 0.5, turn: 0, id: tipSeq++, t: t0, len: 0 });
  }
  let guard = 0;
  while (tips.length && nodes.length < MAXN && guard++ < 600000) {
    const tp = tips.shift(), { x, y } = tp.node;
    tp.turn = tp.turn * 0.85 + (Math.random() - 0.5) * 0.07; let h = tp.h + tp.turn;
    let rx = 0, ry = 0;
    near(x, y, STEP * 4, (n) => { if (n.tip === tp.id) return; const dx = x - n.x, dy = y - n.y, d = Math.hypot(dx, dy) || 1; rx += dx / d / d; ry += dy / d / d; });
    if (rx || ry) { let da = Math.atan2(ry, rx) - h; da = Math.atan2(Math.sin(da), Math.cos(da)); h += da * Math.min(0.25, Math.hypot(rx, ry) * STEP); }
    tp.h = h;
    const nx = x + Math.cos(h) * STEP, ny = y + Math.sin(h) * STEP;
    if (nx < 3 || ny < 3 || nx > W - 3 || ny > H - 3) continue;
    let fuse = null, crowd = 0;
    near(nx, ny, STEP * 1.6, (n) => { if (n.tip === tp.id || n === tp.node || n === tp.node.parent) return; crowd++; if (!fuse && tp.len > 8 && Math.hypot(n.x - nx, n.y - ny) < STEP * 0.9) fuse = n; });
    if (fuse) { adj[tp.node.id].push(fuse.id); adj[fuse.id].push(tp.node.id); if (Math.random() < 0.75) continue; }   // anastomosis
    if (crowd > 3 && tp.len > 6) continue;
    tp.t += DT; tp.len++;
    tp.node = add(nx, ny, tp.node, tp.id, tp.t);
    tips.push(tp);
    if (Math.random() < br && tips.length < 900) tips.push({ node: tp.node, h: h + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.6), turn: 0, id: tipSeq++, t: tp.t, len: 0 });
  }
  const order = nodes.filter((n) => n.parent).sort((a, b) => a.born - b.born);
  const END = order.length ? order[order.length - 1].born : 0;

  // ---- messages: a wave travelling hop by hop through the threads ----
  let waves = [], lastWave = 0, lastHover = -9;
  function wave(from, size) {
    if (!from || from.born > env.t) return;
    const hop = new Map([[from.id, 0]]), q = [from.id];
    for (let i = 0; i < q.length && q.length < size; i++) for (const j of adj[q[i]]) if (!hop.has(j) && nodes[j].born <= env.t) { hop.set(j, hop.get(q[i]) + 1); q.push(j); }
    waves.push({ hop, t0: env.t, max: hop.get(q[q.length - 1]) || 1 });
  }
  const nearest = (x, y) => { let best = null, bd = 40; near(x, y, 40, (n) => { const d = Math.hypot(n.x - x, n.y - y); if (d < bd && n.born <= env.t) { bd = d; best = n; } }); return best; };
  const SPEED = 55;   // hops per second

  let layer = null, cached = 0;
  return {
    step() {
      const t = env.t;
      if (life > 0.02 && t > 4 && t - lastWave > 1 / (life * 1.2) && waves.length < 6) { lastWave = t; for (let k = 0; k < 20; k++) { const n = nodes[(Math.random() * nodes.length) | 0]; if (n.born <= t) { wave(n, 6000); break; } } }
      if (env.pointer.active && !env.pointer.down && t - lastHover > 0.9) { lastHover = t; wave(nearest(env.pointer.x, env.pointer.y), 1500); }
      waves = waves.filter((w) => (t - w.t0) * SPEED < w.max + 30);
    },
    pointerDown(x, y) { wave(nearest(x, y), 20000); },
    command() {},
    status() { return env.t < END ? "the network is growing" : "alive · messages travel through it · hover or click to send one"; },
    render(ctx, screen, ink) {
      const t = env.t, wt = S.weight ?? 1;
      ctx.lineCap = "round"; ctx.strokeStyle = ink;
      if (!screen) {
        ctx.globalAlpha = 0.55; ctx.lineWidth = 0.7 * wt; ctx.beginPath();
        for (const n of order) { if (n.born > t) break; ctx.moveTo(n.parent.x, n.parent.y); ctx.lineTo(n.x, n.y); }
        ctx.stroke();
      } else {
        const d = p.pixelDensity();
        if (!layer || layer.ink !== ink || layer.d !== d) { const c = document.createElement("canvas"); c.width = Math.round(W * d); c.height = Math.round(H * d); const x = c.getContext("2d"); x.setTransform(d, 0, 0, d, 0, 0); x.lineCap = "round"; x.strokeStyle = ink; x.globalAlpha = 0.55; x.lineWidth = 0.7 * wt; layer = { c, x, ink, d }; cached = 0; }
        if (cached < order.length && order[cached].born <= t) {
          layer.x.beginPath();
          while (cached < order.length && order[cached].born <= t) { const n = order[cached++]; layer.x.moveTo(n.parent.x, n.parent.y); layer.x.lineTo(n.x, n.y); }
          layer.x.stroke();
        }
        ctx.globalAlpha = 1; ctx.drawImage(layer.c, 0, 0, W, H);
      }
      // messages: the threads light up as the wave passes, with a fading trail behind it
      ctx.active = true;
      for (const w of waves) {
        const front = (t - w.t0) * SPEED;
        for (const [lo, al, lw] of [[18, 0.25, 1.0], [6, 0.6, 1.4], [2, 1, 1.9]]) {
          ctx.globalAlpha = al; ctx.lineWidth = lw * wt; ctx.beginPath();
          for (const [id, h] of w.hop) { const dd = front - h; if (dd < 0 || dd > lo) continue; const n = nodes[id]; for (const j of adj[id]) if (w.hop.get(j) === h - 1) { const m = nodes[j]; ctx.moveTo(m.x, m.y); ctx.lineTo(n.x, n.y); } }
          ctx.stroke();
        }
      }
      ctx.active = false; ctx.globalAlpha = 1;
    },
  };
}
