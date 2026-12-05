// Mycelium Lab · meeting (two words)
// ------------------------------------------------------------------
// Two words, two colonies. Each word grows its own network of hyphae out of its letters. The colonies sense
// each other and reach across the space between them; where a thread of one meets a thread of the other they
// fuse (anastomosis), and the route that joins the two words thickens into a bridge. Once joined, messages
// travel back and forth across the bridges as runs of light.
//   Threads · Reach toward each other · Messages
// The two words are set on one line with a gap between them (geo letters 0..countA-1 are the first word).
function createMeetingEngine(env, S, geo, countA) {
  const p = env.p, W = env.W, H = env.H, f = geo.fontPx;
  const dens = S.density ?? 0.5, pull = S.spread ?? 0.6, life = S.extra ?? 0.6;
  const STEP = Math.max(3, f / 40), HC = 8, MAXN = 30000, DT = 1 / 22;
  const nodes = [], hash = new Map(), bridges = [];
  const key = (x, y) => ((x / HC) | 0) + "," + ((y / HC) | 0);
  const near = (x, y, r, fn) => { const c0 = ((x - r) / HC) | 0, c1 = ((x + r) / HC) | 0, r0 = ((y - r) / HC) | 0, r1 = ((y + r) / HC) | 0; for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) { const b = hash.get(cx + "," + cy); if (b) for (const n of b) fn(n); } };
  function add(x, y, parent, col, tip, born) { const n = { x, y, parent, col, tip, born, id: nodes.length }; nodes.push(n); const k = key(x, y); let b = hash.get(k); if (!b) hash.set(k, (b = [])); b.push(n); return n; }
  const colOf = (L) => (geo.letters.indexOf(L) < countA ? 0 : 1);
  const centre = [[0, 0, 0], [0, 0, 0]];
  for (const L of geo.letters) { const c = centre[colOf(L)]; c[0] += L.cx; c[1] += L.cy; c[2]++; }
  for (const c of centre) { c[0] /= c[2] || 1; c[1] /= c[2] || 1; }

  // ---- grow both colonies (each piece knows when it is born) ----
  let tipSeq = 0; const tips = [];
  for (const L of geo.letters) {
    const col = colOf(L), edge = L.cells.filter((c) => c.depth === 0);
    for (let k = 0; k < Math.round(edge.length * (0.02 + 0.05 * dens)); k++) {
      const c = edge[(Math.random() * edge.length) | 0];
      let ox = 0, oy = 0; for (let d = 0; d < 12; d++) { const a = (d / 12) * 6.283; if (!geo.inside(c.x + Math.cos(a) * STEP, c.y + Math.sin(a) * STEP)) { ox += Math.cos(a); oy += Math.sin(a); } }
      if (!ox && !oy) continue;
      const t0 = Math.random() * 3, root = add(c.x, c.y, null, col, -1, t0);
      tips.push({ node: root, h: Math.atan2(oy, ox) + (Math.random() - 0.5) * 0.6, turn: 0, id: tipSeq++, t: t0, len: 0, col });
    }
  }
  const maxB = Math.round(2 + 5 * dens);
  const chain = (n) => { const out = []; while (n) { out.push(n); n = n.parent; } return out; };
  let guard = 0;
  while (tips.length && nodes.length < MAXN && guard++ < 500000) {
    const tp = tips.shift(), { x, y } = tp.node, other = centre[1 - tp.col];
    tp.turn = tp.turn * 0.85 + (Math.random() - 0.5) * 0.06; let h = tp.h + tp.turn;
    // reach toward the other word (more so as the tip gets further from home)
    let da = Math.atan2(other[1] - y, other[0] - x) - h; da = Math.atan2(Math.sin(da), Math.cos(da)); h += da * (0.01 + 0.06 * pull) * Math.min(1, tp.len / 20);
    // avoid its own crowded ground and the letters
    let rx = 0, ry = 0;
    near(x, y, STEP * 4, (n) => { if (n.tip === tp.id || n.col !== tp.col) return; const dx = x - n.x, dy = y - n.y, d = Math.hypot(dx, dy) || 1; rx += dx / d / d; ry += dy / d / d; });
    if (rx || ry) { let db = Math.atan2(ry, rx) - h; db = Math.atan2(Math.sin(db), Math.cos(db)); h += db * Math.min(0.22, Math.hypot(rx, ry) * STEP); }
    tp.h = h;
    const nx = x + Math.cos(h) * STEP, ny = y + Math.sin(h) * STEP;
    if (nx < 3 || ny < 3 || nx > W - 3 || ny > H - 3 || (geo.inside(nx, ny) && tp.len > 2)) continue;
    // meeting a thread of the other colony: they fuse and a bridge forms
    let meet = null, crowd = 0;
    near(nx, ny, STEP * 1.4, (n) => { if (n.tip === tp.id || n === tp.node) return; if (n.col !== tp.col) { if (!meet) meet = n; } else crowd++; });
    tp.t += DT; tp.len++;
    if (meet) {   // a few clear bridges (each from a different place) rather than many
      const far = bridges.every((b) => Math.hypot(b.mx - nx, b.my - ny) > f * 0.35);
      if (bridges.length < maxB && far) { const path = chain(tp.node).reverse().concat(chain(meet)); bridges.push({ path, born: Math.max(tp.t, meet.born), mx: nx, my: ny }); }
      continue;
    }
    if (crowd > 3 && tp.len > 6) continue;
    tp.node = add(nx, ny, tp.node, tp.col, tp.id, tp.t);
    if (tp.len < 600) tips.push(tp);
    if (Math.random() < 0.025 + 0.03 * dens && tips.length < 700) tips.push({ node: tp.node, h: h + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.6), turn: 0, id: tipSeq++, t: tp.t, len: tp.len, col: tp.col });
  }
  const order = nodes.filter((n) => n.parent).sort((a, b) => a.born - b.born);
  bridges.sort((a, b) => a.born - b.born);
  const END = order.length ? order[order.length - 1].born : 0;

  // ---- messages across the bridges ----
  let runs = [], lastRun = 0;
  return {
    step(dt) {
      const t = env.t, open = bridges.filter((b) => b.born + 1.5 <= t);
      if (open.length && life > 0.02 && t - lastRun > 1 / (life * 3)) { lastRun = t; const b = open[(Math.random() * open.length) | 0]; runs.push({ b, pos: 0, dir: Math.random() < 0.5 ? 1 : -1, speed: 40 + Math.random() * 40 }); }
      runs = runs.filter((r) => (r.pos += (dt * r.speed) / STEP) < r.b.path.length + 12);
    },
    pointerDown() { for (const b of bridges) if (b.born <= env.t) runs.push({ b, pos: 0, dir: Math.random() < 0.5 ? 1 : -1, speed: 60 }); },
    command() {},
    status() { const n = bridges.filter((b) => b.born <= env.t).length; return n ? `the two words have met · ${n} bridge${n > 1 ? "s" : ""} · click to send messages across` : "two colonies reaching toward each other"; },
    render(ctx, screen, ink) {
      const t = env.t, wt = S.weight ?? 1;
      ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = ink; ctx.fillStyle = ink;
      ctx.globalAlpha = 1; geo.drawText(ctx);
      ctx.globalAlpha = 0.5; ctx.lineWidth = 0.7 * wt; ctx.beginPath();
      for (const n of order) { if (n.born > t) break; ctx.moveTo(n.parent.x, n.parent.y); ctx.lineTo(n.x, n.y); }
      ctx.stroke();
      // bridges: the routes joining the words thicken once they have fused
      for (const b of bridges) {
        if (b.born > t) break;
        const g = Math.min(1, (t - b.born) / 3);
        ctx.globalAlpha = 0.5 + 0.45 * g; ctx.lineWidth = (0.8 + 1.4 * g) * wt; ctx.beginPath();
        b.path.forEach((n, i) => (i ? ctx.lineTo(n.x, n.y) : ctx.moveTo(n.x, n.y))); ctx.stroke();
      }
      // messages: a run of light crossing a bridge
      ctx.active = true;
      for (const r of runs) {
        const P = r.b.path, L = P.length, i = Math.floor(r.pos);
        ctx.globalAlpha = 1; ctx.lineWidth = 3 * wt; ctx.beginPath(); let s = false;
        for (let k = Math.max(0, i - 10); k <= Math.min(L - 1, i); k++) { const n = P[r.dir > 0 ? k : L - 1 - k]; if (!s) { ctx.moveTo(n.x, n.y); s = true; } else ctx.lineTo(n.x, n.y); }
        ctx.stroke();
      }
      ctx.active = false; ctx.globalAlpha = 1;
    },
  };
}
