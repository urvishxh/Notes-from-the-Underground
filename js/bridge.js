// Mycelium Lab · bridge (two words)
// ------------------------------------------------------------------
// Two words, two trees, and the web that joins them.
//   trees    each word grows a branching tree of hyphae out to its own side of the page (space colonisation:
//            tips grow toward open ground they have not used yet). A branch is as thick as everything that grows
//            beyond it, so stems are heavy near the word and fray into fine twigs
//   gap      the space between the words is left empty, like the gap between two panes
//   bridge   fine, cottony strands grow out of the inner tips of both trees, stretch across the gap and pinch
//            together in the middle, then fuse into one woven bridge; a few loose strands curl off on their own
//   messages once joined, light runs from one word through its tree, across the bridge, into the other tree
//   Branching · Bridge · Messages
function createBridgeEngine(env, S, geo, countA) {
  const p = env.p, W = env.W, H = env.H, f = geo.fontPx;
  const dens = S.density ?? 0.5, web = S.spread ?? 0.6, life = S.extra ?? 0.6;
  const D = Math.max(3, f / 45), Ri = D * 12, Kd = D * 1.6;
  const side = (L) => (geo.letters.indexOf(L) < countA ? 0 : 1);
  const box = [{ x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 }, { x0: 1e9, x1: -1e9, y0: 1e9, y1: -1e9 }];
  for (const L of geo.letters) { const b = box[side(L)]; b.x0 = Math.min(b.x0, L.minx); b.x1 = Math.max(b.x1, L.maxx); b.y0 = Math.min(b.y0, L.miny); b.y1 = Math.max(b.y1, L.maxy); }
  const cy = H / 2, gapW = Math.max(f * 0.5, box[1].x0 - box[0].x1);
  const xL = box[0].x1 + gapW * 0.22, xR = box[1].x0 - gapW * 0.22, mid = (xL + xR) / 2;
  // each tree's ground: a soft panel on its own side
  const panel = [{ cx: (10 + xL) / 2, rx: (xL - 10) / 2 }, { cx: (xR + W - 10) / 2, rx: (W - 10 - xR) / 2 }];
  const inPanel = (x, y, s) => { const P = panel[s], u = (x - P.cx) / P.rx, v = (y - cy) / (H * 0.46); return Math.pow(Math.abs(u), 3) + Math.pow(Math.abs(v), 3) < 1; };

  // ---- grow both trees ----
  const N = [], NH = new Map(), nk = (x, y) => ((x / D) | 0) + "," + ((y / D) | 0);
  const A = [], AH = new Map(), ak = (x, y) => ((x / Ri) | 0) + "," + ((y / Ri) | 0);
  const nA = Math.round(((W * H) / (D * D)) * (0.05 + 0.14 * dens));
  for (let k = 0, tries = 0; k < nA && tries < nA * 5; tries++) {
    const x = Math.random() * W, y = Math.random() * H, s = x < mid ? 0 : 1;
    if (!inPanel(x, y, s) || geo.inside(x, y)) continue;
    const a = { x, y, s, alive: true, best: -1, bd: Ri }; A.push(a); const kk = ak(x, y); let b = AH.get(kk); if (!b) AH.set(kk, (b = [])); b.push(a); k++;
  }
  const nearA = (x, y, fn) => { const c0 = (x / Ri) | 0, r0 = (y / Ri) | 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const b = AH.get((c0 + i) + "," + (r0 + j)); if (b) for (const a of b) fn(a); } };
  function addNode(x, y, parent, s, it) {
    const n = { x, y, parent, s, it, id: N.length, kids: 0, desc: 1 };
    N.push(n); if (parent) parent.kids++;
    const k = nk(x, y); let b = NH.get(k); if (!b) NH.set(k, (b = [])); b.push(n);
    nearA(x, y, (a) => { if (!a.alive || a.s !== s) return; const d = Math.hypot(a.x - x, a.y - y); if (d < Kd) a.alive = false; else if (d < a.bd) { a.bd = d; a.best = n.id; } });
    return n;
  }
  const crowded = (x, y, n) => { const c0 = (x / D) | 0, r0 = (y / D) | 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const b = NH.get((c0 + i) + "," + (r0 + j)); if (b) for (const m of b) if (m !== n && m !== n.parent && Math.hypot(m.x - x, m.y - y) < D * 0.6) return true; } return false; };
  for (const L of geo.letters) {
    const s = side(L), rim = L.cells.filter((c) => c.depth === 0);
    for (let k = 0; k < Math.max(2, Math.round(rim.length * 0.03)); k++) { const c = rim[(Math.random() * rim.length) | 0]; addNode(c.x, c.y, null, s, 0); }
  }
  let it = 0;
  for (; it < 800 && N.length < 30000; it++) {
    const acc = new Map();
    for (const a of A) { if (!a.alive || a.best < 0) continue; const n = N[a.best], dx = a.x - n.x, dy = a.y - n.y, d = Math.hypot(dx, dy) || 1; const v = acc.get(n.id) || [0, 0]; v[0] += dx / d; v[1] += dy / d; acc.set(n.id, v); }
    if (!acc.size) break;
    let grew = 0;
    for (const [id, v] of acc) {
      const n = N[id]; if (Math.hypot(v[0], v[1]) < 1e-3) continue;
      const ang = Math.atan2(v[1], v[0]) + (Math.random() - 0.5) * 0.3, x = n.x + Math.cos(ang) * D, y = n.y + Math.sin(ang) * D;
      if (crowded(x, y, n) || geo.inside(x, y)) continue;
      addNode(x, y, n, n.s, it + 1); grew++;
    }
    if (!grew) break;
  }
  const GROW = 10, iters = Math.max(1, it);
  for (const n of N) n.born = 0.3 + (n.it / iters) * GROW;
  for (let i = N.length - 1; i > 0; i--) { const n = N[i]; if (n.parent) n.parent.desc += n.desc; }
  const base = Math.max(0.5, D * 0.1), gain = D * 0.09;
  for (const n of N) n.w = base + gain * Math.pow(n.desc, 0.45);

  // ---- the bridge: strands from the inner tips of both trees, pinching together in the middle ----
  const leaves = [N.filter((n) => n.s === 0 && !n.kids && n.parent), N.filter((n) => n.s === 1 && !n.kids && n.parent)];
  const inner = [leaves[0].sort((a, b) => b.x - a.x).slice(0, Math.max(8, Math.round(leaves[0].length * 0.18))), leaves[1].sort((a, b) => a.x - b.x).slice(0, Math.max(8, Math.round(leaves[1].length * 0.18)))];
  const strands = [], T0 = GROW + 0.8;
  const nS = Math.round(30 + 170 * web);
  for (let k = 0; k < nS && inner[0].length && inner[1].length; k++) {
    const a = inner[0][(Math.random() * inner[0].length) | 0];
    const b = inner[1].reduce((best, n) => (Math.abs(n.y - a.y + (Math.random() - 0.5) * H * 0.3) < Math.abs(best.y - a.y) ? n : best), inner[1][0]);
    const pinch = cy + (Math.random() - 0.5) * H * 0.35, pts = [], wob = Math.random() * 6.283;
    for (let i = 0; i <= 40; i++) {
      const u = i / 40, w = 4 * u * (1 - u);
      const x = a.x + (b.x - a.x) * u, y = (a.y + (b.y - a.y) * u) * (1 - w * 0.85) + pinch * w * 0.85 + Math.sin(u * 9 + wob) * D * 0.8 * w;
      pts.push([x, y]);
    }
    strands.push({ pts, a, b, born: T0 + Math.random() * 5, w: 0.4 + Math.random() * 0.6, al: 0.25 + Math.random() * 0.4 });
  }
  // a few loose strands that curl off on their own
  for (let k = 0; k < 4 + Math.round(6 * web); k++) {
    const s = k % 2, a = inner[s][(Math.random() * inner[s].length) | 0]; if (!a) continue;
    let x = a.x, y = a.y, h = s ? Math.PI : 0, turn = 0; const pts = [[x, y]];
    for (let i = 0; i < 40; i++) { turn += (Math.random() - 0.5) * 0.08; h += turn + (i > 25 ? 0.12 : 0); x += Math.cos(h) * D * 1.2; y += Math.sin(h) * D * 1.2 + (Math.random() - 0.5); pts.push([x, y]); }
    strands.push({ pts, a, b: null, born: T0 + 2 + Math.random() * 4, w: 0.7, al: 0.5, loose: true });
  }
  const DUR = 3;   // a strand takes 3 s to reach across (from both ends at once)
  const END = T0 + 5 + DUR;

  // ---- messages: from one word, through its tree, across the bridge, into the other tree ----
  const chain = (n) => { const out = []; while (n) { out.push(n); n = n.parent; } return out; };
  let runs = [], lastRun = 0;
  function sendRun() {
    const sx = strands.filter((s) => !s.loose && s.born + DUR <= env.t); if (!sx.length) return;
    const s = sx[(Math.random() * sx.length) | 0];
    const path = chain(s.a).reverse().map((n) => [n.x, n.y]).concat(s.pts, chain(s.b).map((n) => [n.x, n.y]));
    runs.push({ path: Math.random() < 0.5 ? path : path.reverse(), pos: 0, speed: 90 + Math.random() * 60 });
  }
  const sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  return {
    step(dt) {
      if (life > 0.02 && env.t > END - 2 && env.t - lastRun > 1 / (life * 2.5)) { lastRun = env.t; sendRun(); }
      runs = runs.filter((r) => (r.pos += (dt * r.speed) / D) < r.path.length + 14);
    },
    pointerDown() { for (let k = 0; k < 6; k++) sendRun(); },
    command() {},
    status() { const t = env.t; return t < GROW ? "two trees growing" : t < END ? "reaching across the gap" : "connected · click to send messages across"; },
    render(ctx, screen, ink) {
      const t = env.t, wt = S.weight ?? 1;
      ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = ink; ctx.fillStyle = ink;
      ctx.globalAlpha = 1; geo.drawText(ctx);
      // trees, grouped by thickness; each branch thickens as it matures
      const groups = new Map();
      for (const n of N) {
        if (!n.parent || n.born > t) continue;
        const w = Math.round(n.w * wt * (0.4 + 0.6 * sm((t - n.born) / 3)) * 4) / 4;
        let g = groups.get(w); if (!g) groups.set(w, (g = [])); g.push(n);
      }
      ctx.globalAlpha = 0.95;
      for (const [w, list] of groups) { ctx.lineWidth = w; ctx.beginPath(); for (const n of list) { ctx.moveTo(n.parent.x, n.parent.y); ctx.lineTo(n.x, n.y); } ctx.stroke(); }
      // the bridge: each strand grows in from both ends and meets in the middle
      for (const s of strands) {
        if (s.born > t) continue;
        const g = sm((t - s.born) / DUR), P = s.pts, n = P.length;
        ctx.globalAlpha = s.al; ctx.lineWidth = s.w * wt; ctx.beginPath();
        if (s.loose) { const m = Math.max(2, Math.round(n * g)); ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i < m; i++) ctx.lineTo(P[i][0], P[i][1]); }
        else {
          const half = Math.round((n / 2) * g);
          ctx.moveTo(P[0][0], P[0][1]); for (let i = 1; i <= half; i++) ctx.lineTo(P[i][0], P[i][1]);
          ctx.moveTo(P[n - 1][0], P[n - 1][1]); for (let i = n - 2; i >= n - 1 - half; i--) ctx.lineTo(P[i][0], P[i][1]);
        }
        ctx.stroke();
      }
      // messages: a run of light along the whole route
      ctx.active = true; ctx.globalAlpha = 1; ctx.lineWidth = 2.4 * wt;
      for (const r of runs) {
        const i = Math.floor(r.pos); ctx.beginPath(); let st = false;
        for (let k = Math.max(0, i - 12); k <= Math.min(r.path.length - 1, i); k++) { const q = r.path[k]; if (!st) { ctx.moveTo(q[0], q[1]); st = true; } else ctx.lineTo(q[0], q[1]); }
        ctx.stroke();
      }
      ctx.active = false; ctx.globalAlpha = 1;
    },
  };
}
