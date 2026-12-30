# The Living Core — first motion study

This branch contains the assembly, interactive hero and camera flight into About for Chetan Tupe. The previous site remains on `main`. The redesigned Skills, Projects and Contact scenes are pending creative approval.

[Desktop hero](screenshots/ember/chromium-1440-hero.webp) · [Desktop flight](screenshots/ember/chromium-1440-flight.webp) · [Mobile hero](screenshots/ember/chromium-390-hero.webp) · [Mobile flight](screenshots/ember/chromium-390-flight.webp)

## Review locally

Use Node 22 and pnpm 12. Run these commands in PowerShell from the repository root.

```powershell
pnpm install --frozen-lockfile
pnpm build
pnpm preview --port 4180 --strictPort
```

Visit http://localhost:4180/. Reload to see the particles gather, move the pointer over the hero, then scroll through the central aperture. Reverse the scroll to check the return. Home and About are direct links. The motion control saves a local preference. A static render of the same geometry supports reduced motion, WebGL failure and the JavaScript-free production page.

For development, run `pnpm dev --port 5174`. The preparation script validates content, builds the generated assets and copies the Fontsource licenses. Only the production build prerenders the page. The preview assumes a root URL.

## Implementation

- `src/content.ts` holds public profile details and links. The preview uses the existing profile and CtxBee project. The existing draft and media pipeline remains in place.
- `src/ember/form.ts` samples swept metal ribbons and a deterministic particle field from the same surface. Phone geometry uses fewer vertices and particles.
- `src/ember/shaders.ts` contains the GLSL material, assembly, sparks and optical glow. `Core.tsx` manages the React Three Fiber canvas, drei perspective camera, tunnel, pointer movement and adaptive rendering.
- `flight.ts` maps progress to camera and aperture movement. `scroll.ts` connects Lenis and GSAP ScrollTrigger to the shared render clock. Touch scrolling stays native.
- `src/App.tsx` and `src/ember/scene.module.css` provide semantic copy, responsive layout, navigation and the motion preference.
- Run `node capture.mjs` against the development server at port 5174 to regenerate the local fallback and social artwork from the live WebGL scene. Rebuild afterward.

## Checks

With the production preview running, use a second PowerShell window.

```powershell
pnpm exec playwright install chromium webkit
pnpm typecheck
pnpm lint
pnpm test
pnpm audit:ui
node bench.mjs
```

The UI review script captures resting frames and eight samples of each transition in `screenshots/ember`. The earlier screenshot sets and scripts outside this study relate to the version on main.

| Check | Result |
| --- | --- |
| TypeScript, lint, production build, five unit tests | Passed |
| Playwright Chromium 1440×900 and touch emulation 390×844 | Passed navigation, return, motion persistence, context loss and canvas continuity |
| Additional Chromium 768×1024, 844×390, 320×568 and Playwright WebKit 375×667 | Passed layout and navigation checks |
| Chromium reduced motion, JavaScript disabled, WebGL unavailable | Passed fallback and keyboard checks |
| Axe on About at 1440 and 390 | No serious or critical findings |
| Mid-range laptop GPU, physical Android and iOS | Untested |

The browser used ANGLE SwiftShader on Windows. A ten-second programmatic scroll produced median requestAnimationFrame intervals of 33.4 ms desktop and 16.7 ms at phone size. The corresponding 95th percentiles were 100 ms and 50 ms. The 60 fps target remains unverified on hardware. The build reports a size warning for the lazy WebGL chunk, approximately 248 kB gzip.

No deployment is configured by this study.
