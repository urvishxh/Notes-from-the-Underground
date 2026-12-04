// Mycelium Lab · colony (paragraph): text that grows by the rules of mycelium
// ------------------------------------------------------------------
// Compare with Words (tangle), which is tuned to look like a scribbled mass. Here the growth follows
// how a real colony spreads:
//   spore      a few threads of text germinate from one point in the centre
//   tip growth each thread grows only at its tip, one letter at a time, turning gently
//   branching  behind the tip a thread forks; the branch carries on with the next word (Branching)
//   avoidance  tips steer away from ground other threads already hold, so the colony spreads outward
//              as an expanding ring rather than piling up
//   fusion     a tip that runs into another thread joins it and stops (anastomosis)
//   foragers   at the edge, where there is free ground, threads run on further: the long searching
//              hyphae. Older ground near the centre has branched the most and is the densest
// Finished letters are kept on a stored layer, so it stays smooth. Click to drop a new spore.
function createTextColonyEngine(env, S) {
  const p = env.p, W = env.W, H = env.H;
  const text = String(S.text || "").replace(/\s+/g, " ").trim() || "mycelium";
  const fam = S.font, wgt = S.fontWeight;
  const branch = 0.15 + 0.5 * (S.density ?? 0.5), reach = S.spread ?? 0.6, s0 = 6 + 12 * (S.extra ?? 0.3);
  const mc = document.createElement("canvas").getContext("2d"), cache = new Map();
  const adv = (ch) => { let w = cache.get(ch); if (w === undefined) { mc.font = `${wgt} 100px "${fam}", sans-serif`; w = mc.measureText(ch).width / 100; cache.set(ch, w); } return w; };
  const glyphs = [], HC = Math.max(8, s0 * 1.6), hash = new Map();
  const key = (x, y) => ((x / HC) | 0) + "," + ((y / HC) | 0);
  const near = (x, y, r, fn) => { const c0 = ((x - r) / HC) | 0, c1 = ((x + r) / HC) | 0, r0 = ((y - r) / HC) | 0, r1 = ((y + r) / HC) | 0; for (let cy = r0; cy <= r1; cy++) for (let cx = c0; cx <= c1; cx++) { const b = hash.get(cx + "," + cy); if (b) for (const g of b) fn(g); } };
  const STEP_T = 1 / 40;   // seconds per letter at each tip
  let tipSeq = 0;
  const wordAfter = (i) => { let k = i % text.length, n = 0; while (text[k] !== " " && n++ < text.length) k = (k + 1) % text.length; return (k + 1) % text.length; };

  function colony(ox, oy, t0) {
    const maxR = Math.hypot(W, H) * (0.18 + 0.45 * reach);
    let tips = [];
    const n0 = 12;
    for (let k = 0; k < n0; k++) { const h = (k / n0) * 6.283 + Math.random() * 0.4; tips.push({ x: ox + Math.cos(h) * s0, y: oy + Math.sin(h) * s0, h, turn: 0, size: s0, i: wordAfter((Math.random() * text.length) | 0), id: tipSeq++, n: 0 }); }
    let tick = 0;
    while (tips.length && glyphs.length < 16000 && tick < 4000) {
      tick++;
      const born = [], alive = [];
      for (const tp of tips) {
        const ch = text[tp.i % text.length], w = (adv(ch) * 1.05 + (S.tracking || 0)) * tp.size;
        // turn gently; steer away from ground other threads hold; lean outward from the spore
        tp.turn = tp.turn * 0.85 + (Math.random() - 0.5) * 0.035; let h = tp.h + tp.turn;
        let rx = 0, ry = 0, crowd = 0, hit = false;
        near(tp.x, tp.y, tp.size * 3, (g) => {
          if (g.id === tp.id) return;
          const dx = tp.x - g.x, dy = tp.y - g.y, d = Math.hypot(dx, dy) || 1;
          rx += dx / d / d; ry += dy / d / d; crowd++;
          if (tp.n > 4 && d < Math.max(tp.size, g.s) * 0.55) hit = true;
        });
        if (hit) continue;   // fusion: it joins the thread it met and stops
        if (rx || ry) { let da = Math.atan2(ry, rx) - h; da = Math.atan2(Math.sin(da), Math.cos(da)); h += da * Math.min(0.25, Math.hypot(rx, ry) * tp.size * 0.8); }
        const od = Math.hypot(tp.x - ox, tp.y - oy);
        { let da = Math.atan2(tp.y - oy, tp.x - ox) - h; da = Math.atan2(Math.sin(da), Math.cos(da)); h += da * 0.02; }
        tp.h = h;
        if (crowd > 26 && tp.n > 6) continue;   // no free ground left here
        if (od > maxR || tp.x < 4 || tp.y < 4 || tp.x > W - 4 || tp.y > H - 4) continue;
        if (ch !== " ") { const g = { ch, x: tp.x, y: tp.y, a: h, s: Math.round(tp.size * 2) / 2, born: t0 + tick * STEP_T, id: tp.id }; glyphs.push(g); const k = key(g.x, g.y); let b = hash.get(k); if (!b) hash.set(k, (b = [])); b.push(g); }
        tp.x += Math.cos(h) * w; tp.y += Math.sin(h) * w; tp.i++; tp.n++;
        // branching behind the tip, at a word break: the branch carries on with the next word
        if (ch === " " && tp.n > 4 && tips.length + born.length < 900 && Math.random() < branch) {
          const sg = Math.random() < 0.5 ? -1 : 1;
          born.push({ x: tp.x, y: tp.y, h: h + sg * p.random(0.45, 0.9), turn: 0, size: Math.max(4, tp.size * 0.96), i: wordAfter(tp.i + 5), id: tipSeq++, n: 0 });
        }
        // subapical branching: now and then a new branch also sprouts further back along the thread
        if (tp.trail && tp.trail.length > 14 && Math.random() < branch * 0.05 && tips.length + born.length < 900) {
          const q = tp.trail[(Math.random() * (tp.trail.length - 10)) | 0], sg = Math.random() < 0.5 ? -1 : 1;
          born.push({ x: q[0], y: q[1], h: q[2] + sg * p.random(0.6, 1.1), turn: 0, size: Math.max(4, tp.size * 0.94), i: wordAfter(tp.i + 11), id: tipSeq++, n: 0 });
        }
        (tp.trail || (tp.trail = [])).push([tp.x, tp.y, h]); if (tp.trail.length > 60) tp.trail.shift();
        alive.push(tp);
      }
      tips = alive.concat(born);
    }
    glyphs.sort((a, b) => a.born - b.born);
  }
  colony(W / 2, H / 2, 0.2);

  let layer = null, cached = 0, end = glyphs.length ? glyphs[glyphs.length - 1].born : 0;
  const draw = (ctx, g) => { ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.a); ctx.fillText(g.ch, 0, 0); ctx.restore(); };
  const fontFor = (ctx, s, st) => { if (st.s !== s) { ctx.font = `${wgt} ${s}px "${fam}", sans-serif`; st.s = s; } };
  return {
    step() {},
    pointerDown(x, y) { colony(x, y, env.t); end = Math.max(end, glyphs[glyphs.length - 1].born); layer = null; },
    command() {},
    status() { return env.t < end ? "the colony is spreading" : "grown · click to drop a new spore"; },
    render(ctx, screen, ink) {
      const t = env.t;
      ctx.fillStyle = ink; ctx.textBaseline = "middle"; ctx.textAlign = "left"; ctx.globalAlpha = 1;
      if (!screen) { const st = {}; for (const g of glyphs) { if (g.born > t) break; fontFor(ctx, g.s, st); draw(ctx, g); } return; }
      const d = p.pixelDensity();
      if (!layer || layer.ink !== ink || layer.d !== d) {
        const c = document.createElement("canvas"); c.width = Math.round(W * d); c.height = Math.round(H * d);
        const x = c.getContext("2d"); x.setTransform(d, 0, 0, d, 0, 0); x.textBaseline = "middle"; x.textAlign = "left"; x.fillStyle = ink;
        layer = { c, x, ink, d, st: {} }; cached = 0;
      }
      while (cached < glyphs.length && glyphs[cached].born <= t) { fontFor(layer.x, glyphs[cached].s, layer.st); draw(layer.x, glyphs[cached++]); }
      ctx.drawImage(layer.c, 0, 0, W, H);
    },
  };
}
