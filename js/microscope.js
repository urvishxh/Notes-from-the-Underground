// Mycelium Lab · microscope
// ------------------------------------------------------------------
// A lens that sits between any mode and the canvas. The mode draws as usual; the lens magnifies
// around a focus point, and every thread is redrawn as a hypha seen under a microscope: a translucent
// tube with a wall on each side and septa (cross-walls) at intervals along it, but only where it is
// alive: modes set ctx.active = true while drawing what grows, moves or carries a message. Everything
// else stays hair-fine, so the activity stands out under the lens. Dots stay dots,
// letters stay letters, just magnified. It works for the screen, PNG and SVG alike.
//   view = { cx, cy, Z, W, H, bg }  focus point (in page units), magnification, output size, paper colour
function microscopeCtx(target, view) {
  const { cx, cy, Z, W, H, bg } = view, T0 = view.t || 0;
  const sx = (x, y) => (x - cx) * Z + W / 2, sy = (x, y) => (y - cy) * Z + H / 2;
  let T = { x: 0, y: 0, a: 0 }; const stack = [];
  const wx = (x, y) => T.x + x * Math.cos(T.a) - y * Math.sin(T.a), wy = (x, y) => T.y + x * Math.sin(T.a) + y * Math.cos(T.a);
  let subs = [], cur = null, arcs = [];
  const pad = 80;
  const visible = (pts) => { let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const q of pts) { if (q[0] < x0) x0 = q[0]; if (q[0] > x1) x1 = q[0]; if (q[1] < y0) y0 = q[1]; if (q[1] > y1) y1 = q[1]; } return x1 > -pad && x0 < W + pad && y1 > -pad && y0 < H + pad; };
  const ctx = {
    active: false, lineWidth: 1, lineCap: "round", lineJoin: "round", strokeStyle: "#000", fillStyle: "#000", globalAlpha: 1, font: "10px sans-serif",
    textBaseline: "alphabetic", textAlign: "left", globalCompositeOperation: "source-over", imageSmoothingEnabled: true,
    beginPath() { subs = []; cur = null; arcs = []; },
    moveTo(x, y) { cur = [[sx(wx(x, y), wy(x, y)), sy(wx(x, y), wy(x, y))]]; subs.push(cur); },
    lineTo(x, y) { if (!cur) { this.moveTo(x, y); return; } cur.push([sx(wx(x, y), wy(x, y)), sy(wx(x, y), wy(x, y))]); },
    quadraticCurveTo(qx, qy, x, y) { this.lineTo(qx, qy); this.lineTo(x, y); },
    closePath() { if (cur && cur.length) cur.push(cur[0].slice()); },
    arc(x, y, r) { arcs.push([sx(wx(x, y), wy(x, y)), sy(wx(x, y), wy(x, y)), r * Z]); },
    // a thread becomes a hypha: wall, clear inside, a faint tint of cytoplasm, and septa across it
    stroke() {
      const a = this.globalAlpha, D = Math.min(80, Math.max(this.active ? 10 : 2, this.lineWidth * Z * 0.9));
      for (const pts of subs) {
        if (pts.length < 2 || !visible(pts)) continue;
        if (!this.active) { line(pts, Math.max(0.5, this.lineWidth * Math.pow(Z, 0.3)), this.strokeStyle, a); continue; }   // still threads stay fine
        if (D < 5) { line(pts, this.lineWidth * Z, this.strokeStyle, a); continue; }
        const wall = Math.max(1, D * 0.09), wa = Math.min(1, 0.35 + a * 1.6);
        line(pts, D, this.strokeStyle, wa);
        line(pts, D - wall * 2, bg, 0.55);   // translucent inside: what lies beneath shows through
        line(pts, D - wall * 2, this.strokeStyle, 0.1 + a * 0.15);
        // septa: cross-walls every few diameters; a message passes as a ripple of flashing cross-walls
        const gap = D * 3.2, h = D / 2 - wall; let acc = 0, next = gap * 0.5;
        target.strokeStyle = this.strokeStyle; target.lineCap = "butt";
        // food: granules of cytoplasm streaming inside the tube toward the growing tip
        const grains = [], gGap = D * 0.9, flow = (T0 * 28 * Math.max(1, D / 10)) % gGap;
        let gNext = gGap - flow;
        for (let i = 1; i < pts.length; i++) {
          const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], L = Math.hypot(x1 - x0, y1 - y0); if (!L) continue;
          const nx = -(y1 - y0) / L, ny = (x1 - x0) / L;
          while (next <= acc + L) {
            const u = (next - acc) / L, mx = x0 + (x1 - x0) * u, my = y0 + (y1 - y0) * u;
            const ripple = Math.pow(Math.max(0, Math.sin(next * 0.03 - T0 * 6)), 3);
            target.globalAlpha = Math.min(1, wa * (0.45 + 0.55 * ripple)); target.lineWidth = Math.max(0.8, wall * (0.8 + 0.8 * ripple));
            target.beginPath(); target.moveTo(mx + nx * h, my + ny * h); target.lineTo(mx - nx * h, my - ny * h); target.stroke();
            next += gap;
          }
          while (gNext <= acc + L) {
            const u = (gNext - acc) / L, k = Math.round(gNext / gGap), off = (Math.sin(k * 12.9898) * 0.5) * (h * 0.9);
            grains.push([x0 + (x1 - x0) * u + nx * off, y0 + (y1 - y0) * u + ny * off, 0.6 + 0.4 * Math.abs(Math.sin(k * 7.1))]);
            gNext += gGap;
          }
          acc += L;
        }
        target.lineCap = "round";
        target.fillStyle = this.strokeStyle;
        for (const [x, y, k] of grains) { target.globalAlpha = 0.5 * k; target.beginPath(); target.arc(x, y, Math.max(0.6, D * 0.1 * k), 0, 6.283); target.fill(); }
      }
    },
    fill() {
      target.globalAlpha = this.globalAlpha; target.fillStyle = this.fillStyle;
      for (const [x, y, r] of arcs) { if (x < -r || y < -r || x > W + r || y > H + r) continue; target.beginPath(); target.arc(x, y, Math.max(0.5, r), 0, 6.283); target.fill(); }
      for (const pts of subs) { if (pts.length < 3 || !visible(pts)) continue; target.beginPath(); target.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) target.lineTo(pts[i][0], pts[i][1]); target.fill(); }
    },
    fillText(ch, x, y) {
      const X = sx(wx(x, y), wy(x, y)), Y = sy(wx(x, y), wy(x, y));
      if (X < -300 || Y < -300 || X > W + 300 || Y > H + 300) return;
      target.save(); target.globalAlpha = this.globalAlpha; target.fillStyle = this.fillStyle; target.textBaseline = this.textBaseline; target.textAlign = this.textAlign;
      target.font = this.font.replace(/([\d.]+)px/, (m, v) => (+v * Z).toFixed(2) + "px");
      target.translate(X, Y); if (T.a) target.rotate(T.a); target.fillText(ch, 0, 0); target.restore();
    },
    save() { stack.push({ ...T }); }, restore() { T = stack.pop() || { x: 0, y: 0, a: 0 }; },
    translate(x, y) { const nx = wx(x, y), ny = wy(x, y); T.x = nx; T.y = ny; }, rotate(a) { T.a += a; },
    setTransform() {}, setLineDash() {}, drawImage() {}, fillRect() {}, clearRect() {}, measureText: (s) => ({ width: s.length * 5 }),
  };
  function line(pts, w, col, a) {
    target.globalAlpha = a; target.strokeStyle = col; target.lineWidth = w; target.lineCap = "round"; target.lineJoin = "round";
    target.beginPath(); target.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) target.lineTo(pts[i][0], pts[i][1]); target.stroke();
  }
  return ctx;
}
