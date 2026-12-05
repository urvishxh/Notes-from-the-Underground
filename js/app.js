// Mycelium Lab · app
// Five looks, three sliders each, one Export button. The canvas loop runs on p5.js (instance mode).
(() => {
  const $ = (s) => document.querySelector(s);
  const FONTS = ["Space Grotesk", "Satoshi", "Inter", "Roboto", "Roboto Condensed", "Roboto Mono", "IBM Plex Sans", "IBM Plex Serif", "Fraunces", "Playfair Display", "Archivo Black", "DM Serif Display", "Syne", "Instrument Serif", "Unbounded", "Bricolage Grotesque"];
  const pct = (v) => Math.round(v * 100) + "%";
  const slider = (key, label) => ({ type: "range", key, label });

  // ---------- the five looks ----------
  // Each look has: a one-line description, what you type (a word or a paragraph), three sliders,
  // and how those sliders feed the growth engine (prepare). The engines' other settings are fixed defaults.
  const LOOKS = {
    hair: {
      name: "Hair",
      about: "Letters woven from fine hyphae. The web keeps growing out of the word and over the page; messages light the threads as they travel. Hover or click to send a message.",
      input: "word",
      defaults: { density: 0.45, spread: 0.75, life: 0.6 },
      sliders: [slider("density", "Density"), slider("spread", "Spread over the page"), slider("life", "Life")],
      prepare: (S) => Object.assign(S, { fluff: 0.5, reach: 0.25 + 0.5 * S.spread, signals: S.life, breathe: S.life > 0.1, flutter: S.life > 0.1, wander: 0.35 }),
      create: (env, S) => createHairEngine(env, S, env.geo),
    },
    decay: {
      name: "Decay",
      about: "A full life cycle: hyphae digest the solid letters into mycelium structures, strands spread out over the page, then retreat back to where they began, and what is left decomposes into the page.",
      input: "word",
      defaults: { density: 0.5, spread: 0.5, extra: 0.5, life: 0.4 },
      sliders: [slider("density", "Spores"), slider("spread", "Appetite"), slider("extra", "Spread over the page")],
      prepare: (S) => S,
      create: (env, S) => createMaterialEngine(env, S, env.geo, "decay"),
    },
    material: {
      name: "Material",
      about: "The letters are grown like mycelium bricks: the fungus starts from a few points in each letter and grows through it as dense white felt until the form is full, with a fuzzy skin, then compacts into a solid object.",
      input: "word",
      defaults: { density: 0.6, spread: 0.5, extra: 0.4, life: 0.4 },
      sliders: [slider("density", "Density"), slider("spread", "Growth speed"), slider("extra", "Fuzz")],
      prepare: (S) => S,
      create: (env, S) => createMaterialEngine(env, S, env.geo, "material"),
    },
    network: {
      name: "Network",
      about: "No type: spores germinate on a blank page and the mycelium spreads, branches and fuses until the page is one network. Then it stays alive: messages ripple through the threads, splitting at every fork. Hover or click to send one.",
      input: "none",
      defaults: { density: 0.4, spread: 0.5, extra: 0.6, life: 0.6 },
      sliders: [slider("density", "Spores"), slider("spread", "Branching"), slider("extra", "Messages")],
      prepare: (S) => S,
      create: (env, S) => createNetworkLiveEngine(env, S),
    },
    fruiting: {
      name: "Fruiting",
      about: "No type: the network beneath a mushroom. From one point under the soil, thick cords fan out and sink, feathery tufts burst out where they find food, and fine threads search down to the bottom of the page. When the network is big enough a mushroom forms above it, and food flows up the threads to feed it. Click a thread to send some. Looks best on 9:16 vertical.",
      input: "none",
      defaults: { density: 0.5, spread: 0.5, extra: 0.6, life: 0.5 },
      sliders: [slider("density", "Cords"), slider("spread", "Feathering"), slider("extra", "Reach")],
      prepare: (S) => S,
      create: (env, S) => createFruitingEngine(env, S),
    },
    neural: {
      name: "Neural",
      about: "How an AI makes connections, as a diagram (not a real AI running here): your sentence is split into tokens, words attend to each other (arcs), a signal rises through layers of connected units, and over many passes the useful connections strengthen while the rest fade. Click to send a pass.",
      input: "sentence",
      defaults: { density: 0.5, spread: 0.6, extra: 0.5, life: 0.5 },
      sliders: [slider("density", "Layers"), slider("spread", "Attention"), slider("extra", "Training speed")],
      prepare: (S) => S,
      create: (env, S) => createNeuralEngine(env, S),
    },
    colony: {
      name: "Colony",
      about: "Your paragraph grows by the rules of mycelium: threads of words germinate from one spore, grow only at their tips, branch (each branch carries on with the next word), avoid each other, fuse when they meet, and spread outward as a ring. Click to drop a new spore.",
      input: "paragraph",
      defaults: { density: 0.5, spread: 0.6, extra: 0.3, life: 0.4 },
      sliders: [slider("density", "Branching"), slider("spread", "Spread"), slider("extra", "Word size")],
      prepare: (S) => S,
      create: (env, S) => createTextColonyEngine(env, S),
    },
  };

  // ---------- state ----------
  // the word and font are shared by the three word looks, so switching looks keeps your word
  // typography shared by every look: letter spacing (em), line spacing and alignment (for the word, which can have up to 4 lines)
  const typo = { tracking: 0, leading: 1, align: "center" };
  const word = { text: "mycelium", font: "Space Grotesk", fontWeight: 700 };
  const para = { text: "Beneath the forest floor a quiet network threads through the dark, joining root to root and tree to tree. It carries water, sugar, warnings and memory. Nothing here grows alone; everything that thrives is connected.", font: "Fraunces", fontWeight: 700 };
  const sliders = {}, stores = {};
  for (const [id, L] of Object.entries(LOOKS)) { sliders[id] = { ...L.defaults }; stores[id] = {}; }
  let loopOn = false, looping = false, seq = null;
  let look = "hair", format = "wide", theme = "night", paused = false, panelOpen = true;
  const trace = { src: "", opacity: 0.45 };
  const THEMES = { paper: { bg: "#f3f0e8", ink: "#161616" }, night: { bg: "#0d0f0d", ink: "#ebe6d8" } };
  const env = { p: null, W: 800, H: 600, t: 0, dt: 0, pointer: { x: 0, y: 0, active: false, down: false }, store: null, geo: null };
  let engine = null, buildId = 0;
  const pair = { a: "you", b: "me", font: "Space Grotesk", fontWeight: 700 };
  const sentence = { text: "the tree feeds the fungus", font: "Roboto Mono", fontWeight: 400 };
  const typed = () => (LOOKS[look].input === "paragraph" ? para : LOOKS[look].input === "pair" ? pair : LOOKS[look].input === "sentence" ? sentence : word);

  // ---------- address: #look/word, so a link opens the same view ----------
  function readHash() {
    const [l, w] = decodeURIComponent(location.hash.slice(1)).split("/");
    if (LOOKS[l]) look = l;
    if (w) word.text = w.replace(/\|/g, "\n");
  }
  function writeHash() { history.replaceState(null, "", "#" + look + (LOOKS[look].input === "word" ? "/" + encodeURIComponent(word.text.replace(/\n/g, "|")) : "")); }

  // ---------- canvas size ----------
  function size() {
    const area = $("#stage").getBoundingClientRect();
    const aw = Math.max(200, area.width - 32), ah = Math.max(200, area.height - 70);
    let W = aw, H = ah;
    const ratio = { a4: 297 / 210, square: 1, wide: 9 / 16, vertical: 16 / 9 }[format];
    if (ratio) { W = Math.min(aw, ah / ratio); H = W * ratio; }
    return { W: Math.round(Math.min(W, 1800)), H: Math.round(Math.min(H, 1800)) };
  }

  // ---------- microscope ----------
  const micro = { on: false, Z: 8, cx: 0, cy: 0, style: "tubes" };
  const lens = (ctx) => (micro.on ? microscopeCtx(ctx, { cx: micro.cx, cy: micro.cy, Z: micro.Z, W: env.W, H: env.H, bg: THEMES[theme].bg, t: env.t, style: micro.style }) : ctx);
  // ---------- close-up film: a 30 s film that directs itself ----------
  // 0-3 s the whole word · 3-12 s the camera zooms into the chosen letter as it forms ·
  // 12-30 s it follows a message travelling along a hypha (food streams inside the tubes all along)
  let film = null, pendingFilm = false;
  const ease = (x) => { x = Math.max(0, Math.min(1, x)); return x * x * (3 - 2 * x); };
  function askFilm() { pendingFilm = true; say("Click the letter you want to film."); $("#canvas-host canvas").style.cursor = "zoom-in"; }
  function startFilm(q) {
    pendingFilm = false; $("#canvas-host canvas").style.cursor = "";
    let tx = q.x, ty = q.y;
    const li = env.geo ? env.geo.letterAt(q.x, q.y) : -1, L = li >= 0 && env.geo.letters.find((l) => l.li === li);
    if (L) { tx = (L.minx + L.maxx) / 2; ty = (L.miny + L.maxy) / 2; }
    film = { tx, ty, t0: 0, lastPoke: 0 };
    micro.on = true; micro.Z = 1; micro.cx = env.W / 2; micro.cy = env.H / 2; updateLensUI();
    recordVideo(false, 30);
  }
  function directFilm() {
    if (!film || !film.t0) return;
    const u = (performance.now() - film.t0) / 1000;
    if (u < 12) {
      const e = ease((u - 3) / 9);
      micro.Z = Math.exp(Math.log(10) * e); micro.cx = env.W / 2 + (film.tx - env.W / 2) * e; micro.cy = env.H / 2 + (film.ty - env.H / 2) * e;
    } else {
      // follow a message; if none is running near, send one from the letter
      const f = engine && engine.focus ? engine.focus(micro.cx, micro.cy) : null;
      if (!f && engine && engine.pointerDown && u - film.lastPoke > 2.5) { film.lastPoke = u; engine.pointerDown(film.tx, film.ty); }
      const tx = f ? f.x : film.tx + Math.sin(u * 0.3) * 40, ty = f ? f.y : film.ty + Math.cos(u * 0.23) * 30;
      micro.Z += (14 - micro.Z) * 0.01; micro.cx += (tx - micro.cx) * 0.03; micro.cy += (ty - micro.cy) * 0.03;
    }
    updateLensUI();
  }
  function toggleMicroscope() {
    micro.on = !micro.on;
    if (micro.on) {   // start on the first letter of the word (or the centre)
      const L = env.geo && env.geo.letters[0];
      micro.cx = L ? (L.minx + L.maxx) / 2 : env.W / 2; micro.cy = L ? (L.miny + L.maxy) / 2 : env.H / 2;
    }
    updateLensUI();
  }
  function updateLensUI() {
    $("#lens").classList.toggle("on", micro.on);
    $("#lens").textContent = micro.on ? "Close microscope" : "Microscope";
    $("#lens-style").hidden = !micro.on;
    $("#lens-hint").textContent = micro.on ? `${Math.round(micro.Z)}× · scroll to zoom · drag to move` : "";
  }

  // ---------- (re)start the current look ----------
  async function build() {
    const id = ++buildId, L = LOOKS[look], T = typed();
    const S = Object.assign({}, sliders[look], T, { weight: 1, tracking: typo.tracking });
    L.prepare(S);
    env.store = stores[look]; env.t = 0;
    try { await document.fonts.load(`${T.fontWeight} 100px "${T.font}"`); } catch (e) {}
    if (id !== buildId) return;
    if (L.input === "pair") {   // two words on one line with a gap between them
      env.countA = (pair.a.trim() || "you").replace(/\s+/g, "").length;   // the two words sit far apart, a gap between them
      env.geo = buildGeometry({ W: env.W, H: env.H, text: (pair.a.trim() || "you") + " ".repeat(14) + (pair.b.trim() || "me"), family: pair.font, weight: pair.fontWeight, size: 0.8, tracking: typo.tracking });
    } else if (L.input === "paragraph") {   // the paragraph is set as a block of up to 4 lines in the middle
      const w = para.text.replace(/\s+/g, " ").trim().split(" "), per = Math.ceil(w.join(" ").length / 4), lines = [];
      let line = ""; for (const x of w) { if (line && (line + " " + x).length > per && lines.length < 3) { lines.push(line); line = x; } else line = line ? line + " " + x : x; } lines.push(line);
      env.geo = buildGeometry({ W: env.W, H: env.H, text: lines.join("\n"), family: para.font, weight: para.fontWeight, size: 0.42, tracking: 0 });
    } else env.geo = L.input === "word" ? buildGeometry({ W: env.W, H: env.H, text: word.text, family: word.font, weight: word.fontWeight, size: 0.85, tracking: typo.tracking, leading: typo.leading, align: typo.align }) : null;
    engine = L.create(env, S);
    updateTrace();
  }
  let regrowT;
  const regrowSoon = () => { clearTimeout(regrowT); regrowT = setTimeout(build, 250); };

  // ---------- p5: the canvas and the animation loop ----------
  new p5((p) => {
    env.p = p;
    p.setup = () => {
      const s = size(); env.W = s.W; env.H = s.H;
      const c = p.createCanvas(env.W, env.H); c.parent("canvas-host");
      p.pixelDensity(Math.min(2, window.devicePixelRatio || 1));
      bindPointer(c.elt);
      build();
    };
    p.draw = () => {
      const dt = paused ? 0 : Math.min(0.1, p.deltaTime / 1000) * (film ? 0.65 : 1);   // the close-up film runs in slow motion
      directFilm();
      env.dt = dt; env.t += dt;
      if (engine && dt > 0) engine.step(dt);
      p.background(THEMES[theme].bg);
      if (engine) engine.render(lens(p.drawingContext), !micro.on, THEMES[theme].ink);
      // loop: fade in from the page, grow, fade back out, start again (the length is the video length)
      if (loopOn && !film) {
        const Lc = +$("#rec-len").value, a = Math.max(0, 1 - env.t / 0.8, (env.t - (Lc - 1.5)) / 1.5);
        if (a > 0) { const c = p.drawingContext; c.save(); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = Math.min(1, a); c.fillStyle = THEMES[theme].bg; c.fillRect(0, 0, c.canvas.width, c.canvas.height); c.restore(); }
        if (env.t >= Lc && !looping) { looping = true; build().then(() => { looping = false; }); }
      }
      captureFrame(p.drawingContext.canvas);
    };
    let rt;
    p.windowResized = () => { clearTimeout(rt); rt = setTimeout(resize, 200); };
  });
  function resize() {
    if (rec) return;   // the canvas keeps its size while a video is recording
    const s = size();
    if (s.W === env.W && s.H === env.H) { updateTrace(); return; }
    env.W = s.W; env.H = s.H; env.p.resizeCanvas(env.W, env.H); build();
  }

  // ---------- pointer (under the microscope: drag to move, scroll to zoom) ----------
  function bindPointer(el) {
    const screenPos = (e) => { const r = el.getBoundingClientRect(); return { x: ((e.clientX - r.left) / r.width) * env.W, y: ((e.clientY - r.top) / r.height) * env.H }; };
    const pos = (e) => { const q = screenPos(e); return micro.on ? { x: (q.x - env.W / 2) / micro.Z + micro.cx, y: (q.y - env.H / 2) / micro.Z + micro.cy } : q; };
    let pan = null;
    el.addEventListener("pointerdown", (e) => {
      const q = pos(e); env.pointer.down = true; el.setPointerCapture(e.pointerId);
      if (pendingFilm) { startFilm(q); return; }
      if (film) return;
      if (micro.on) { const s = screenPos(e); pan = { x: s.x, y: s.y, cx: micro.cx, cy: micro.cy, moved: false }; return; }
      if (engine && engine.pointerDown) engine.pointerDown(q.x, q.y);
    });
    el.addEventListener("pointermove", (e) => {
      const q = pos(e); env.pointer.x = q.x; env.pointer.y = q.y; env.pointer.active = true;
      if (pan && env.pointer.down) { const s = screenPos(e); micro.cx = pan.cx - (s.x - pan.x) / micro.Z; micro.cy = pan.cy - (s.y - pan.y) / micro.Z; if (Math.hypot(s.x - pan.x, s.y - pan.y) > 4) pan.moved = true; return; }
      if (env.pointer.down && engine && engine.pointerDrag) engine.pointerDrag(q.x, q.y);
    });
    const up = (e) => {
      if (pan && !pan.moved && engine && engine.pointerDown) { const q = pos(e); engine.pointerDown(q.x, q.y); }
      pan = null; env.pointer.down = false; if (engine && engine.pointerUp) engine.pointerUp();
    };
    el.addEventListener("pointerup", up); el.addEventListener("pointercancel", up);
    el.addEventListener("pointerleave", () => { env.pointer.active = false; });
    el.addEventListener("wheel", (e) => {
      if (!micro.on) return; e.preventDefault();
      const s = screenPos(e), before = pos(e);
      micro.Z = Math.max(2, Math.min(40, micro.Z * Math.exp(-e.deltaY * 0.0015)));
      micro.cx = before.x - (s.x - env.W / 2) / micro.Z; micro.cy = before.y - (s.y - env.H / 2) / micro.Z;
      updateLensUI();
    }, { passive: false });
  }

  // ---------- tracing image (Paths) ----------
  const traceEl = $("#trace");
  function updateTrace() {
    const on = look === "paths" && !!trace.src && !micro.on;
    traceEl.hidden = !on; if (!on) return;
    if (traceEl.getAttribute("src") !== trace.src) traceEl.src = trace.src;
    const c = $("#canvas-host canvas"); if (!c) return;
    Object.assign(traceEl.style, { width: c.style.width || c.width + "px", height: c.style.height || c.height + "px", left: c.offsetLeft + "px", top: c.offsetTop + "px", opacity: trace.opacity, mixBlendMode: theme === "night" ? "screen" : "multiply" });
  }

  // ---------- the panel ----------
  function renderLooks() {
    for (const b of document.querySelectorAll("#looks button")) { const on = b.dataset.look === look; b.classList.toggle("on", on); b.setAttribute("aria-selected", on); }
    $("#about").textContent = LOOKS[look].about;
  }
  function field(label, el, id) { const f = document.createElement("div"); f.className = "field"; const l = document.createElement("label"); l.htmlFor = id; l.textContent = label; f.append(l, el); return f; }
  function renderControls() {
    const box = $("#controls"), L = LOOKS[look], T = typed(), S = sliders[look];
    box.innerHTML = "";
    if (L.input === "paths") {
      const go = document.createElement("button"); go.type = "button"; go.className = "btn primary"; go.textContent = "Connect";
      go.addEventListener("click", () => engine && engine.command("connect")); box.appendChild(go);
      const row = document.createElement("div"); row.className = "row";
      for (const [t, cmd] of [["Undo last point", "undo"], ["Clear all", "clear"]]) { const b = document.createElement("button"); b.type = "button"; b.className = "btn"; b.textContent = t; b.addEventListener("click", () => engine && engine.command(cmd)); row.appendChild(b); }
      box.appendChild(row);
      traceControls(box);
    } else if (L.input === "pair") {
      const row = document.createElement("div"); row.className = "row";
      for (const [k, lab] of [["a", "First word"], ["b", "Second word"]]) {
        const i = document.createElement("input"); i.type = "text"; i.id = "in-" + k; i.value = pair[k]; i.spellcheck = false;
        i.addEventListener("input", () => { pair[k] = i.value; regrowSoon(); });
        row.appendChild(field(lab, i, "in-" + k));
      }
      box.appendChild(row);
    } else if (L.input !== "none") {
      const t = document.createElement("textarea"); t.id = "in-text"; t.rows = L.input === "paragraph" ? 5 : 2; t.value = T.text; t.spellcheck = false;
      t.addEventListener("input", () => { T.text = L.input === "word" ? t.value.split("\n").slice(0, 4).join("\n") : t.value; writeHash(); regrowSoon(); });
      box.appendChild(field(L.input === "paragraph" ? "Your paragraph" : L.input === "sentence" ? "Your sentence (up to 10 words)" : "Your word", t, "in-text"));
    }
    for (const c of L.sliders) {
      const id = "s-" + c.key, row = document.createElement("div"); row.className = "range";
      const inp = document.createElement("input"); inp.type = "range"; inp.id = id; inp.min = 0; inp.max = 1; inp.step = 0.01; inp.value = S[c.key];
      const out = document.createElement("output"); out.textContent = pct(S[c.key]);
      inp.addEventListener("input", () => { S[c.key] = +inp.value; out.textContent = pct(S[c.key]); regrowSoon(); });
      row.append(inp, out); box.appendChild(field(c.label, row, id));
    }
    const again = document.createElement("button"); again.type = "button"; again.className = "btn"; again.textContent = "Grow again";
    again.addEventListener("click", build); box.appendChild(again);
    renderTypo();
  }
  // ---------- typography: font, weight, letter spacing, line spacing, alignment ----------
  function renderTypo() {
    const box = $("#typo"), L = LOOKS[look], T = typed();
    box.innerHTML = "";
    $("#sec-typo").hidden = L.input === "none";   // no type, no typography
    if (L.input === "none") return;
    {
      const row = document.createElement("div"); row.className = "row";
      const fs = document.createElement("select"); fs.id = "in-font";
      for (const f of FONTS) { const o = document.createElement("option"); o.value = f; o.textContent = f; fs.appendChild(o); }
      fs.value = T.font; fs.addEventListener("change", () => { T.font = fs.value; regrowSoon(); });
      const ws = document.createElement("select"); ws.id = "in-weight";
      for (const [v, n] of [[300, "Light"], [400, "Regular"], [700, "Bold"], [900, "Black"]]) { const o = document.createElement("option"); o.value = v; o.textContent = n; ws.appendChild(o); }
      ws.value = T.fontWeight; ws.addEventListener("change", () => { T.fontWeight = +ws.value; regrowSoon(); });
      row.append(field("Font", fs, "in-font"), field("Weight", ws, "in-weight")); box.appendChild(row);
      fontUpload(box);
    }
    const range = (id, label, min, max, step, val, fmt, set) => {
      const row = document.createElement("div"); row.className = "range";
      const inp = document.createElement("input"); inp.type = "range"; inp.id = id; inp.min = min; inp.max = max; inp.step = step; inp.value = val;
      const out = document.createElement("output"); out.textContent = fmt(val);
      inp.addEventListener("input", () => { set(+inp.value); out.textContent = fmt(+inp.value); regrowSoon(); });
      row.append(inp, out); box.appendChild(field(label, row, id));
    };
    range("t-track", "Letter spacing", -0.1, 0.6, 0.01, typo.tracking, (v) => (v >= 0 ? "+" : "") + Math.round(v * 100) + "%", (v) => (typo.tracking = v));
    if (L.input === "word") {   // the word can be set on up to 4 lines (press Enter in the word box)
      range("t-lead", "Line spacing", 0.7, 2, 0.05, typo.leading, (v) => v.toFixed(2) + "×", (v) => (typo.leading = v));
      const seg = document.createElement("div"); seg.className = "seg"; seg.id = "t-align";
      for (const [v, n] of [["left", "Left"], ["center", "Centre"], ["right", "Right"]]) {
        const b = document.createElement("button"); b.type = "button"; b.textContent = n; b.classList.toggle("on", typo.align === v);
        b.addEventListener("click", () => { typo.align = v; for (const x of seg.children) x.classList.toggle("on", x === b); regrowSoon(); });
        seg.appendChild(b);
      }
      box.appendChild(field("Alignment", seg, "t-align"));
      const n = document.createElement("p"); n.className = "note"; n.textContent = "Line spacing and alignment show when your word has more than one line (press Enter in the word box)."; box.appendChild(n);
    }
  }
  function traceControls(box) {
    const file = document.createElement("input"); file.type = "file"; file.accept = "image/*"; file.hidden = true; box.appendChild(file);
    const up = document.createElement("button"); up.type = "button"; up.className = "btn"; up.textContent = trace.src ? "Remove the traced image" : "Trace over an image";
    up.addEventListener("click", () => { if (trace.src) { trace.src = ""; updateTrace(); renderControls(); } else file.click(); });
    box.appendChild(up);
    file.addEventListener("change", () => {
      const f = file.files && file.files[0]; if (!f) return;
      const rd = new FileReader();
      rd.onload = () => { trace.src = rd.result; if (engine && engine.grown) engine.command("clear"); updateTrace(); renderControls(); };
      rd.readAsDataURL(f);
    });
  }
  // Upload a font: a real label for a file input, so every browser opens the picker (Safari included)
  const uploaded = new Set();
  function fontUpload(box) {
    const inp = document.createElement("input"); inp.type = "file"; inp.id = "font-file"; inp.className = "visually-hidden"; inp.accept = ".ttf,.otf,.woff,.woff2";
    const lab = document.createElement("label"); lab.htmlFor = "font-file"; lab.className = "link"; lab.textContent = "or upload your own font";
    const msg = document.createElement("span"); msg.className = "note"; msg.setAttribute("aria-live", "polite");
    const use = async (file) => {
      if (!file) return;
      if (!/\.(ttf|otf|woff2?)$/i.test(file.name)) { msg.textContent = " · use a .ttf, .otf, .woff or .woff2 file"; return; }
      let name = file.name.replace(/\.[^.]+$/, "").replace(/[^\w -]/g, " ").replace(/\s+/g, " ").trim() || "My font";
      if (FONTS.includes(name) && !uploaded.has(name)) name += " (yours)";
      try {
        const face = new FontFace(name, await file.arrayBuffer()); await face.load(); document.fonts.add(face);
        uploaded.add(name); if (!FONTS.includes(name)) FONTS.unshift(name);
        typed().font = name; renderControls(); build();
      } catch (e) { msg.textContent = " · that font couldn't be read; try a .ttf or .otf"; }
    };
    inp.addEventListener("change", () => { use(inp.files && inp.files[0]); inp.value = ""; });
    lab.addEventListener("dragover", (e) => e.preventDefault());
    lab.addEventListener("drop", (e) => { e.preventDefault(); use(e.dataTransfer.files && e.dataTransfer.files[0]); });
    const p = document.createElement("p"); p.className = "upload-line"; p.append(lab, msg); box.append(inp, p);
  }

  // ---------- export: image, vector, video ----------
  const dlCap = window.claude && window.claude.use ? window.claude.use("downloads").catch(() => null) : Promise.resolve(null);
  const say = (t) => { $("#save-note").textContent = t; };
  async function download(name, blob) {
    const cap = await dlCap;
    if (cap) {
      try { await cap.save({ filename: name, data: blob }); say("Saved " + name + "."); }
      catch (e) { say(e && e.code === "declined" ? "Save cancelled." : "This view can't save files. Open the website to save."); }
      return;
    }
    const url = URL.createObjectURL(blob), a = document.createElement("a");
    a.href = url; a.download = name; document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 5000);
    say("Saved " + name + ".");
  }
  const fileBase = () => "mycelium-lab-" + look + (LOOKS[look].input === "pair" ? "-" + (pair.a + "-" + pair.b).replace(/\s+/g, "-").toLowerCase() : "") + (LOOKS[look].input === "word" ? "-" + (word.text.trim() || "word").replace(/\s+/g, "-").toLowerCase() : "") + (micro.on ? "-microscope-" + Math.round(micro.Z) + "x" : "");
  function exportPNG() {
    if (!engine) return;
    const k = Math.max(1, Math.min(4, 6000 / Math.max(env.W, env.H)));
    const c = document.createElement("canvas"); c.width = Math.round(env.W * k); c.height = Math.round(env.H * k);
    const ctx = c.getContext("2d"); ctx.scale(k, k);
    ctx.fillStyle = THEMES[theme].bg; ctx.fillRect(0, 0, env.W, env.H);
    engine.render(lens(ctx), false, THEMES[theme].ink);
    c.toBlob((b) => download(fileBase() + ".png", b), "image/png");
  }
  function exportSVG() {
    if (!engine) return;
    const r = svgRecorder(env.W, env.H);
    engine.render(lens(r), false, THEMES[theme].ink);
    download(fileBase() + ".svg", new Blob([r.toString(THEMES[theme].bg)], { type: "image/svg+xml" }));
  }
  // video: 15 seconds of a new growth, recorded live from the canvas
  let rec = null;
  function pickType(k4) {
    const types = [...(k4 ? ["video/mp4;codecs=avc1.640033", "video/mp4;codecs=avc1.4d0033"] : []), "video/mp4;codecs=avc1.42E01E", "video/mp4;codecs=avc1", "video/mp4", "video/webm;codecs=vp9", "video/webm;codecs=vp8", "video/webm"];
    return types.find((t) => window.MediaRecorder && MediaRecorder.isTypeSupported(t)) || "";
  }
  async function recordVideo(k4, secs = 15) {
    const btn = $("#rec");
    if (!window.MediaRecorder || !$("#canvas-host canvas").captureStream) { say("This browser can't record video. Try Chrome, Edge, Firefox or Safari."); return; }
    if (k4 && format !== "wide" && format !== "vertical") { format = "wide"; syncSeg(); resize(); }
    const type = pickType(k4), ext = type.startsWith("video/mp4") ? "mp4" : "webm";
    await build();
    if (paused) paused = false;
    if (k4) env.p.pixelDensity((format === "vertical" ? 2160 : 3840) / env.W);   // drawn at 4K while recording (2160 × 3840 when vertical)
    const stream = $("#canvas-host canvas").captureStream(30);
    let mr;
    try { mr = new MediaRecorder(stream, { mimeType: type || undefined, videoBitsPerSecond: k4 ? 45e6 : 16e6 }); }
    catch (e) { say("Recording couldn't start in this browser."); if (k4) env.p.pixelDensity(Math.min(2, window.devicePixelRatio || 1)); return; }
    const chunks = [];
    mr.ondataavailable = (e) => { if (e.data && e.data.size) chunks.push(e.data); };
    mr.onstop = () => {
      if (film) { film = null; micro.on = false; updateLensUI(); }
      clearInterval(rec.timer); rec = null; stream.getTracks().forEach((t) => t.stop());
      if (k4) env.p.pixelDensity(Math.min(2, window.devicePixelRatio || 1));
      btn.classList.remove("recording"); btn.textContent = "Record video";
      download(fileBase() + "-" + secs + "s" + (k4 ? "-4k" : "") + "." + ext, new Blob(chunks, { type: (type || "video/webm").split(";")[0] }));
    };
    const t0 = performance.now();
    rec = { mr, timer: setInterval(() => { const left = Math.max(0, secs - (performance.now() - t0) / 1000); btn.textContent = `Recording ${Math.ceil(left)} s · stop`; if (left <= 0) stopVideo(); }, 200) };
    btn.classList.add("recording");
    say(`Recording ${secs} s${k4 ? " in 4K" : ""}. Keep this tab visible.`);
    mr.start(500);
    if (film) film.t0 = performance.now();
  }
  // ---------- frame sequence: stills from one growth, as a strip or a grid ----------
  async function frameSequence() {
    if (seq) return;
    const n = +$("#seq-n").value, len = +$("#rec-len").value, btn = $("#seq");
    await build(); paused = false;
    seq = { n, times: Array.from({ length: n }, (_, k) => (len * (k + 1)) / n), frames: [], layout: $("#seq-lay").value, btn };
    btn.textContent = `Capturing 0 / ${n}`;
  }
  function captureFrame(canvas) {
    if (!seq || env.t < seq.times[seq.frames.length]) return;
    const c = document.createElement("canvas"); c.width = canvas.width; c.height = canvas.height; c.getContext("2d").drawImage(canvas, 0, 0);
    seq.frames.push({ c, t: env.t });
    seq.btn.textContent = `Capturing ${seq.frames.length} / ${seq.n}`;
    if (seq.frames.length < seq.n) return;
    // compose: frames in a row (strip) or rows of 3 or 4 (grid), with the time under each
    const { frames, layout, n } = seq, cols = layout === "strip" ? n : n === 12 ? 4 : 3, rows = Math.ceil(n / cols);
    const fw = Math.min(frames[0].c.width, layout === "strip" ? 900 : 1400), fh = Math.round(fw * frames[0].c.height / frames[0].c.width);
    const gap = Math.round(fw * 0.04), label = Math.round(fw * 0.07), pad = gap * 2;
    const out = document.createElement("canvas"); out.width = pad * 2 + cols * fw + (cols - 1) * gap; out.height = pad * 2 + rows * (fh + label) + (rows - 1) * gap;
    const x = out.getContext("2d"); x.fillStyle = THEMES[theme].bg; x.fillRect(0, 0, out.width, out.height);
    x.fillStyle = THEMES[theme].ink; x.font = `${Math.round(label * 0.4)}px "IBM Plex Mono", monospace`; x.textBaseline = "middle";
    frames.forEach((fr, i) => {
      const cx = pad + (i % cols) * (fw + gap), cy = pad + Math.floor(i / cols) * (fh + label + gap);
      x.drawImage(fr.c, cx, cy, fw, fh);
      const s = Math.round(fr.t); x.fillText(`${String(i + 1).padStart(2, "0")} · 00:${String(s).padStart(2, "0")}`, cx, cy + fh + label / 2);
    });
    seq.btn.textContent = "Save frame sequence"; seq = null;
    out.toBlob((b) => download(fileBase() + `-sequence-${n}-${layout}.png`, b), "image/png");
  }
  function stopVideo() { if (rec && rec.mr.state !== "inactive") rec.mr.stop(); }

  // ---------- wiring ----------
  function syncSeg() {
    for (const b of document.querySelectorAll("[data-theme]")) b.classList.toggle("on", b.dataset.theme === theme);
    for (const b of document.querySelectorAll("[data-format]")) b.classList.toggle("on", b.dataset.format === format);
  }
  function bindGlobal() {
    // intro: shown on the first visit; About brings it back
    const intro = $("#intro"); let seen = null; try { seen = localStorage.getItem("ml-intro"); } catch (e) {}
    intro.hidden = !!seen;
    const closeIntro = () => { intro.hidden = true; try { localStorage.setItem("ml-intro", "1"); } catch (e) {} };
    $("#intro-go").addEventListener("click", closeIntro);
    intro.addEventListener("click", (e) => { if (e.target === intro) closeIntro(); });
    $("#about-btn").addEventListener("click", () => { intro.hidden = false; });
    document.addEventListener("keydown", (e) => { if (e.key === "Escape" && !intro.hidden) closeIntro(); });
    // sections remember whether you left them open (Export starts open)
    for (const d of document.querySelectorAll("details.sec")) {
      let v = null; try { v = localStorage.getItem("ml-" + d.id); } catch (e) {}
      d.open = v === null ? d.id === "sec-export" : v === "1";
      d.addEventListener("toggle", () => { try { localStorage.setItem("ml-" + d.id, d.open ? "1" : "0"); } catch (e) {} });
    }
    for (const b of document.querySelectorAll("#looks button")) b.addEventListener("click", () => { if (b.dataset.look === look) return; look = b.dataset.look; writeHash(); renderLooks(); renderControls(); build(); });
    for (const b of document.querySelectorAll("[data-theme]")) b.addEventListener("click", () => { theme = b.dataset.theme; document.body.dataset.theme = theme; syncSeg(); updateTrace(); });
    for (const b of document.querySelectorAll("[data-format]")) b.addEventListener("click", () => { if (rec) return; format = b.dataset.format; syncSeg(); resize(); });
    $("#lens").addEventListener("click", toggleMicroscope);
    $("#lens-style").addEventListener("change", (e) => { micro.style = e.target.value; });
    $("#toggle").addEventListener("click", () => {
      panelOpen = !panelOpen; document.body.classList.toggle("closed", !panelOpen);
      $("#toggle").textContent = panelOpen ? "Hide panel" : "Show panel"; $("#toggle").setAttribute("aria-expanded", panelOpen);
      setTimeout(resize, 30);
    });
    $("#svg").addEventListener("click", exportSVG);
    $("#png").addEventListener("click", exportPNG);
    $("#rec").addEventListener("click", () => { if (rec) { stopVideo(); return; } recordVideo($("#rec-q").value === "4k", +$("#rec-len").value); });
    $("#film").addEventListener("click", askFilm);
    $("#seq").addEventListener("click", frameSequence);
    $("#loop").addEventListener("change", (e) => { loopOn = e.target.checked; if (loopOn) build(); });
    document.addEventListener("keydown", (e) => {
      if (e.target.closest("textarea, input, select")) return;
      if (e.key === " ") { e.preventDefault(); paused = !paused; }
      if (e.key === "h" || e.key === "H") $("#toggle").click();
    });
  }

  readHash(); document.body.dataset.theme = theme; renderLooks(); renderControls(); bindGlobal(); syncSeg(); updateLensUI();
})();
