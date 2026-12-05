// Mycelium Lab · Mycelium × AI: the same word grown two ways, side by side
// ------------------------------------------------------------------
// Left, grown (mycelium): threads spread from the word in every direction, branch and fuse. Messages
//   spread slowly hop by hop, splitting at every fork. Cut a thread and it reroutes and regrows.
// Right, trained (AI): the letters feed layers of units that narrow to one output. A signal rises
//   layer by layer in one pass to a single answer. Cut a pathway and it goes dark; the answer dims.
// Both: the routes that are used get thicker and the rest fade (thickening ↔ training).
// Every so often a message crosses the middle, from the mycelium into the AI.
//   Connections · Use · Speed. Click a thread on either side to cut it.
function createCompareEngine(env, S) {
  const p = env.p, W = env.W, H = env.H, hw = W / 2, R = Math.random, TAU = Math.PI * 2;
  const dens = S.density ?? 0.5, use = S.spread ?? 0.6, speed = 0.5 + 1.5 * (S.extra ?? 0.5);
  const sc = Math.max(0.6, Math.min(W, H) / 900);
  const fam = S.font || "Space Grotesk", wgt = S.fontWeight || 700;
  const text = String(S.text || "connect").replace(/\s+/g, " ").trim().slice(0, 14) || "connect";
  // ---- the word, set at the base of each half ----
  const mc = document.createElement("canvas").getContext("2d");
  let fs = Math.min(H * 0.075, 120); mc.font = `${wgt} ${fs}px "${fam}", sans-serif`;
  const tw0 = mc.measureText(text).width; if (tw0 > hw * 0.7) { fs *= (hw * 0.7) / tw0; mc.font = `${wgt} ${fs}px "${fam}", sans-serif`; }
  const tw = mc.measureText(text).width, baseY = H * 0.9;
  const letterX = (x0) => { const out = []; let acc = 0; for (const ch of text) { const w = mc.measureText(ch).width; if (ch !== " ") out.push(x0 + acc + w / 2); acc += w; } return out; };
  const xL = hw / 2 - tw / 2, xR = hw + hw / 2 - tw / 2;
  const train = () => Math.max(0, Math.min(1, ((env.t - 3) * speed) / 20));
  const ease = (x) => x * x * (3 - 2 * x);

  // ================= LEFT: mycelium =================
  const STEP = 4 * sc, HC = 10 * sc, MAXN = Math.round(5000 + 13000 * dens), DT = 1 / (14 * speed);
  const nodes = [], adj = [], hash = new Map();
  const key = (x, y) => ((x / HC) | 0) + "," + ((y / HC) | 0);
  const near = (x, y, r, fn) => { const c0 = ((x - r) / HC) | 0, c1 = ((x + r) / HC) | 0, r0 = ((y - r) / HC) | 0, r1 = ((y + r) / HC) | 0; for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) { const b = hash.get(cx + "," + cy); if (b) for (const n of b) if (!n.dead) fn(n); } };
  const inLeft = (x, y) => x > 4 && x < hw - 10 * sc && y > 4 && y < H - 4 && !(x > xL - 6 && x < xL + tw + 6 && y > baseY - fs * 0.75 && y < baseY + fs * 0.3);
  function add(x, y, parent, tip, born) {
    const n = { x, y, parent, tip, born, id: nodes.length, use: 0, dead: false };
    nodes.push(n); adj.push([]);
    if (parent) { adj[n.id].push(parent.id); adj[parent.id].push(n.id); }
    const k = key(x, y); let b = hash.get(k); if (!b) hash.set(k, (b = [])); b.push(n);
    return n;
  }
  let tipSeq = 0;
  function growTips(tips, maxN, target) {
    let guard = 0;
    while (tips.length && nodes.length < maxN && guard++ < 400000) {
      const tp = tips.shift(), { x, y } = tp.node;
      tp.turn = tp.turn * 0.85 + (R() - 0.5) * 0.11; let h = tp.h + tp.turn;
      if (target) { let da = Math.atan2(target.y - y, target.x - x) - h; da = Math.atan2(Math.sin(da), Math.cos(da)); h += da * 0.12; }
      let rx = 0, ry = 0;
      near(x, y, STEP * 4, (n) => { if (n.tip === tp.id) return; const dx = x - n.x, dy = y - n.y, d = Math.hypot(dx, dy) || 1; rx += dx / d / d; ry += dy / d / d; });
      if (!target && (rx || ry)) { let da = Math.atan2(ry, rx) - h; da = Math.atan2(Math.sin(da), Math.cos(da)); h += da * Math.min(0.25, Math.hypot(rx, ry) * STEP); }
      tp.h = h;
      const nx = x + Math.cos(h) * STEP, ny = y + Math.sin(h) * STEP;
      if (!inLeft(nx, ny) || (tp.max && tp.len > tp.max)) continue;
      let fuse = null, crowd = 0;
      near(nx, ny, STEP * 1.6, (n) => { if (n.tip === tp.id || n === tp.node || n === tp.node.parent) return; crowd++; if (!fuse && tp.len > (target ? 2 : 8) && Math.hypot(n.x - nx, n.y - ny) < STEP * 0.9) fuse = n; });
      if (fuse) { adj[tp.node.id].push(fuse.id); adj[fuse.id].push(tp.node.id); if (target || R() < 0.75) continue; }
      if (!target && crowd > 3 && tp.len > 6) continue;
      tp.t += tp.dt || DT; tp.len++;
      tp.node = add(nx, ny, tp.node, tp.id, tp.t);
      tips.push(tp);
      if (!target && R() < 0.02 + 0.04 * dens && tips.length < 700) tips.push({ node: tp.node, h: h + (R() < 0.5 ? -1 : 1) * (0.5 + R() * 0.6), turn: 0, id: tipSeq++, t: tp.t, len: 0 });
    }
  }
  const roots = [];
  {
    const tips = [];
    for (const lx of letterX(xL)) {
      const root = add(lx, baseY - fs * 0.85, null, -1, 0.3 + R() * 0.6); roots.push(root);
      for (let m = 0; m < 3; m++) tips.push({ node: root, h: -Math.PI / 2 + (R() - 0.5) * 2.6, turn: 0, id: tipSeq++, t: root.born, len: 0 });
    }
    growTips(tips, MAXN, null);
  }
  // usage: food found at the far tips flows back to the word, so the routes it uses thicken
  {
    const leaves = nodes.filter((n) => adj[n.id].length === 1 && n.parent);
    for (let k = 0; k < 70 && leaves.length; k++) { let n = leaves[(R() * leaves.length) | 0]; while (n.parent) { n.use++; n = n.parent; } }
  }
  const maxUse = nodes.reduce((m, n) => Math.max(m, n.use), 1);
  let END_L = nodes.reduce((m, n) => Math.max(m, n.born), 0);
  let order = [], layer = null, cached = 0;
  const reorder = () => { order = nodes.filter((n) => n.parent && !n.dead && !n.parent.dead).sort((a, b) => a.born - b.born); layer = null; cached = 0; };
  reorder();
  // messages on the mycelium: a wave hop by hop through living threads
  let waves = [];
  function wave(from, size) {
    if (!from || from.dead || from.born > env.t) return;
    const hop = new Map([[from.id, 0]]), q = [from.id];
    for (let i = 0; i < q.length && q.length < size; i++) for (const j of adj[q[i]]) if (!hop.has(j) && !nodes[j].dead && nodes[j].born <= env.t) { hop.set(j, hop.get(q[i]) + 1); q.push(j); }
    waves.push({ hop, t0: env.t, max: hop.get(q[q.length - 1]) || 1 });
  }
  const WSPEED = 34;
  // cut: the threads around the click die back, then new threads regrow across the gap
  let cuts = [];
  function cutLeft(x, y) {
    const rc = 30 * sc; let hit = 0;
    near(x, y, rc, (n) => { if (Math.hypot(n.x - x, n.y - y) < rc && n.born <= env.t) { n.dead = true; hit++; } });
    if (!hit) return;
    let lost = 0; for (const n of nodes) if (n.dead && Math.hypot(n.x - x, n.y - y) < rc) lost = Math.max(lost, n.use);
    const first = nodes.length;
    cuts.push({ x, y, t0: env.t });
    const edge = []; near(x, y, rc * 2.2, (n) => { if (n.born <= env.t && Math.hypot(n.x - x, n.y - y) > rc && adj[n.id].some((j) => nodes[j].dead)) edge.push(n); });
    const tips = [];
    for (let k = 0; k < Math.min(10, edge.length); k++) {
      const a = edge[(R() * edge.length) | 0], b = edge[(R() * edge.length) | 0]; if (a === b) continue;
      tips.push({ node: a, h: Math.atan2(y - a.y, x - a.x), turn: 0, id: tipSeq++, t: env.t + 0.8, len: 0, max: 40, dt: 0.08 });
      growTips(tips.splice(0), nodes.length + 40, b);
    }
    for (let i = first; i < nodes.length; i++) nodes[i].use = lost * 0.9;   // the new route carries what the old one did
    END_L = Math.max(END_L, nodes.reduce((m, n) => Math.max(m, n.born), 0));
    reorder();
  }

  // ================= RIGHT: AI =================
  const inputs = letterX(xR).map((x) => ({ x, y: baseY - fs * 1.05, cut: false }));
  const nH = 3 + Math.round(3 * dens), yTop = H * 0.13, yIn = inputs[0].y - fs * 0.6;
  const layers = [inputs];
  for (let l = 1; l <= nH; l++) {
    const f = l / (nH + 1), n = Math.max(2, Math.round((10 + 6 * dens) * (1 - f) + 2 * f)), y = yIn - (yIn - yTop) * f, spread = hw * 0.82 * Math.pow(1 - f, 0.7) + hw * 0.08;
    layers.push(Array.from({ length: n }, (_, i) => ({ x: hw + hw / 2 + (i / (n - 1) - 0.5) * spread, y, cut: false })));
  }
  layers.push([{ x: hw + hw / 2, y: yTop, cut: false }]);
  const NL = layers.length, out = layers[NL - 1][0];
  const edges = [];
  for (let l = 0; l < NL - 1; l++) for (const a of layers[l]) for (const b of layers[l + 1]) edges.push({ l, a, b, strong: false, cut: false, w0: 0.2 + R() * 0.4, w1: R() * 0.05 });
  // trained pathways: traced down from the output, branching, so strong weights form a tree
  const find = (a, b) => edges.find((e) => e.a === a && e.b === b);
  (function trace(l, u) {
    if (l <= 0) return;
    const below = layers[l - 1], k = 1 + (R() < 0.45 ? 1 : 0) + (l === NL - 1 ? 2 : 0);
    for (let m = 0; m < k; m++) {
      let best = below[0], bd = 1e9; for (let t = 0; t < 5; t++) { const c = below[(R() * below.length) | 0], d = Math.abs(c.x - u.x) + R() * hw * 0.25; if (d < bd) { bd = d; best = c; } }
      const e = find(best, u); if (!e.strong) { e.strong = true; e.w1 = 0.7 + R() * 0.3; trace(l - 1, best); }
    }
  })(NL - 1, out);
  for (const e of edges) if (e.strong) e.w1 = Math.max(e.w1, 0.6);
  const strongInOut = edges.filter((e) => e.strong && e.b === out).length || 1;
  const weight = (e) => e.w0 + (e.w1 - e.w0) * ease(train()) * (0.4 + 0.6 * use);
  // which units still receive a signal (a cut pathway cannot reroute)
  // and which units still lead to the answer; a pathway is lit only if both are true
  let live = new Set(), useful = new Set();
  function relive() {
    live = new Set(inputs.filter((u) => !u.cut));
    for (let l = 1; l < NL; l++) for (const u of layers[l]) if (!u.cut && edges.some((e) => e.b === u && e.strong && !e.cut && live.has(e.a))) live.add(u);
    useful = new Set([out]);
    for (let l = NL - 2; l >= 0; l--) for (const u of layers[l]) if (edges.some((e) => e.a === u && e.strong && !e.cut && useful.has(e.b))) useful.add(u);
  }
  const lit = (e) => e.strong && !e.cut && live.has(e.a) && useful.has(e.b);
  relive();
  const outLevel = () => edges.filter((e) => e.b === out && e.strong && !e.cut && live.has(e.a)).length / strongInOut;
  const curvePts = (a, b) => { const pts = []; for (let k = 0; k <= 10; k++) { const u = k / 10, v = u * u * (3 - 2 * u); pts.push([a.x + (b.x - a.x) * v, a.y + (b.y - a.y) * u]); } return pts; };
  for (const e of edges) e.pts = curvePts(e.a, e.b);
  const polyline = (ctx, pts, upto = 1) => { const n = Math.max(1, Math.round(upto * (pts.length - 1))); ctx.moveTo(pts[0][0], pts[0][1]); for (let k = 1; k <= n; k++) ctx.lineTo(pts[k][0], pts[k][1]); };
  function cutRight(x, y) {
    let best = null, bd = 30 * sc;
    for (const e of edges) { if (!e.strong || e.cut) continue; for (const [px, py] of e.pts) { const d = Math.hypot(px - x, py - y); if (d < bd) { bd = d; best = e; } } }
    if (best) { best.cut = true; cuts.push({ x, y, t0: env.t }); relive(); }
  }
  let passes = [];
  const PASS_T = 0.32;
  // ================= the crossing: a message from the mycelium into the AI =================
  let crossings = [], nextCross = 0;
  function cross() {
    let from = null, bd = 1e9;
    for (const n of nodes) { if (n.dead || n.born > env.t) continue; const d = Math.hypot(n.x - (hw - 30 * sc), n.y - H * 0.55); if (d < bd) { bd = d; from = n; } }
    if (!from) return;
    const to = inputs.reduce((a, b) => (Math.abs(b.x - hw) < Math.abs(a.x - hw) ? b : a));
    const cx = hw, cy = Math.min(from.y, to.y) - H * 0.08, pts = [];
    for (let k = 0; k <= 30; k++) { const u = k / 30; pts.push([(1 - u) * (1 - u) * from.x + 2 * u * (1 - u) * cx + u * u * to.x, (1 - u) * (1 - u) * from.y + 2 * u * (1 - u) * cy + u * u * to.y]); }
    wave(from, 900); crossings.push({ pts, t0: env.t + 0.8 });
  }

  const T_GROWN = () => Math.max(END_L, 6);
  let lastWave = 0, lastPass = 0;
  return {
    step() {
      const t = env.t;
      if (t > 3 && t - lastWave > 2.6) { lastWave = t; const n = roots[(R() * roots.length) | 0]; wave(n, 5000); }
      if (t > 4 && t - lastPass > 2.6) { lastPass = t; passes.push({ t0: t }); }
      if (!nextCross) nextCross = T_GROWN() + 5;
      if (t > nextCross) { nextCross = t + 14; cross(); }
      for (const c of crossings) if (!c.fired && t > c.t0 + 1.4) { c.fired = true; passes.push({ t0: t }); }
      waves = waves.filter((w) => (t - w.t0) * WSPEED < w.max + 30);
      passes = passes.filter((ps) => t - ps.t0 < PASS_T * NL + 1.2);
      crossings = crossings.filter((c) => t - c.t0 < 2.4);
      cuts = cuts.filter((c) => t - c.t0 < 1.2);
    },
    pointerDown(x, y) { if (x < hw) cutLeft(x, y); else cutRight(x, y); },
    command() {},
    status() {
      const t = env.t;
      if (t < 3) return "growing and building";
      if (train() < 1) return `strengthening what is used · ${Math.round(train() * 100)}%`;
      return "alive · click a thread on either side to cut it: the mycelium reroutes, the AI goes dark";
    },
    render(ctx, screen, ink) {
      const t = env.t, wt = S.weight ?? 1, k = ease(train()) * (0.4 + 0.6 * use);
      ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = ink; ctx.fillStyle = ink;
      // divider and labels
      ctx.globalAlpha = 0.18; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(hw, H * 0.04); ctx.lineTo(hw, H * 0.96); ctx.stroke();
      ctx.globalAlpha = 0.55; ctx.textBaseline = "alphabetic"; ctx.font = `${Math.max(10, 13 * sc)}px "IBM Plex Mono", monospace`;
      const lab = (s, cx, y) => { mc.font = ctx.font; ctx.fillText(s, cx - mc.measureText(s).width / 2, y); };
      lab("mycelium · grown", hw / 2, H * 0.055); lab("AI · trained", hw + hw / 2, H * 0.055);
      // the word, twice
      ctx.globalAlpha = 1; ctx.font = `${wgt} ${fs}px "${fam}", sans-serif`;
      ctx.fillText(text, xL, baseY); ctx.fillText(text, xR, baseY);

      // ---- left: base threads (fading as training goes on), then the used routes thickening ----
      const baseA = 0.55 * (1 - 0.6 * k);
      if (!screen) {
        ctx.globalAlpha = baseA; ctx.lineWidth = 0.7 * wt; ctx.beginPath();
        for (const n of order) { if (n.born > t) break; ctx.moveTo(n.parent.x, n.parent.y); ctx.lineTo(n.x, n.y); }
        ctx.stroke();
      } else {
        const d = p.pixelDensity();
        if (!layer || layer.ink !== ink || layer.d !== d) { const c = document.createElement("canvas"); c.width = Math.round(W * d); c.height = Math.round(H * d); const x = c.getContext("2d"); x.setTransform(d, 0, 0, d, 0, 0); x.lineCap = "round"; x.strokeStyle = ink; x.lineWidth = 0.7 * wt; layer = { c, x, ink, d }; cached = 0; }
        if (cached < order.length && order[cached].born <= t) { layer.x.beginPath(); while (cached < order.length && order[cached].born <= t) { const n = order[cached++]; layer.x.moveTo(n.parent.x, n.parent.y); layer.x.lineTo(n.x, n.y); } layer.x.stroke(); }
        ctx.globalAlpha = baseA; ctx.drawImage(layer.c, 0, 0, W, H);
      }
      if (k > 0.01) {
        const buckets = [[], [], [], []];
        for (const n of order) { if (n.born > t) break; if (n.use < 2) continue; const u = Math.sqrt(n.use / maxUse); buckets[Math.min(3, (u * 4) | 0)].push(n); }
        buckets.forEach((b, i) => { if (!b.length) return; ctx.globalAlpha = Math.min(1, 0.35 + 0.2 * i) * Math.min(1, k * 1.5); ctx.lineWidth = (0.7 + k * (0.3 + i * 0.75)) * wt * sc; ctx.beginPath(); for (const n of b) { ctx.moveTo(n.parent.x, n.parent.y); ctx.lineTo(n.x, n.y); } ctx.stroke(); });
      }

      // ---- right: connections, weight shown as thickness; cut and unreachable pathways go dark ----
      const ga = Math.min(1, Math.max(0, (t - 0.5) / 2.5));
      if (ga > 0) {
        const groups = new Map();
        for (const e of edges) {
          if (e.l > (t - 0.5) / 0.35) continue;
          const dark = e.strong && !lit(e);
          const w = dark ? 0.02 : weight(e); if (w < 0.03 && !dark) continue;
          const kk = dark ? "d" : String(Math.round(w * 6) / 6); let b = groups.get(kk); if (!b) groups.set(kk, (b = [])); b.push(e);
        }
        for (const [kk, list] of groups) {
          const w = kk === "d" ? 0 : +kk;
          ctx.globalAlpha = ga * (kk === "d" ? 0.1 : 0.05 + 0.75 * w * w); ctx.lineWidth = (kk === "d" ? 0.6 : 0.5 + 3 * w * w) * wt * sc;
          ctx.beginPath(); for (const e of list) polyline(ctx, e.pts); ctx.stroke();
        }
        // units: small squares, dim where no signal can reach
        layers.forEach((L, l) => { if (l > (t - 0.5) / 0.35) return; for (const u of L) { const on = live.has(u) && useful.has(u), r = (u === out ? 6 : 2.6) * sc * wt; ctx.globalAlpha = ga * (u === out ? 0.25 + 0.75 * outLevel() : on ? 0.9 : 0.25); ctx.beginPath(); ctx.moveTo(u.x - r, u.y - r); ctx.lineTo(u.x + r, u.y - r); ctx.lineTo(u.x + r, u.y + r); ctx.lineTo(u.x - r, u.y + r); ctx.closePath(); ctx.fill(); } });
      }

      // ---- things that move (the only strokes the microscope styles) ----
      ctx.active = true;
      for (const w of waves) {
        const front = (t - w.t0) * WSPEED;
        for (const [lo, al, lw] of [[14, 0.25, 1.0], [5, 0.6, 1.4], [2, 1, 1.9]]) {
          ctx.globalAlpha = al; ctx.lineWidth = lw * wt; ctx.beginPath();
          for (const [id, h] of w.hop) { const dd = front - h; if (dd < 0 || dd > lo) continue; const n = nodes[id]; for (const j of adj[id]) if (w.hop.get(j) === h - 1) { const m = nodes[j]; ctx.moveTo(m.x, m.y); ctx.lineTo(n.x, n.y); } }
          ctx.stroke();
        }
      }
      for (const ps of passes) {
        const kk = (t - ps.t0) / PASS_T;
        for (const e of edges) {
          const d = kk - e.l; if (d < 0 || d > 1.6 || !lit(e)) continue;
          const w = weight(e); if (w < 0.25) continue;
          const fade = d > 1 ? 1 - (d - 1) / 0.6 : 1;
          ctx.globalAlpha = fade * w; ctx.lineWidth = (1.2 + 2 * w) * wt * sc; ctx.beginPath(); polyline(ctx, e.pts, Math.min(1, d)); ctx.stroke();
        }
      }
      for (const c of crossings) {
        const u = (t - c.t0) / 1.4; if (u < 0 || u > 1.3) continue;
        const n = c.pts.length - 1, a = Math.max(0, Math.floor((u - 0.25) * n)), b = Math.min(n, Math.floor(u * n));
        if (b > a) { ctx.globalAlpha = 0.9; ctx.lineWidth = 1.8 * wt * sc; ctx.beginPath(); ctx.moveTo(c.pts[a][0], c.pts[a][1]); for (let i = a + 1; i <= b; i++) ctx.lineTo(c.pts[i][0], c.pts[i][1]); ctx.stroke(); }
      }
      ctx.active = false;
      // a cut: a short slash where the click landed, fading
      for (const c of cuts) { const f = 1 - (t - c.t0) / 1.2, r = 14 * sc; ctx.globalAlpha = 0.8 * f; ctx.lineWidth = 1.2 * sc; ctx.beginPath(); ctx.moveTo(c.x - r, c.y + r); ctx.lineTo(c.x + r, c.y - r); ctx.stroke(); }
      ctx.globalAlpha = 1;
    },
  };
}
