// Mycelium Lab · veins, roots and cells (type)
// ------------------------------------------------------------------
// One growth, three ways of drawing it. The growth is "space colonisation": the page is scattered with
// points of open ground (food). Every branch tip grows toward the open ground nearest to it; ground that a
// branch reaches is used up. So branches race outward into empty space, avoid each other, fork when
// the ground pulls them two ways, and fray into fine twigs at the edge.
//   veins  grows from the word out over a round colony; branches thicken the more they carry
//          (the pipe model: a branch is as thick as everything that grows beyond it), meet and fuse
//          near the centre, and nodes swell where many branches join
//   roots  grows downward from the word, like mycelium under a mushroom; feathery plumes of fine
//          hyphae grow along the branches
//   text   (a paragraph) the words themselves are the mycelium: branches grow out of the paragraph's edge,
//          the text flows along each branch word by word (the main stem carries on, side branches start with
//          the next word), letters are as big as the branch is thick, and at the twigs they become too small
//          to read and turn into bare hyphae
//   cells  the growth seen under a microscope: hyphae as tubes with cell walls (septa), tufts of
//          fine hyphae at the tips; the colony is densest in the letters
// Life: food travels along the branches back to the word as light. Click to send a burst.
function createVeinsEngine(env, S, geo, mode) {
  const p = env.p, W = env.W, H = env.H, f = geo.fontPx;
  const dens = S.density ?? 0.5, spread = S.spread ?? 0.6, extra = S.extra ?? 0.5, life = S.life ?? 0.5;
  const CELLS = mode === "cells", ROOTS = mode === "roots", TEXT = mode === "text";
  const D = TEXT ? Math.max(6, f * 0.3) : CELLS ? Math.max(5, f / 30) : Math.max(3, f / 55), Ri = D * (CELLS ? 9 : 13), Kd = D * (CELLS ? 1.4 : 1.7);
  const letters = geo.letters;
  let bx0 = 1e9, bx1 = -1e9, by0 = 1e9, by1 = -1e9;
  for (const L of letters) { bx0 = Math.min(bx0, L.minx); bx1 = Math.max(bx1, L.maxx); by0 = Math.min(by0, L.miny); by1 = Math.max(by1, L.maxy); }
  const cx = (bx0 + bx1) / 2, cy = (by0 + by1) / 2;
  // ---- where the open ground is ----
  const R = Math.max(W, H) * (0.22 + 0.5 * spread);
  function inRegion(x, y) {
    if (x < 4 || y < 4 || x > W - 4 || y > H - 4) return false;
    if (ROOTS) { const dy = y - by1; return dy > 0 && Math.abs(x - cx) < (bx1 - bx0) / 2 + dy * (0.6 + 1.2 * spread) && dy < (H - by1) * (0.45 + 0.55 * spread); }
    return Math.hypot((x - cx) * 0.85, y - cy) < R;
  }
  const area = W * H, nA = Math.round((area / (D * D)) * (CELLS ? 0.05 + 0.1 * dens : 0.05 + 0.18 * dens));
  const A = [];
  for (let k = 0, tries = 0; k < nA && tries < nA * 6; tries++) {
    const x = Math.random() * W, y = Math.random() * H;
    const inL = geo.inside(x, y);
    if (inL && !CELLS) continue;
    if (TEXT && x > bx0 - f * 0.6 && x < bx1 + f * 0.6 && y > by0 - f * 0.6 && y < by1 + f * 0.6) continue;   // keep the paragraph block clear            // veins and roots leave the letters clear
    if (!inL && !inRegion(x, y)) continue;
    A.push({ x, y, alive: true, best: -1, bd: Ri });
    if (inL && CELLS) for (let m = 0; m < 5; m++) A.push({ x: x + (Math.random() - 0.5) * D * 3, y: y + (Math.random() - 0.5) * D * 3, alive: true, best: -1, bd: Ri });   // the colony is densest in the letters
  }
  const AH = new Map(), ak = (x, y) => ((x / Ri) | 0) + "," + ((y / Ri) | 0);
  for (const a of A) { const k = ak(a.x, a.y); let b = AH.get(k); if (!b) AH.set(k, (b = [])); b.push(a); }
  const nearA = (x, y, fn) => { const c0 = (x / Ri) | 0, r0 = (y / Ri) | 0; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const b = AH.get((c0 + i) + "," + (r0 + j)); if (b) for (const a of b) fn(a); } };
  // ---- the network ----
  const N = [], NH = new Map(), nk = (x, y) => ((x / D) | 0) + "," + ((y / D) | 0);
  const fusions = [];
  function addNode(x, y, parent, tree, it) {
    const n = { x, y, parent, tree, it, id: N.length, kids: 0, desc: 1 };
    N.push(n); if (parent) parent.kids++;
    const k = nk(x, y); let b = NH.get(k); if (!b) NH.set(k, (b = [])); b.push(n);
    nearA(x, y, (a) => { if (!a.alive) return; const d = Math.hypot(a.x - x, a.y - y); if (d < Kd) a.alive = false; else if (d < a.bd) { a.bd = d; a.best = n.id; } });
    return n;
  }
  const nearN = (x, y, r, fn) => { const c0 = (x / D) | 0, r0 = (y / D) | 0, s = Math.ceil(r / D); for (let j = -s; j <= s; j++) for (let i = -s; i <= s; i++) { const b = NH.get((c0 + i) + "," + (r0 + j)); if (b) for (const n of b) fn(n); } };
  // roots: start on each letter's edge (roots: only the lower edge)
  let tree = 0;
  for (const L of letters) {
    if (TEXT && (!(L.miny < by0 + f * 0.5 || L.maxy > by1 - f * 0.5 || L.minx < bx0 + f || L.maxx > bx1 - f) || Math.random() < 0.45)) continue;   // text: grow from the block's outer edge
    const rim = L.cells.filter((c) => c.depth === 0 && (!ROOTS || c.y > (L.miny + L.maxy) / 2));
    const n = TEXT ? 1 : Math.max(3, Math.round(rim.length * (CELLS ? 0.04 : 0.06)));
    for (let k = 0; k < n && rim.length; k++) { const c = rim[(Math.random() * rim.length) | 0]; addNode(c.x, c.y, null, tree++, 0); }
  }
  // grow
  const MAXN = 26000; let it = 0;
  for (; it < 900 && N.length < MAXN; it++) {
    const acc = new Map();
    for (const a of A) { if (!a.alive || a.best < 0) continue; const n = N[a.best], dx = a.x - n.x, dy = a.y - n.y, d = Math.hypot(dx, dy) || 1; const v = acc.get(n.id) || [0, 0]; v[0] += dx / d; v[1] += dy / d; acc.set(n.id, v); }
    if (!acc.size) break;
    let grew = 0;
    for (const [id, v] of acc) {
      const n = N[id], L = Math.hypot(v[0], v[1]); if (L < 1e-3) continue;
      let ang = Math.atan2(v[1], v[0]) + (Math.random() - 0.5) * (CELLS ? 0.12 : 0.35);
      if (CELLS && n.parent) { const pa = Math.atan2(n.y - n.parent.y, n.x - n.parent.x); let d = ang - pa; d = Math.atan2(Math.sin(d), Math.cos(d)); ang = pa + Math.max(-0.45, Math.min(0.45, d)); }   // tubes bend gently
      if (ROOTS) ang += Math.atan2(Math.sin(Math.PI / 2 - ang), Math.cos(Math.PI / 2 - ang)) * 0.08;   // a pull downward
      const x = n.x + Math.cos(ang) * D, y = n.y + Math.sin(ang) * D;
      let close = null; nearN(x, y, D * 0.9, (m) => { if (!close && m !== n && m !== n.parent && Math.hypot(m.x - x, m.y - y) < D * 0.6) close = m; });
      if (close) { if (close.tree !== n.tree && fusions.length < 4000) fusions.push([n, close]); continue; }
      if (geo.inside(x, y) && !CELLS) continue;
      addNode(x, y, n, n.tree, it + 1); grew++;
    }
    if (!grew) break;
  }
  const iters = Math.max(1, it), GROW = 12;   // the whole growth plays out over about 12 seconds
  for (const n of N) n.born = 0.4 + (n.it / iters) * GROW;
  for (let i = N.length - 1; i > 0; i--) { const n = N[i]; if (n.parent) n.parent.desc += n.desc; }
  // thickness (pipe model): thicker the more grows beyond it
  const base = CELLS ? 0 : Math.max(0.5, D * 0.1), gain = CELLS ? 0 : D * (ROOTS ? 0.14 : 0.075);
  for (const n of N) n.w = base + gain * Math.pow(n.desc, 0.42) * (0.6 + 0.6 * dens);
  const leaves = N.filter((n) => !n.kids && n.parent);
  // text: lay the paragraph along the branches
  const glyphs = [];
  if (TEXT) {
    const words = String(S.text || "").replace(/\s+/g, " ").trim() || "mycelium", fam = S.font, wgt = S.fontWeight;
    const mc = document.createElement("canvas").getContext("2d"), cache = new Map();
    const adv = (ch) => { let w = cache.get(ch); if (w === undefined) { mc.font = `${wgt} 100px "${fam}", serif`; w = mc.measureText(ch).width / 100; cache.set(ch, w); } return w; };
    const sMax = f * (0.5 + 0.4 * extra), size = (n) => Math.min(sMax, 1.5 + 0.8 * Math.pow(n.desc, 0.5) * (0.4 + extra));
    const kids = N.map(() => []); for (const n of N) if (n.parent) kids[n.parent.id].push(n);
    for (const k of kids) k.sort((a, b) => b.desc - a.desc);
    let idx = (Math.random() * words.length) | 0;
    const nextWord = () => { let n = 0; while (words[idx % words.length] !== " " && n++ < words.length) idx++; idx = (idx + 1) % words.length; };
    const stack = N.filter((n) => !n.parent).map((r) => [r]);
    while (stack.length && glyphs.length < 14000) {
      // the biggest branches get their words first
      let bi = 0; for (let k = 1; k < stack.length; k++) if (stack[k][stack[k].length - 1].desc > stack[bi][stack[bi].length - 1].desc) bi = k;
      const path = stack.splice(bi, 1)[0]; let n = path[path.length - 1];
      while (kids[n.id].length) { const [main, ...rest] = kids[n.id]; for (const r of rest) stack.push([n, r]); path.push(main); n = main; }
      // walk along this path laying letters, as big as the branch is thick
      nextWord(); let carry = 0;
      for (let i = 1; i < path.length; i++) {
        const a = path[i - 1], b = path[i], L = Math.hypot(b.x - a.x, b.y - a.y); if (!L) continue;
        const sz = size(b); if (sz < 3.2) break;   // too small to read: from here on it is bare hyphae
        const ang = Math.atan2(b.y - a.y, b.x - a.x);
        let d = carry;
        while (d < L) { const ch = words[idx % words.length], w = adv(ch) * sz * 1.04; if (ch !== " ") glyphs.push({ ch, x: a.x + (b.x - a.x) * (d / L), y: a.y + (b.y - a.y) * (d / L), a: ang, s: Math.round(sz * 2) / 2, born: a.born }); idx++; d += w; }
        carry = d - L;
      }
    }
    glyphs.sort((g, h) => g.s - h.s);
  }
  // roots: feathery plumes along some branches
  const plumes = [];
  if (ROOTS) {
    const cand = N.filter((n) => n.desc > 6 && n.desc < 120 && n.parent && Math.random() < 0.02 + 0.1 * extra);
    for (const b of cand) {
      let n = b, k = 0;
      while (n && n.parent && k < 22) {
        const a = Math.atan2(n.y - n.parent.y, n.x - n.parent.x), len = D * (3.2 - k * 0.1) * (0.7 + 0.6 * extra);
        for (const sg of [-1, 1]) { const h = a + sg * (0.5 + Math.random() * 0.4); plumes.push({ x: n.x, y: n.y, x2: n.x + Math.cos(h) * len, y2: n.y + Math.sin(h) * len, born: n.born + 0.6 }); }
        n = n.parent; k++;
      }
    }
  }
  // nodes: where many branches meet (veins)
  const knots = mode === "veins" ? N.filter((n) => n.kids >= 2 && n.desc > 60 && Math.random() < 0.03 + 0.2 * extra) : [];
  // cells: tufts at the tips
  const tufts = CELLS ? leaves.filter(() => Math.random() < 0.05 + 0.3 * extra) : [];

  // ---- life: food flowing back toward the word, as light along the branches ----
  let flows = [], lastFlow = 0;
  function sendFlow(n) { if (!n) return; const path = []; while (n && path.length < 400) { path.push(n); n = n.parent; } if (path.length > 6) flows.push({ path, pos: 0, speed: 30 + Math.random() * 30 }); }

  const sm = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  return {
    step(dt) {
      const t = env.t;
      if (!TEXT && life > 0.02 && t > 2 && t - lastFlow > 1 / (life * 14) && leaves.length) {
        lastFlow = t;
        for (let k = 0; k < 20; k++) { const n = leaves[(Math.random() * leaves.length) | 0]; if (n.born < t) { sendFlow(n); break; } }
      }
      flows = flows.filter((fl) => (fl.pos += dt * fl.speed / D) < fl.path.length);
    },
    pointerDown(x, y) { let c = 0; for (const n of leaves) if (n.born < env.t && Math.hypot(n.x - x, n.y - y) < f * 0.8 && c++ < 25) sendFlow(n); },
    command() {},
    status() { return env.t < GROW ? "growing" : "alive"; },
    render(ctx, screen, ink) {
      const t = env.t, wt = S.weight ?? 1;
      ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = ink; ctx.fillStyle = ink; ctx.globalAlpha = 1;
      if (!CELLS) geo.drawText(ctx);
      if (TEXT) {
        // the hyphae: hair-fine threads that the words ride on (and that carry on where the words end)
        ctx.globalAlpha = 0.45; ctx.lineWidth = 0.6 * wt; ctx.beginPath();
        for (const n of N) if (n.parent && n.born <= t) { ctx.moveTo(n.parent.x, n.parent.y); ctx.lineTo(n.x, n.y); }
        ctx.stroke(); ctx.globalAlpha = 1;
        ctx.textBaseline = "middle"; ctx.textAlign = "left"; let last = 0;
        for (const g of glyphs) { if (g.born > t) continue; if (g.s !== last) { ctx.font = `${S.fontWeight} ${g.s}px "${S.font}", serif`; last = g.s; } ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.a); ctx.fillText(g.ch, 0, 0); ctx.restore(); }
      }
      if (CELLS) { ctx.globalAlpha = 0.16; geo.drawText(ctx); ctx.globalAlpha = 1; }
      if (TEXT) {}
      else if (CELLS) {
        // tubes: two walls, cross-walls every few segments, tufts at the tips
        const tw = D * 0.42;
        ctx.lineWidth = 0.9 * wt; ctx.beginPath();
        for (const n of N) {
          const q = n.parent; if (!q || n.born > t) continue;
          const r = q.parent || q, dx = n.x - r.x, dy = n.y - r.y, L = Math.hypot(dx, dy) || 1, ox = (-dy / L) * tw, oy = (dx / L) * tw;   // averaged direction: smooth joints
          ctx.moveTo(q.x + ox, q.y + oy); ctx.lineTo(n.x + ox, n.y + oy); ctx.moveTo(q.x - ox, q.y - oy); ctx.lineTo(n.x - ox, n.y - oy);
          if (n.it % 3 === 0) { ctx.moveTo(n.x + ox, n.y + oy); ctx.lineTo(n.x - ox, n.y - oy); }
        }
        ctx.stroke();
        ctx.lineWidth = 0.7 * wt; ctx.beginPath();
        for (const n of tufts) {
          if (n.born + 0.6 > t) continue;
          const a = Math.atan2(n.y - n.parent.y, n.x - n.parent.x), g = sm((t - n.born - 0.6) / 1.2);
          for (let k = 0; k < 9; k++) { const h = a + (k / 8 - 0.5) * 1.4, l = D * 2.2 * g; ctx.moveTo(n.x, n.y); ctx.lineTo(n.x + Math.cos(h) * l, n.y + Math.sin(h) * l); }
        }
        ctx.stroke();
      } else {
        // branches, grouped by thickness; each thickens as it matures
        const groups = new Map();
        for (const n of N) {
          if (!n.parent || n.born > t) continue;
          const w = Math.round(n.w * wt * (0.35 + 0.65 * sm((t - n.born) / 4)) * 4) / 4;
          let g = groups.get(w); if (!g) groups.set(w, (g = [])); g.push(n);
        }
        for (const [w, list] of groups) { ctx.lineWidth = w; ctx.beginPath(); for (const n of list) { ctx.moveTo(n.parent.x, n.parent.y); ctx.lineTo(n.x, n.y); } ctx.stroke(); }
        ctx.lineWidth = base * wt; ctx.beginPath(); for (const [a, b] of fusions) if (a.born < t && b.born < t) { ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); } ctx.stroke();
        for (const n of knots) if (n.born + 1 < t) { ctx.beginPath(); ctx.arc(n.x, n.y, (n.w * 0.8 + D * 0.25) * wt * sm((t - n.born - 1) / 2), 0, 6.283); ctx.fill(); }
        if (plumes.length) { ctx.globalAlpha = 0.7; ctx.lineWidth = 0.5 * wt; ctx.beginPath(); for (const q of plumes) if (q.born < t) { const g = sm((t - q.born) / 1.5); ctx.moveTo(q.x, q.y); ctx.lineTo(q.x + (q.x2 - q.x) * g, q.y + (q.y2 - q.y) * g); } ctx.stroke(); ctx.globalAlpha = 1; }
      }
      // food flowing to the word: a run of light along the branch (the microscope draws this as living hyphae)
      ctx.active = true;
      for (const fl of flows) {
        const i = Math.floor(fl.pos); ctx.beginPath(); let s = false;
        for (let k = Math.max(0, i - 10); k <= Math.min(fl.path.length - 1, i); k++) { const n = fl.path[k]; if (!s) { ctx.moveTo(n.x, n.y); s = true; } else ctx.lineTo(n.x, n.y); }
        const n0 = fl.path[Math.min(fl.path.length - 1, i)];
        ctx.globalAlpha = 0.9; ctx.lineWidth = ((n0.w || D * 0.3) + 1.5) * wt; ctx.stroke();
      }
      ctx.active = false; ctx.globalAlpha = 1;
    },
  };
}
