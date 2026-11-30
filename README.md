# Mycelium Lab

Grow mycelium through type. A simple tool for designers, students and anyone curious about how fungi grow.
Plain HTML + JavaScript, no build step. p5.js 1.9.4 (instance mode) runs the canvas.

## How it works

Pick a **look** at the top, type your word (or paragraph), choose a font, and shape it with **three sliders**.
**Grow again** gives a new growth with the same settings. **Export** saves an image, a vector or a 15-second video.

| Look | What happens | Sliders |
|---|---|---|
| **Hair** | Letters woven from fine hyphae; the web keeps growing out over the page, breathing and swaying, and messages light the threads. Hover or click to send a message. | Density · Spread over the page · Life |
| **Network** | A fine network (from Biotype Lab) wires the letters together and lies faintly over the page; move over the word to bring it to the surface. Signals run along the threads as light. | Density · Reveal size · Life |
| **Clearing** | Colonies spread over the page as dense, cottony mycelium but refuse to grow into the letters; hyphae pile up against every edge and the word appears as a clearing in the felt. Click to start a colony. | Density · Colonies · Edge (clean ↔ creeping) |
| **Paths** | Click to place food sources, press Connect: the mycelium forages, joins them all, and the busy routes become cords, bundles of fine fraying hyphae with light running along them. You can trace over an image. | Fluff · Connections · Curviness |
| **Text** | A paragraph grows as mycelium: from its first word, strands of text sprout and branch outward over the page, smaller with each branch, until they dissolve into bare hyphae. Click to plant a new colony of text. | Sprouts · Reach · Curviness |

Under the canvas: **Format** (Fit screen, 16:9, A4, Square), **Light / Dark background**, and the **Microscope**: it magnifies the artwork; still threads stay hair-fine, and only what is growing or carrying a message becomes a living hypha (a translucent tube with cell walls and cross-walls). Scroll to zoom, drag to move. Exports save what you see.

**Export**: Image (PNG, high resolution), Vector (SVG), Video (15 s HD) or Video 4K (15 s, 3840 × 2160, 16:9). Videos start from a new growth.

Keys: Space pause · H hide the panel. Upload your own font with "or upload your own font" under the font menu.

## Files

| File | What it does |
|---|---|
| `index.html` | Page layout and styles |
| `js/app.js` | The five looks (the `LOOKS` object: description, sliders, defaults), canvas loop, microscope, export |
| `js/geometry.js` | Turns the word and font into the shape the mycelium grows in |
| `js/hair.js` | Hair |
| `js/signal.js` | Network |
| `js/clearing.js` | Clearing |
| `js/forage.js` | Paths |
| `js/text.js` | Text |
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
