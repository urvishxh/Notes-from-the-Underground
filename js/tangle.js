// Mycelium Lab · tangle (paragraph)
// ------------------------------------------------------------------
// Your text becomes hair-like hyphae. Many threads start from one area, each carrying the paragraph from
// a random word, laid letter by letter along its path.
//   wander    each thread turns by an amount that itself drifts slowly, so it curves, sometimes loops,
//             then straightens out again (like a hypha)
//   tangle    threads cross each other freely; most stay near where they started and build a dense mass
//   tendrils  a few threads wander far out across the page, trailing away from the mass
//   grow      every thread grows letter by letter from its start, so you watch the tangle form
//   Density   how many threads · Spread  how far they wander · Word size  how big the letters are
// Finished letters are drawn once onto a stored layer, so it stays smooth. Click to start a new tangle.
function createTangleEngine(env, S) {
  const p = env.p, W = env.W, H = env.H;
  const text = String(S.text || "").replace(/\s+/g, " ").trim() || "mycelium";
  const fam = S.font, wgt = S.fontWeight, dens = S.density ?? 0.5, spread = S.spread ?? 0.6, s0 = 6 + 12 * (S.extra ?? 0.3);
  const mc = document.createElement("canvas").getContext("2d"), cache = new Map();
  const adv = (ch) => { let w = cache.get(ch); if (w === undefined) { mc.font = `${wgt} 100px "${fam}", sans-serif`; w = mc.measureText(ch).width / 100; cache.set(ch, w); } return w; };
  const glyphs = [];
  const SPEED = 55;   // letters per second along each thread

  function tangle(ox, oy, t0, count) {
    const mass = Math.min(W, H) * (0.18 + 0.25 * spread);
    for (let k = 0; k < count; k++) {
      // a thread: starts inside the mass, carries the text from a random word
      const r = Math.abs(p.randomGaussian(0, mass * 0.45)), a0 = Math.random() * 6.283;
      let x = ox + Math.cos(a0) * r, y = oy + Math.sin(a0) * r, h = Math.random() * 6.283, turn = 0;
      const tendril = Math.random() < 0.12 + 0.2 * spread;
      const letters = tendril ? Math.round(p.random(120, 420) * (0.5 + spread)) : Math.round(p.random(40, 160));
      const size = s0 * p.random(0.7, 1.15);
      let i = (Math.random() * text.length) | 0; while (text[i] !== " " && i < text.length - 1) i++; i++;
      const born0 = t0 + Math.random() * (2 + 4 * spread);
      for (let n = 0; n < letters; n++) {
        const ch = text[i % text.length], w = (adv(ch) * 1.05 + (S.tracking || 0)) * size;
        // the turn drifts slowly: curves, the odd loop, then straight again
        turn = turn * 0.9 + (Math.random() - 0.5) * 0.07;
        h += turn * (w / 7);
        // threads of the mass curl back when they stray too far; tendrils keep going
        if (!tendril) { const dx = ox - x, dy = oy - y, d = Math.hypot(dx, dy); if (d > mass) { let da = Math.atan2(dy, dx) - h; da = Math.atan2(Math.sin(da), Math.cos(da)); h += da * 0.03 * Math.min(2, d / mass - 1 + 0.3); } }
        // the page edge turns a thread back in
        const m = 20; if (x < m || y < m || x > W - m || y > H - m) { let da = Math.atan2(H / 2 - y, W / 2 - x) - h; da = Math.atan2(Math.sin(da), Math.cos(da)); h += da * 0.15; }
        if (ch !== " ") glyphs.push({ ch, x, y, a: h, s: Math.round(size * 2) / 2, born: born0 + n / SPEED });
        x += Math.cos(h) * w; y += Math.sin(h) * w; i++;
      }
    }
    glyphs.sort((a, b) => a.born - b.born);
  }
  const ox = W * (0.5 + p.random(-0.1, 0.1)), oy = H * (0.45 + p.random(-0.08, 0.08));
  tangle(ox, oy, 0.2, Math.round(20 + 110 * dens));

  let layer = null, cached = 0;
  function draw(ctx, g) { ctx.save(); ctx.translate(g.x, g.y); ctx.rotate(g.a); ctx.fillText(g.ch, 0, 0); ctx.restore(); }
  function fontFor(ctx, s, st) { if (st.s !== s) { ctx.font = `${wgt} ${s}px "${fam}", sans-serif`; st.s = s; } }
  return {
    step() {},
    pointerDown(x, y) { const n = glyphs.length; tangle(x, y, env.t, Math.round(10 + 40 * dens)); if (glyphs.length !== n) { layer = null; } },
    command() {},
    status() { const shown = glyphs.findIndex((g) => g.born > env.t); return shown < 0 ? "grown · click to start a new tangle" : "growing"; },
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
