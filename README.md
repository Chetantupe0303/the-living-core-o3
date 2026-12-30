# The Living Core

Chetan Tupe’s personal portfolio. One WebGL sculpture travels from the opening title through campus life, the tools I use, five projects from my GitHub and a closing portal.

[Desktop opening](screenshots/living/1440-loader.webp) · [Phone opening](screenshots/living/390-loader.webp) · [Desktop transition](screenshots/living/1440-sequence.webp) · [Phone transition](screenshots/living/390-sequence.webp) · [Project orbit](screenshots/living/1440-work.webp) · [Phone case study](screenshots/living/390-case.webp) · [Closing frame](screenshots/living/1440-end.webp)

![The Living Core hero with Chetan Tupe and a metal iris](screenshots/living/1440-hero.webp)

## Run locally

Use Node 22 and pnpm 12. From the repository root, run the following commands.

```powershell
pnpm install --frozen-lockfile
pnpm dev --port 5174
```

Visit [the development server](http://localhost:5174/). To check the prerendered HTML, use the [production preview](http://localhost:4180/) instead.

```powershell
pnpm build
pnpm preview --port 4180 --strictPort
```

The build generates `dist/` for a root URL. These commands run locally. No API credentials, accounts or third-party 3D assets are required.

## Explore the site

- Reload at the home URL to see the opening sequence. Scroll, use the keyboard or select **Skip intro** to jump in.
- Move the pointer over the core. Scroll in either direction to pass through the iris, separate the three layers and unfold the blades into the first project.
- Use the persistent links to reach About, Tools, Work or Connect directly. The long route spans about 34 viewport heights with five featured projects. Reading time depends on scrolling speed.
- Swipe across a cover, scroll vertically or use the arrow buttons. Open a case study by clicking, tapping or pressing Enter on a cover. Escape and the close button return focus to the opener.
- **Motion off** saves a local preference. Reduced motion, unavailable WebGL and context loss use a still layout. The production page also includes a readable version of each project for visitors with JavaScript disabled.

## Edit the content

Edit `src/content.ts` and restart the dev server or rebuild. The file contains the public profile, toolkit, contact links, project entries and optional résumé filename.

- Give each project a unique lowercase slug, title, category and order. Add a short `summary` to include it in the orbit. Add the description to `contribution`, then list technologies and HTTPS links. The archive lists published projects without a summary. Dates sort newest first, followed by the numeric order.
- The covers in `src/ember/Covers.tsx` are original animated SVG illustrations. An unrecognized slug uses the default graphic. Add a branch there to give a new project custom artwork.
- To add screenshots, put the source images in `approved/` and reference each file by name in its entry’s `images` array. Include meaningful `alt` text and an optional caption. Supported formats are PNG, JPEG and WebP.
- To enable the résumé link, put the approved PDF in `approved/` and set `resume` to its filename in `src/content.ts`. A missing or invalid file leaves the link hidden.
- The build script validates entries and selected files before writing `src/generated.json` and `.cache/site/`. The source media in `approved/` is local and ignored by Git. A fresh checkout needs its own copies to include those assets. Keep confidential information out of tracked source files, including draft entries.

## Rendering and motion

| Source | Purpose |
| --- | --- |
| `src/ember/form.ts` | Generates 36 curved ribbons and a seeded particle cloud. Touch devices and narrow viewports use a lighter geometry budget. |
| `src/ember/shaders.ts` | Shades the metal, assembles the core and unfolds its surface onto the measured project cover. |
| `src/ember/Core.tsx` | Drives a single React Three Fiber scene with a drei perspective camera. Low frame rates trigger lower pixel density, then on-demand rendering. |
| `src/ember/flight.ts` and `scroll.ts` | Map measured chapter positions to camera motion and card selection. GSAP ScrollTrigger and Lenis share a clock. Touch scrolling remains native. |
| `src/ember/Works.tsx` | Places accessible buttons and native dialogs over the WebGL sequence. CSS perspective carries the covers through the orbit. |
| `render.ts` | Prerenders the React page after Vite builds the browser bundles. |

## Verify a build

With the production preview running on port 4180, use a second terminal.

```powershell
pnpm exec playwright install chromium webkit
pnpm typecheck
pnpm lint
pnpm test
pnpm audit:ui
node bench.mjs
```

The browser suite checks desktop, phone, tablet and landscape layouts in Chromium, plus two phone sizes in WebKit. It exercises navigation, the loader, case studies, focus, saved motion settings, fallback layouts and WebGL loss. It includes a Chromium touch swipe and automated axe checks. Use `node review.mjs --capture` to refresh desktop and phone stills in `screenshots/living/`. Use `--quick` for the 390-pixel viewports and fallback tests.

The benchmark samples browser frame intervals over an accelerated ten-second scroll. It reports the active WebGL backend and final drawing-buffer width. Set `SOFTWARE_GL=1` for the SwiftShader path. The following measurements came from headless Chromium on Intel UHD Graphics using D3D11. The narrower run emulates a touch viewport on the same computer.

| Viewport | Frames in 10 seconds | Median interval | 95th percentile |
| --- | ---: | ---: | ---: |
| 1440 × 900 | 424 | 16.7 ms | 33.5 ms |
| 390 × 844 | 468 | 16.7 ms | 33.4 ms |

The median is close to one 60 Hz refresh. Slower frames reduced the average below 60 fps. Results depend on the host, power state and graphics backend. Physical phone performance is unverified.

To regenerate the static WebGL fallback and social preview, run `node capture.mjs` with the development server on port 5174 and then rebuild. Add `--social-only` to update just the share image. Set `PREVIEW_URL` to override the server URL for the capture, review or benchmark scripts.
