# Mycelium Lab

Grow mycelium through type. A simple tool for designers, students and anyone curious about how fungi grow.
Plain HTML + JavaScript, no build step. p5.js 1.9.4 (instance mode) runs the canvas.

## How it works

Pick a **look** at the top, type your word (or, in Words, a paragraph), choose a font, and shape it with **three sliders**.
**Grow again** gives a new growth with the same settings. **Export** saves an image, a vector or a 15-second video.

| Look | What happens | Sliders |
|---|---|---|
| **Hair** | Letters woven from fine hyphae; the web keeps growing out over the page, breathing and swaying, and messages light the threads. Hover or click to send a message. | Density · Spread over the page · Life |
| **Veins** | Branches race out from the word into open ground, fork, fuse and fray into fine twigs; the busiest branches grow thickest, with nodes where many meet. | Density · Spread · Nodes |
| **Roots** | Mycelium grows down from the word like the network under a mushroom, with feathery plumes along the branches. | Density · Depth · Plumes |
| **Cells** | The colony under a microscope: hyphae as tubes with cell walls, densest in the letters, with tufts at the tips. | Density · Spread · Tufts |
| **Words** | Your paragraph becomes hair-like hyphae: threads of your words wander, curl and cross, tangling into a dense mass with long tendrils trailing out. Click to start a new tangle. | Threads · Spread · Word size |
| **Colony** | The same paragraph grown by the rules of mycelium (compare with Words): threads of text germinate from one spore, grow only at their tips, branch (each branch carries on with the next word, also further back along a thread), avoid each other, fuse when they meet, and spread outward. Click to drop a new spore. | Branching · Spread · Word size |

Veins, Roots and Cells share one growth ("space colonisation", `js/veins.js`): the page is scattered with open ground, every branch tip grows toward the ground nearest it, and ground a branch reaches is used up. Branches are as thick as everything that grows beyond them (the pipe model). Food flows back to the word as light along the branches; click to send a burst.

Under the canvas: **Format** (Fit screen, 16:9, A4, Square), **Light / Dark background**, and the **Microscope**: it magnifies the artwork; still threads stay hair-fine, and only what is growing or carrying a message becomes a living hypha (a translucent tube with cell walls and cross-walls). Scroll to zoom, drag to move. Exports save what you see.

**Export**: Image (PNG, high resolution), Vector (SVG), Video (15 s or 30 s, HD) or Video 4K (15 s or 30 s, 3840 × 2160, 16:9). Videos start from a new growth.

Keys: Space pause · H hide the panel. Upload your own font with "or upload your own font" under the font menu.

## Files

| File | What it does |
|---|---|
| `index.html` | Page layout and styles |
| `js/app.js` | The five looks (the `LOOKS` object: description, sliders, defaults), canvas loop, microscope, export |
| `js/geometry.js` | Turns the word and font into the shape the mycelium grows in |
| `js/hair.js` | Hair |
| `js/veins.js` | Veins, Roots and Cells |
| `js/tangle.js` | Words |
| `js/textcolony.js` | Colony |
| `js/hypha.js` | How a tip turns (smooth arcs) |
| `js/microscope.js` | Microscope lens |
| `js/svg.js` | Records the drawing as SVG |
| `lib/p5.min.js` | p5.js 1.9.4 |

## Run locally

`python3 -m http.server 8000` in this folder, then open http://localhost:8000.

## Website

Deployed on Vercel from the `main` branch of this repository: every push updates the site.

## Outputs

`outputs/` holds finished images.
