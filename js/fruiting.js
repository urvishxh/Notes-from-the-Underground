// Mycelium Lab · fruiting (no type): the network beneath a mushroom
// ------------------------------------------------------------------
// A single spore point under the soil grows a fan of mycelium down into the page:
//   cords      thick ropes of hyphae fan out from the centre, nearly flat near the surface, sinking
//              deeper as they go, forking and thinning (Cords)
//   feathers   along the cords dense feathery tufts grow out, like little ferns: where the fungus has
//              found food it branches hard into a brush of fine hairs (Feathering)
//   foragers   where a cord runs out it carries on as fine, wandering single threads that search
//              down towards the bottom of the page (Reach)
//   fruiting   once the network is big enough a bundle of threads rises to the surface and a small
//              mushroom forms: the fruit of everything below it
//   feeding    then it stays alive: food gathered at the tips flows up the threads into the mushroom,
//              lighting the path it takes. Click a thread to send food up from there.
function createFruitingEngine(env, S) {
  const p = env.p, W = env.W, H = env.H;
  const nCords = Math.round(5 + 14 * (S.density ?? 0.5)), feather = S.spread ?? 0.5, reach = S.extra ?? 0.6;
  const sc = Math.max(0.6, Math.min(W, H) / 900);
  const R = Math.random, TAU = Math.PI * 2, DOWN = Math.PI / 2;
  const wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const MAXS = 90000, V = Math.hypot(W, H) / 20;   // a cord grows at about a twentieth of the page diagonal per second
  // mushroom and the spore point below it
  const ms = Math.max(6, Math.min(W, H) * 0.02), mx = W / 2;
  const capTop = H * 0.025, capBot = capTop + ms * 0.95, stemBot = capBot + ms * 2.2, rootY = Math.max(stemBot + ms * 3, H * 0.18);
  const segs = [];   // { x1, y1, x2, y2, w, k (0 cord, 1 feather, 2 forager), born, par, len }
  const add = (x1, y1, x2, y2, w, k, born, par, len) => { segs.push({ x1, y1, x2, y2, w, k, born, par, len }); return segs.length - 1; };

  // ---- feathers: a fern-like brush of fine hairs along a short axis ----
  function plume(x, y, b, L, born, depth) {
    const st = 1.8 * sc, n = Math.max(4, Math.round(L / st)); let a = b, curv = (R() - 0.5) * 0.03;
    for (let i = 0; i < n && segs.length < MAXS; i++) {
      const u = i / n, nx = x + Math.cos(a) * st, ny = y + Math.sin(a) * st, tb = born + (i * st) / V * 1.6;
      add(x, y, nx, ny, 0.7 * sc * (1 - u * 0.6), 1, tb, -1, 0);
      const prof = Math.sin(Math.PI * (0.12 + 0.88 * u)) * (1 - 0.45 * u);
      for (const sd of [-1, 1]) {
        if (R() < 0.08) continue;
        let hx = nx, hy = ny, ha = a + sd * (0.45 + R() * 0.45);
        const hl = L * 0.46 * prof * (0.55 + R() * 0.55), hs = hl / 3;
        for (let j = 0; j < 3; j++) { const ex = hx + Math.cos(ha) * hs, ey = hy + Math.sin(ha) * hs; add(hx, hy, ex, ey, 0.45 * sc, 1, tb + j * 0.04, -1, 0); hx = ex; hy = ey; ha += -sd * 0.12 + (R() - 0.5) * 0.25; }
      }
      if (depth < 2 && i > 2 && R() < 0.04 + 0.05 * feather) plume(nx, ny, a + (R() < 0.5 ? -1 : 1) * (0.5 + R() * 0.5), L * (0.35 + R() * 0.3), tb, depth + 1);
      a += curv + (R() - 0.5) * 0.06; x = nx; y = ny;
    }
  }

  // ---- foragers: fine searching threads that wander down the page ----
  function forager(x, y, a, born, par, len, budget) {
    const st = 3 * sc; let turn = 0, n = 0;
    const maxN = (H * (0.15 + 0.85 * reach) * (0.4 + R() * 0.7)) / st;
    while (n++ < maxN && segs.length < MAXS) {
      turn = turn * 0.75 + (R() - 0.5) * 0.11; a += turn + wrap(DOWN - a) * 0.035;
      const nx = x + Math.cos(a) * st, ny = y + Math.sin(a) * st;
      if (nx < 2 || nx > W - 2 || ny > H - 2 || ny < rootY - H * 0.05) break;
      par = add(x, y, nx, ny, 0.5 * sc, 2, born + len / V, par, len); len += st; x = nx; y = ny;
      if (budget > 0 && R() < 0.007) { budget--; forager(x, y, a + (R() < 0.5 ? -1 : 1) * (0.4 + R() * 0.5), born, par, len, budget); }
    }
  }

  // ---- cords: thick ropes fanning out from the spore point ----
  const stack = [];
  for (let i = 0; i < nCords; i++) {
    const u = (i + 0.5 + (R() - 0.5) * 0.7) / nCords, a = DOWN + (u - 0.5) * Math.PI * 1.06;
    stack.push({ x: mx + (R() - 0.5) * 6 * sc, y: rootY, a, w: (1.4 + R() * 1.6) * sc, par: -1, len: 0, gen: 0 });
  }
  while (stack.length && segs.length < MAXS) {
    const tp = stack.pop(); let { x, y, a, w, par, len, gen } = tp, turn = 0, run = 0;
    const flat = Math.abs(wrap(a - DOWN)) / (Math.PI / 2);   // 1 = heading sideways
    const maxRun = Math.max(H * (0.2 + 0.45 * R()), flat * W * (0.35 + 0.25 * R())) * Math.pow(0.72, gen), st = 3 * sc;
    const g = gen ? 0.003 + 0.008 * gen : 0.0006 + 0.004 * (1 - flat);
    while (segs.length < MAXS) {
      turn = turn * 0.7 + (R() - 0.5) * 0.06; a += turn + wrap(DOWN - a) * g;
      if (y < rootY - H * 0.04) a += wrap(DOWN - a) * 0.08;   // do not climb out of the soil
      const nx = x + Math.cos(a) * st, ny = y + Math.sin(a) * st;
      if (nx < 2 || nx > W - 2 || ny > H - 2) break;
      par = add(x, y, nx, ny, w, 0, len / V, par, len); len += st; run += st; x = nx; y = ny;
      w *= 0.9992;
      if (w > 0.7 * sc && R() < 0.011) { stack.push({ x, y, a: a + (R() < 0.5 ? -1 : 1) * (0.3 + R() * 0.55), w: w * 0.68, par, len, gen: gen + 1 }); w *= 0.9; }
      if (R() < 0.003 + 0.016 * feather * (gen ? 1 : 0.6)) plume(x, y, a + (R() - 0.5) * 1.0 + (R() < 0.3 ? (R() < 0.5 ? -1 : 1) * 0.7 : 0), (35 + R() * 110) * sc * (0.5 + 0.9 * feather), len / V + 0.2, 0);
      if (run > maxRun) break;
    }
    const k = Math.round(R() * 0.6 + reach * 1.4);   // the cord runs out into fine searching threads
    for (let i = 0; i < k; i++) forager(x, y, a + (R() - 0.5) * 0.9, 0, par, len, 2);
  }
  const END = segs.reduce((m, s) => Math.max(m, s.born), 0);

  // ---- fruiting: a bundle of threads rises to the surface, then the mushroom forms ----
  const F0 = Math.max(4, END * 0.55), F1 = F0 + 2, F2 = F1 + 2.2;
  const bundle = [];
  for (let b = 0; b < 9; b++) {
    const ids = [], ox = (R() - 0.5) * ms * 0.7, ph = R() * TAU, n = 24; let par = -1, len = 0;
    for (let i = 0; i < n; i++) {
      const u0 = i / n, u1 = (i + 1) / n, f = (u) => [mx + ox * (1 - u) * (1 - u) + Math.sin(u * 7 + ph) * ms * 0.08 * (1 - u), rootY + (stemBot - rootY) * u];
      const [x1, y1] = f(u0), [x2, y2] = f(u1);
      par = add(x1, y1, x2, y2, 0.75 * sc, 0, F0 + (F1 - F0) * u1, par, len); len += Math.hypot(x2 - x1, y2 - y1); ids.push(par);
    }
    bundle.push(ids);
  }
  // draw order: by birth
  const order = segs.map((_, i) => i).sort((i, j) => segs[i].born - segs[j].born);
  const STY = [[0.92, 1], [0.42, 1], [0.5, 1]];
  const strokeAll = (ctx, list, wt) => {
    const groups = new Map();
    for (const i of list) { const s = segs[i], wq = Math.max(0.3, Math.round(s.w * 4) / 4), key = s.k * 1000 + wq; let b = groups.get(key); if (!b) groups.set(key, (b = { k: s.k, w: wq, l: [] })); b.l.push(s); }
    for (const b of groups.values()) { ctx.globalAlpha = STY[b.k][0]; ctx.lineWidth = b.w * wt; ctx.beginPath(); for (const s of b.l) { ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); } ctx.stroke(); }
  };

  // ---- feeding: food flows from a tip up the threads into the mushroom ----
  let flows = [], lastFlow = 0;
  const PS = Math.hypot(W, H) / 3.5;
  function flow(i) {
    if (i < 0 || segs[i].born > env.t) return;
    const path = []; let L = 0;
    while (i >= 0) { const s = segs[i]; path.push([i, L]); L += Math.hypot(s.x2 - s.x1, s.y2 - s.y1); i = s.par; }
    if (env.t > F1) for (const id of bundle[(R() * bundle.length) | 0]) { const s = segs[id]; path.push([id, L]); L += Math.hypot(s.x2 - s.x1, s.y2 - s.y1); }
    flows.push({ path, t0: env.t, L });
  }
  const threads = []; for (let i = 0; i < segs.length; i++) if (segs[i].k === 2 && segs[i].par >= 0) threads.push(i);
  const nearest = (x, y) => { let best = -1, bd = 30 * sc; for (let i = 0; i < segs.length; i++) { const s = segs[i]; if (s.k === 1 || s.born > env.t) continue; const d = Math.hypot(s.x2 - x, s.y2 - y); if (d < bd) { bd = d; best = i; } } return best; };

  let layer = null, cached = 0;
  return {
    step() {
      const t = env.t;
      if (t > 5 && t - lastFlow > 0.7 && flows.length < 8 && threads.length) { lastFlow = t; for (let k = 0; k < 20; k++) { const i = threads[(R() * threads.length) | 0]; if (segs[i].born <= t) { flow(i); break; } } }
      flows = flows.filter((f) => (t - f.t0) * PS < f.L + 120);
    },
    pointerDown(x, y) { flow(nearest(x, y)); },
    command() {},
    status() { const t = env.t; return t < F0 ? "the mycelium is spreading underground" : t < F2 ? "fruiting · a mushroom is forming" : "alive · food flows up the threads into the mushroom · click a thread to send some"; },
    render(ctx, screen, ink) {
      const t = env.t, wt = S.weight ?? 1;
      ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = ink; ctx.fillStyle = ink;
      if (!screen) {
        const list = []; for (const i of order) { if (segs[i].born > t) break; list.push(i); }
        strokeAll(ctx, list, wt);
      } else {
        const d = p.pixelDensity();
        if (!layer || layer.ink !== ink || layer.d !== d) { const c = document.createElement("canvas"); c.width = Math.round(W * d); c.height = Math.round(H * d); const x = c.getContext("2d"); x.setTransform(d, 0, 0, d, 0, 0); x.lineCap = "round"; x.lineJoin = "round"; x.strokeStyle = ink; layer = { c, x, ink, d }; cached = 0; }
        const list = []; while (cached < order.length && segs[order[cached]].born <= t) list.push(order[cached++]);
        if (list.length) strokeAll(layer.x, list, wt);
        ctx.globalAlpha = 1; ctx.drawImage(layer.c, 0, 0, W, H);
      }
      // the mushroom: grows up out of the bundle once the network below is big enough
      if (t > F1) {
        const gr = Math.min(1, (t - F1) / (F2 - F1)), e = gr * gr * (3 - 2 * gr), s = ms * (0.25 + 0.75 * e);
        const cb = stemBot - (stemBot - capBot) * e, ct = cb - s * 0.95, sw = s * 0.16;
        ctx.globalAlpha = Math.min(1, gr * 2);
        ctx.beginPath();   // stem, flaring into the bundle at the bottom
        ctx.moveTo(mx - sw, cb); ctx.quadraticCurveTo(mx - sw * 0.8, (cb + stemBot) / 2, mx - sw * 2.2, stemBot);
        ctx.lineTo(mx + sw * 2.2, stemBot); ctx.quadraticCurveTo(mx + sw * 0.8, (cb + stemBot) / 2, mx + sw, cb); ctx.closePath(); ctx.fill();
        ctx.beginPath();   // cap: a soft dome
        ctx.moveTo(mx - s, cb); ctx.quadraticCurveTo(mx - s * 0.98, ct, mx, ct); ctx.quadraticCurveTo(mx + s * 0.98, ct, mx + s, cb);
        ctx.quadraticCurveTo(mx, cb - s * 0.18, mx - s, cb); ctx.closePath(); ctx.fill();
        ctx.beginPath(); ctx.moveTo(mx - sw * 1.6, cb + s * 0.35); ctx.lineTo(mx + sw * 1.6, cb + s * 0.35); ctx.lineWidth = sw * 0.5; ctx.stroke();   // ring
      }
      // feeding: the stretch of thread carrying food lights up, with a fading trail behind it
      ctx.active = true;
      for (const f of flows) {
        const front = (t - f.t0) * PS;
        for (const [lo, al, lw] of [[110, 0.22, 1.0], [40, 0.55, 1.5], [12, 1, 2.1]]) {
          ctx.globalAlpha = al; ctx.lineWidth = lw * wt * sc; ctx.beginPath();
          for (const [id, L] of f.path) { const dd = front - L; if (dd < 0 || dd > lo * sc) continue; const s = segs[id]; ctx.moveTo(s.x1, s.y1); ctx.lineTo(s.x2, s.y2); }
          ctx.stroke();
        }
      }
      ctx.active = false; ctx.globalAlpha = 1;
    },
  };
}
