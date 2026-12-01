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
  const { cx, cy, Z, W, H, bg } = view, T0 = view.t || 0, STYLE = view.style || "tubes";
  // Lens styles for living threads (still threads always stay fine):
  //   tubes   translucent tubes with cell walls, cross-walls and streaming granules (the original)
  //   fibres  the thread opens into a bundle of finer hairs that part as a message passes
  //   glow    a luminous line with a soft halo; a band of light slides along it
  //   ink     a brush stroke that swells where the message is and thins behind it
  //   plain   no special drawing: living threads are just magnified like the rest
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
        if (STYLE === "plain") { line(pts, Math.max(0.8, this.lineWidth * Math.pow(Z, 0.45)), this.strokeStyle, Math.min(1, a * 1.5)); continue; }
        if (D < 5) { line(pts, this.lineWidth * Z, this.strokeStyle, a); continue; }
        if (STYLE !== "tubes") { drawStyle(pts, D, this.strokeStyle, a); continue; }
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
  // walks a polyline, giving each point its distance along the line and its sideways direction
  function frame(pts) {
    const out = []; let s = 0;
    for (let i = 0; i < pts.length; i++) {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy) || 1;
      if (i) s += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
      out.push({ x: pts[i][0], y: pts[i][1], nx: -dy / L, ny: dx / L, s });
    }
    return out;
  }
  function drawStyle(pts, D, col, a) {
    const F = frame(pts), wave = (s, k = 1) => Math.max(0, Math.sin(s * 0.025 * k - T0 * 5));   // a message travelling along
    target.strokeStyle = col; target.lineCap = "round"; target.lineJoin = "round";
    if (STYLE === "fibres") {
      const n = 6;
      for (let k = 0; k < n; k++) {
        const lane = k / (n - 1) - 0.5;
        target.globalAlpha = Math.min(1, 0.6 + a); target.lineWidth = Math.max(0.8, D * 0.06);
        target.beginPath();
        F.forEach((q, i) => {
          const part = 1 + 1.4 * Math.pow(wave(q.s), 2);   // the fibres part as the message passes
          const off = (lane * D * 1.0 + Math.sin(q.s * 0.02 + k * 1.9 + T0 * 1.2) * D * 0.14) * part * Math.min(1, i / 4, (F.length - 1 - i) / 4 + 0.2);
          const x = q.x + q.nx * off, y = q.y + q.ny * off; i ? target.lineTo(x, y) : target.moveTo(x, y);
        });
        target.stroke();
      }
    } else if (STYLE === "glow") {
      for (const [w, al] of [[1.8, 0.05], [1.0, 0.1], [0.45, 0.25]]) line(pts, D * w, col, al * Math.min(1, a * 2 + 0.4));
      line(pts, Math.max(1, D * 0.1), col, 0.9);
      // a band of light sliding along the thread
      for (let i = 1; i < F.length; i++) {
        const v = Math.pow(wave(F[i].s, 0.6), 4); if (v < 0.05) continue;
        target.globalAlpha = 0.8 * v; target.lineWidth = D * 0.35;
        target.beginPath(); target.moveTo(F[i - 1].x, F[i - 1].y); target.lineTo(F[i].x, F[i].y); target.stroke();
      }
    } else if (STYLE === "ink") {
      target.globalAlpha = Math.min(1, 0.6 + a);
      for (let i = 1; i < F.length; i++) {
        const v = Math.pow(wave(F[i].s, 0.7), 2);
        target.lineWidth = Math.max(0.8, D * (0.12 + 0.5 * v));
        target.beginPath(); target.moveTo(F[i - 1].x, F[i - 1].y); target.lineTo(F[i].x, F[i].y); target.stroke();
      }
    }
  }
  function line(pts, w, col, a) {
    target.globalAlpha = a; target.strokeStyle = col; target.lineWidth = w; target.lineCap = "round"; target.lineJoin = "round";
    target.beginPath(); target.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) target.lineTo(pts[i][0], pts[i][1]); target.stroke();
  }
  return ctx;
}
