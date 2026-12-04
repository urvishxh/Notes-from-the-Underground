// Mycelium Lab · decay and material (type)
// ------------------------------------------------------------------
// decay     a full life cycle: (1) digest: spores land on the solid letters and hyphae spread inside them,
//           eating the letter wherever they pass, so it turns into a mycelium structure; (2) spread: strands
//           grow out of the letters across the page; (3) retreat: the strands withdraw from their tips back
//           to where they began; (4) decompose: what is left fades into the page, until it is blank.
//           Spores · Appetite · Spread
// material  the letters are grown like mycelium bricks: each letter is a mould, the fungus starts from a few
//           inoculation points and grows through it as dense white felt, front by front, until the form
//           is full; a fuzzy skin pokes out at the edges, then the felt compacts into a solid object.
//           Density · Growth speed · Fuzz
// Grown hairs are kept on a stored layer, so it stays smooth.
function createMaterialEngine(env, S, geo, mode) {
  const p = env.p, W = env.W, H = env.H, f = geo.fontPx, DECAY = mode === "decay";
  const a1 = S.density ?? 0.5, a2 = S.spread ?? 0.5, a3 = S.extra ?? 0.5;
  const inside = (x, y) => geo.inside(x, y), counter = (x, y) => geo.inCounter(x, y);
  const STEP = Math.max(1.5, f / 120);
  const segs = [];   // { x0, y0, x1, y1, w, a, born }
  let mask = null;   // decay: the solid letters, eaten away as hyphae pass
  const eaten = [];  // decay: { x, y, r, born } bites, applied to the mask in time order
  let bitesDone = 0, END = 0;

  if (DECAY) {
    // hyphae grow inside the letters from spores, turning back at the outline; each step digests a little
    const nSpores = Math.round(geo.letters.length * (1 + 5 * a1)), r = STEP * (2.2 + 3 * a2);
    const tips = [];
    for (let k = 0; k < nSpores; k++) {
      const L = geo.letters[k < geo.letters.length ? k : (Math.random() * geo.letters.length) | 0], c = L.cells[(Math.random() * L.cells.length) | 0];
      const born = 0.8 + Math.random() * 6;
      for (let m = 0; m < 5; m++) tips.push({ x: c.x, y: c.y, h: Math.random() * 6.283, turn: 0, t: born, left: 90 + Math.random() * 200 });
    }
    const dt = 1 / (30 + 30 * a2);   // seconds per step: Appetite makes it faster and hungrier
    let guard = 0;
    while (tips.length && segs.length < 60000 && guard++ < 400000) {
      const tp = tips.shift();
      tp.turn = tp.turn * 0.85 + (Math.random() - 0.5) * 0.18; let h = tp.h + tp.turn;
      let nx = tp.x + Math.cos(h) * STEP, ny = tp.y + Math.sin(h) * STEP;
      if (!inside(nx, ny)) {
        let ok = false;
        for (let k = 1; k <= 10 && !ok; k++) for (const sg of [1, -1]) { const h2 = h + sg * k * 0.3, tx = tp.x + Math.cos(h2) * STEP, ty = tp.y + Math.sin(h2) * STEP; if (inside(tx, ty)) { h = h2; nx = tx; ny = ty; ok = true; break; } }
        if (!ok) continue;
      }
      tp.t += dt;
      segs.push({ x0: tp.x, y0: tp.y, x1: nx, y1: ny, w: 0.7, a: 0.85, born: tp.t });
      eaten.push({ x: nx, y: ny, r: r * (0.7 + Math.random() * 0.6), born: tp.t });
      tp.x = nx; tp.y = ny; tp.h = h; tp.left--;
      if (tp.left > 0) tips.push(tp);
      if (Math.random() < 0.04 && tips.length < 600) tips.push({ x: nx, y: ny, h: h + (Math.random() < 0.5 ? -1 : 1) * (0.5 + Math.random() * 0.6), turn: 0, t: tp.t, left: 40 + Math.random() * 120 });
    }
    // spread: strands grow out of the letters over the page, branching as they go
    let mid = 0; for (const sg of segs) mid = Math.max(mid, sg.born);
    const out = [];
    for (const L of geo.letters) {
      const edge = L.cells.filter((c) => c.depth === 0);
      for (let k = 0; k < Math.round(edge.length * (0.015 + 0.05 * a3)); k++) {
        const c = edge[(Math.random() * edge.length) | 0];
        let ox = 0, oy = 0; for (let d = 0; d < 12; d++) { const a = (d / 12) * 6.283; if (!inside(c.x + Math.cos(a) * STEP * 2, c.y + Math.sin(a) * STEP * 2)) { ox += Math.cos(a); oy += Math.sin(a); } }
        if (!ox && !oy) continue;
        out.push({ x: c.x, y: c.y, h: Math.atan2(oy, ox) + (Math.random() - 0.5) * 0.8, turn: 0, t: mid * (0.35 + 0.5 * Math.random()), left: (40 + 260 * a3) * (0.4 + Math.random()) });
      }
    }
    guard = 0;
    while (out.length && segs.length < 70000 && guard++ < 300000) {
      const tp = out.shift();
      tp.turn = tp.turn * 0.85 + (Math.random() - 0.5) * 0.12; tp.h += tp.turn;
      const nx = tp.x + Math.cos(tp.h) * STEP * 1.4, ny = tp.y + Math.sin(tp.h) * STEP * 1.4;
      if (nx < 2 || ny < 2 || nx > W - 2 || ny > H - 2 || counter(nx, ny)) continue;
      tp.t += dt * 1.2;
      segs.push({ x0: tp.x, y0: tp.y, x1: nx, y1: ny, w: 0.6, a: 0.6, born: tp.t, out: true });
      tp.x = nx; tp.y = ny; tp.left--;
      if (tp.left > 0) out.push(tp);
      if (Math.random() < 0.03 && out.length < 500) out.push({ x: nx, y: ny, h: tp.h + (Math.random() < 0.5 ? -1 : 1) * (0.4 + Math.random() * 0.6), turn: 0, t: tp.t, left: tp.left * 0.6 });
    }
    eaten.sort((a, b) => a.born - b.born);
  } else {
    // material: grow through each letter from inoculation points, as a front (distance through the letter)
    const g = geo.cell, key = (x, y) => Math.round(x / g) + "," + Math.round(y / g);
    const speed = 0.35 + 1.6 * a2;   // Growth speed: cells per... the front's pace
    for (const L of geo.letters) {
      const cells = L.cells.filter((c) => !counter(c.x, c.y)); if (!cells.length) continue;
      const map = new Map(); for (const c of cells) map.set(key(c.x, c.y), c);
      const dist = new Map(), q = [];
      const nSeed = 1 + Math.round(Math.random() * 2);
      for (let k = 0; k < nSeed; k++) { const c = cells[(Math.random() * cells.length) | 0]; dist.set(c, 0); q.push(c); }
      const spread = (from) => { for (let h = from; h < q.length; h++) {
        const c = q[h], d = dist.get(c);
        for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const n = map.get(key(c.x + dx * g, c.y + dy * g)); if (n && !dist.has(n)) { dist.set(n, d + 1 + Math.random() * 0.6); q.push(n); } }
      } };
      spread(0);
      // separate parts of a letter (the dot of an i, pieces split by a counter) get their own inoculation
      for (const c of cells) if (!dist.has(c)) { const h = q.length; dist.set(c, 4 + Math.random() * 8); q.push(c); spread(h); }
      let maxD = 1; for (const v of dist.values()) maxD = Math.max(maxD, v);
      const t0 = 0.5 + Math.random() * 1.5, per = (STEP * 1.2) / (g * speed * 8);
      const stride = Math.max(1, Math.round(STEP * 1.6 / g));
      for (const c of cells) {
        if (((c.x / g) | 0) % stride || ((c.y / g) | 0) % stride) continue;
        const born = t0 + (dist.get(c) / maxD) * (4 + 10 * (1 - a2));   // every letter fills in 4-14 s (Growth speed)
        const n = 1 + Math.round(a1 * 3);
        for (let m = 0; m < n; m++) {   // a little curl of felt at this spot
          let x = c.x + (Math.random() - 0.5) * g * 2, y = c.y + (Math.random() - 0.5) * g * 2, h = Math.random() * 6.283;
          const len = 3 + ((Math.random() * 6) | 0), edgeFuzz = c.depth === 0 && Math.random() < 0.25 + 0.6 * a3;
          for (let s = 0; s < len; s++) {
            h += (Math.random() - 0.5) * 1.2;
            const nx = x + Math.cos(h) * STEP, ny = y + Math.sin(h) * STEP;
            if (!edgeFuzz && !inside(nx, ny)) break;
            if (counter(nx, ny)) break;
            segs.push({ x0: x, y0: y, x1: nx, y1: ny, w: 0.6, a: 0.35 + 0.3 * Math.random(), born: born + s * 0.03 });
            x = nx; y = ny;
          }
          if (edgeFuzz) {   // fuzz: a longer hair out of the skin
            let fx = c.x, fy = c.y, fh = Math.random() * 6.283;
            for (let s = 0; s < 4 + a3 * 10; s++) { fh += (Math.random() - 0.5) * 0.5; const nx = fx + Math.cos(fh) * STEP, ny = fy + Math.sin(fh) * STEP; if (counter(nx, ny)) break; segs.push({ x0: fx, y0: fy, x1: nx, y1: ny, w: 0.5, a: 0.4, born: born + 0.5 + s * 0.04 }); fx = nx; fy = ny; }
          }
        }
      }
    }
  }
  segs.sort((a, b) => a.born - b.born);
  END = segs.length ? segs[segs.length - 1].born : 0;
  // decay: after everything has grown, strands retreat (newest first, so they pull back from their tips toward
  // where they began), then what is left of the letters decomposes into the page
  const R0 = END + 3, RETREAT = 14, GONE = R0 + RETREAT;   // hold, then a slow retreat
  if (DECAY) { let first = Infinity; for (const sg of segs) first = Math.min(first, sg.born); for (const sg of segs) sg.die = R0 + ((END - sg.born) / Math.max(1, END - first)) * RETREAT; }

  let layer = null, cached = 0;
  function mkCanvas(ink, d) { const c = document.createElement("canvas"); c.width = Math.round(W * d); c.height = Math.round(H * d); const x = c.getContext("2d"); x.setTransform(d, 0, 0, d, 0, 0); x.lineCap = "round"; x.strokeStyle = ink; x.fillStyle = ink; return { c, x, ink, d }; }
  function seg(ctx, s) { ctx.globalAlpha = s.a; ctx.lineWidth = s.w * (S.weight ?? 1); ctx.beginPath(); ctx.moveTo(s.x0, s.y0); ctx.lineTo(s.x1, s.y1); ctx.stroke(); }
  return {
    step() {},
    pointerDown() {},
    command() {},
    status() { const t = env.t; return DECAY ? (t < END * 0.5 ? "the fungus is digesting the letters" : t < R0 ? "strands spread over the page" : t < GONE ? "the strands retreat; the letters decompose" : "returned to the page · Grow again to restart") : t < END ? "the mycelium is growing through the mould" : t < END + 4 ? "compacting" : "grown material"; },
    render(ctx, screen, ink) {
      const t = env.t, d = screen ? p.pixelDensity() : 2;
      ctx.lineCap = "round"; ctx.strokeStyle = ink; ctx.fillStyle = ink;
      if (DECAY) {
        // the solid letters, with every bite taken so far removed
        if (!mask || mask.ink !== ink || mask.d !== d || bitesDone > eaten.length || (eaten[bitesDone - 1] && eaten[bitesDone - 1].born > t)) { mask = mkCanvas(ink, d); geo.drawText(mask.x); bitesDone = 0; }
        mask.x.globalCompositeOperation = "destination-out"; mask.x.beginPath();
        while (bitesDone < eaten.length && eaten[bitesDone].born <= t) { const b = eaten[bitesDone++]; mask.x.moveTo(b.x + b.r, b.y); mask.x.arc(b.x, b.y, b.r, 0, 6.283); }
        mask.x.fill(); mask.x.globalCompositeOperation = "source-over";
        const fadeL = 1 - Math.max(0, Math.min(1, (t - R0) / RETREAT));   // the letters' remains decompose
        if (fadeL > 0) { ctx.globalAlpha = fadeL; ctx.drawImage(mask.c, 0, 0, W, H); }
        if (t < R0) {   // growing: finished strands are kept on a stored layer
          if (!screen) { for (const s of segs) { if (s.born > t) break; seg(ctx, s); } ctx.globalAlpha = 1; return; }
          if (!layer || layer.ink !== ink || layer.d !== d) { layer = mkCanvas(ink, d); cached = 0; }
          while (cached < segs.length && segs[cached].born <= t) seg(layer.x, segs[cached++]);
          ctx.globalAlpha = 1; ctx.drawImage(layer.c, 0, 0, W, H); return;
        }
        // retreating: only the strands that have not withdrawn yet, fading as they go
        layer = null;
        const k = Math.max(0, 1 - (t - R0) / (RETREAT + 2));
        ctx.lineWidth = 0.65 * (S.weight ?? 1);
        for (const [sel, al] of [[false, 0.85], [true, 0.6]]) {
          ctx.globalAlpha = al * (0.3 + 0.7 * k); ctx.beginPath();
          for (const s of segs) if (!!s.out === sel && t < s.die) { ctx.moveTo(s.x0, s.y0); ctx.lineTo(s.x1, s.y1); }
          ctx.stroke();
        }
        ctx.globalAlpha = 1; return;
      } else {
        // the felt compacts into a solid object once it is grown
        const k = Math.max(0, Math.min(1, (t - END) / 4));
        if (k > 0) { ctx.globalAlpha = 0.85 * k; geo.drawText(ctx); }
        if (!screen) { for (const s of segs) { if (s.born > t) break; seg(ctx, s); } ctx.globalAlpha = 1; return; }
      }
      if (!layer || layer.ink !== ink || layer.d !== d) { layer = mkCanvas(ink, d); cached = 0; }
      while (cached < segs.length && segs[cached].born <= t) seg(layer.x, segs[cached++]);
      ctx.globalAlpha = 1;
      ctx.drawImage(layer.c, 0, 0, W, H); ctx.globalAlpha = 1;
    },
  };
}
