# The Living Core

Chetan Tupe’s engineering portfolio. Twelve machined leaves follow a red spine from the initial C into a model of CtxBee’s conversation history, an exploded view of software layers, a club ring and a smaller C. The handoff is a local simulation. Switching tools sends nothing.

[Desktop sequence](screenshots/1440-sequence.png) · [Phone sequence](screenshots/390-sequence.png) · [Handoff preview](screenshots/preview.png)

## Local setup

Tested with Node 22.23.2 and pnpm 12.29 on Windows. Run these commands in PowerShell from the repository root.

```powershell
pnpm install --frozen-lockfile
pnpm dev
```

For production HTML, stop the development server and run the following.

```powershell
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm preview --port 4173 --strictPort
```

Open http://localhost:4173/ for the production preview. The build prerenders semantic HTML, generates SVGs and a social PNG, and copies font licenses. The output lives in `dist/` and expects a root path. Only the production build includes prerendered HTML. The site has no publishing step or backend.

## Editing content

Edit `src/content.ts`. The profile contains public links, education, experience, skills, the featured case study, and independent club and position fields. Verify any new role or affiliation before changing those fields. The CSN-WirelessHQ internship lasted three months and was completed. The prototype did not receive formal sanction. No résumé is included.

For another project, append an object to `entries` with a unique lowercase slug, title, category, numeric order and published flag. Use a project category other than `Achievement`. Optional fields include summary, contribution, technologies, links (an array of label and HTTPS url pairs), ISO date, certificate and images. Check links and wording before marking an entry public. Dated entries sort newest first, followed by undated entries in manual order.

For a new achievement, copy this unpublished example into the array and replace the sample fields with verified details.

```ts
{
  published: false,
  slug: "example-record",
  title: "Verified title",
  category: "Achievement",
  order: 10,
  date: "2026-01-01",
  summary: "Describe your contribution.",
},
```

Remove the date if unknown. Set published to true when approved. The achievements area appears under Leadership automatically. No component changes are needed.

### DSP documents and photos

1. Run `New-Item -ItemType Directory -Force approved`. Place the approved files `dsp.pdf`, `dsp-one.jpg` and `dsp-two.jpg` there. Confirm consent and review PDFs for sensitive information and embedded metadata.
2. Find the **existing** object with slug `dsp`. Keep its title and Contributor category. Insert these optional fields after its order, replacing both descriptions with accurate alt text.

```ts
certificate: "dsp.pdf",
images: [
  { file: "dsp-one.jpg", alt: "Describe the first photo" },
  { file: "dsp-two.jpg", alt: "Describe the second photo" },
],
```

3. Omit either field if unavailable. Add a caption to an image object when appropriate. Use unique filenames containing letters, digits, dashes or underscores and lowercase extensions. JPEG, PNG and WebP are supported. For a future approved public résumé only, set the exported resume value to the approved PDF filename.
4. Stop and restart `pnpm dev` to regenerate local content. Check the console for missing or invalid file warnings. Run `pnpm build` and `pnpm preview --port 4173` for a fresh production preview.

`prepare.ts` validates entries with Zod, strips unknown fields, skips drafts, parses PDFs and re-encodes images. Only referenced public media enters the generated site. Generated files in `.cache/site` and `src/generated.json` are replaced on rebuild. The approved directory is ignored by Git, so supply approved files locally for each build. Never put confidential information in tracked source, including unpublished entries. Keep private working files outside the repository.

## Scene implementation

- `src/pose.ts` defines the five poses. Adjust orientation in degrees, fan, root radius, pitch, twist, flare, lighting and hub offsets there. The shared surface and seam functions feed the SVG generator and the WebGL rig. Run the pose tests and rebuild after changes.
- `src/rig.ts` creates shared indexed geometry, procedural studio lighting and the continuous spline. The two retained indices remain fixed when the surrounding helix turns.
- `src/motion.ts` measures artwork slots, uses GSAP’s ticker and ScrollTrigger with native scrolling, and handles viewport changes, context loss and idle rendering. During scroll the drawing buffer has a smaller fixed size. It returns to resting resolution after scrolling. On phones the object leaves the viewport where copy separates illustration slots.
- `src/App.tsx` contains the semantic sections, motion preference, menu, media viewer and simulation. CSS modules handle layout. Bricolage Grotesque, Inter and IBM Plex Mono come from pinned Fontsource packages and are served locally.

## Verification

Keep the production preview running. In a second PowerShell window run the following commands separately.

```powershell
pnpm exec playwright install chromium webkit
pnpm audit:ui
node audit.mjs --capture
node media-test.mjs
node resilience.mjs
node bench.mjs
```

The capture option replaces the resting screenshots and quarter-step contact sheets. The media test injects temporary fixtures through an isolated local Vite server on port 5382. Avoid rebuilding while the audit reads the production files.

| Check | Result |
| --- | --- |
| Frozen install, strict TypeScript, lint, three unit tests, production build | Passed |
| Chromium desktop 1440×900, 1280×720 | Passed functional checks |
| Chromium touch 320×640, 360×800, 375×667, 390×844, 412×915, 768×1024, 844×390, 720×450 | Passed in emulation |
| Playwright WebKit touch 375×667 and 390×844 | Passed in emulation |
| Chromium browser zoom 200% | Header and demo controls reachable, 711 CSS pixels with no horizontal overflow |
| Disabled JS, reduced motion, disabled WebGL, context loss, simulated slow frames | Passed fallback checks |
| Axe at work on Chromium desktop and phone | No serious or critical findings in tested states |
| Physical iOS Safari, Android Chrome, assistive technology users | Untested |

The complete browser matrix ran before the final preview hold and drawing-buffer optimizations. Both engines were retested at 390×844 afterward. The tests check literal destinations, without authenticating to external profiles. Automated checks do not certify accessibility or every intermediate frame.

### Performance snapshot

Windows, headless Chromium, localhost, no network throttling, 390×844 touch emulation. One final navigation reported LCP 272 ms, CLS 0 and 392,746 bytes in resource timing entries excluding the document. The HTML is about 8.6 kB. Critical JS was 73.16 kB gzip. Vite reports a chunk-size warning for the lazy motion module, about 185.39 kB gzip.

During a ten-second programmatic scroll with SwiftShader enabled, desktop frame intervals had a 33.3 ms median and 183.3 ms p95. The desktop median missed the 16.7 ms target. Phone emulation measured 16.7 ms median and 133.4 ms p95. Long frames remain visible under software rendering. These requestAnimationFrame intervals do not measure physical phone GPU performance.

The SVG fallback uses simplified projected surfaces, rotation and a wipe. Its reflections and intermediate movement differ from WebGL. The social image path is root-relative until a public origin is chosen.
