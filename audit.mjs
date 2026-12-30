import { chromium, webkit } from "playwright";
import AxeBuilder from "@axe-core/playwright";
import assert from "node:assert/strict";
import sharp from "sharp";
import fs from "node:fs";
const url = "http://localhost:4173/";
const errors = [];
const check = (ok, why) => {
	if (!ok) {
		console.log("FAIL", why);
		errors.push(why);
	}
};
const capture = process.argv.includes("--capture");
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
for (const engine of [chromium, webkit]) {
	const browser = await engine.launch(
		engine === chromium ? { args: ["--enable-unsafe-swiftshader"] } : {},
	);
	try {
		for (const [width, height] of engine === webkit
			? [
					[375, 667],
					[390, 844],
				]
			: [
					[1440, 900],
					[1280, 720],
					[390, 844],
					[360, 800],
					[412, 915],
					[375, 667],
					[768, 1024],
					[844, 390],
					[320, 640],
					[720, 450],
				]) {
			if (process.argv.includes("--focus") && width !== 390) continue;
			const touch = width <= 844;
			const ctx = await browser.newContext({
				viewport: { width, height },
				hasTouch: touch,
				isMobile: touch,
			});
			const page = await ctx.newPage();
			page.setDefaultTimeout(9500);
			page.on("pageerror", (e) => check(false, e.message));
			const btn = (name) => page.getByRole("button", { name, exact: true });
			const act = (loc) => (touch ? loc.tap() : loc.click());
			const wide = () =>
				page.evaluate(
					() => document.documentElement.scrollWidth > innerWidth + 1,
				);
			try {
				await page.addInitScript(() => {
					window.stats = { lcp: 0, cls: 0 };
					for (const type of ["largest-contentful-paint", "layout-shift"])
						if (PerformanceObserver.supportedEntryTypes.includes(type))
							new PerformanceObserver((list) => {
								for (const e of list.getEntries())
									if (type === "layout-shift") {
										if (!e.hadRecentInput) window.stats.cls += e.value;
									} else window.stats.lcp = e.startTime;
							}).observe({ type, buffered: true });
				});
				await page.goto(url);
				await page.waitForSelector("canvas", { state: "attached" });
				await wait(1200);
				console.log(
					engine.name(),
					width,
					await page.evaluate(() => [
						document.documentElement.dataset.gpu || "SVG",
						window.stats,
						performance
							.getEntriesByType("resource")
							.reduce((n, r) => n + r.transferSize, 0),
					]),
				);
				check(!(await wide()), "overflow " + width);
				await page.evaluate(
					() => (window.original = document.querySelector("canvas")),
				);
				const places = await page.evaluate(() =>
					Array.from(document.querySelectorAll("section"), (s) =>
						Math.min(
							document.body.scrollHeight - innerHeight,
							Math.max(
								0,
								s.offsetTop - parseFloat(getComputedStyle(s).scrollMarginTop),
							),
						),
					),
				);
				const go = async (y) => {
					await page.evaluate((y) => scrollTo(0, y), y);
					await wait(120);
				};
				const pose = () => page.locator("canvas").getAttribute("data-pose");
				if (engine === chromium && (width === 1440 || width === 390)) {
					const composite = [],
						w = width === 1440 ? 410 : 171,
						h = Math.round((height * w) / width);
					const poses = [];
					for (let j = 0; j <= 16; j++) {
						const k = Math.min(3, Math.floor(j / 4));
						await go(places[k] + (places[k + 1] - places[k]) * (j / 4 - k));
						await wait(175);
						poses.push(await pose());
						if (capture) {
							const image = await page.screenshot();
							if (j % 4 === 0)
								fs.writeFileSync(
									"screenshots/" + width + "-" + j / 4 + ".png",
									image,
								);
							composite.push({
								input: await sharp(image).resize(w, h).png().toBuffer(),
								top: Math.floor(j / 4) * h,
								left: (j % 4) * w,
							});
						}
					}
					console.log("poses", poses.join(","));
					check(new Set(poses).size > 5, "intermediate poses");
					if (capture)
						await sharp({
							create: {
								width: w * 4,
								height: h * 5,
								channels: 3,
								background: "#f4f1e9",
							},
						})
							.composite(composite)
							.png()
							.toFile("screenshots/" + width + "-sequence.png");
					await go(places[1] * 0.5);
					await wait(300);
					check((await pose()) === poses[2], "reverse " + width);
					await go(0);
				}
				if (width < 768) {
					await act(btn("Menu +"));
					await page.keyboard.press("Escape");
					check(
						await btn("Menu +").evaluate((e) => e === document.activeElement),
						"menu focus",
					);
					await act(btn("Menu +"));
				}
				await act(page.locator("nav a").first());
				await wait(230);
				check(page.url().endsWith("#work"), "hash");
				await btn("Switch").scrollIntoViewIfNeeded();
				const req = [];
				page.on("request", (r) => req.push(r.url()));
				await act(btn("Switch"));
				await wait(90);
				check(
					await page.getByText("Tool selected · nothing sent").isVisible(),
					"switch",
				);
				check(!req.length, "offline demo " + req);
				await act(btn("Preview next request"));
				check(
					await page.getByText(/Add a timezone test/).isVisible(),
					"preview",
				);
				if (capture && engine === chromium && width === 390) {
					await wait(600);
					await page.screenshot({ path: "screenshots/preview.png" });
				}
				await act(btn("Reset"));
				await act(btn("Reset"));
				await act(btn("Review"));
				await btn("Switch").focus();
				await page.keyboard.press("Enter");
				check(
					await page.getByText("Tool selected · nothing sent").isVisible(),
					"keyboard",
				);
				await act(page.locator("#nightguard summary"));
				check(!(await wide()), "open overflow");
				await act(page.locator("#nightguard summary"));
				for (const y of [...places, ...places.toReversed()]) await go(y);
				check(
					await page.evaluate(
						() =>
							document.querySelectorAll("canvas").length === 1 &&
							window.original === document.querySelector("canvas"),
					),
					"single canvas",
				);
				for (const name of ["API", "Access", "Data"]) await act(btn(name));
				await act(page.getByText("Back to top ↑"));
				if (width === 390 || width === 1440) {
					await page.goBack();
					await page.reload();
					await wait(450);
					check(page.url().endsWith("#work"), "history");
					if (engine === chromium) {
						const axe = await new AxeBuilder({ page }).analyze();
						for (const x of axe.violations)
							if (["serious", "critical"].includes(x.impact))
								check(false, [x.id, x.nodes.map((n) => n.target)]);
					}
				}
				if (touch) {
					await page.setViewportSize({ width: 844, height: 390 });
					await wait(200);
					check(!(await wide()), "rotation");
				}
				await act(btn("Motion"));
				await page.waitForFunction(() => localStorage.motion === "off");
				await page.reload();
				await wait(450);
				check(!(await page.locator("canvas").count()), "motion persistence");
				await act(btn("Motion"));
				await page.waitForSelector("canvas", { state: "attached" });
				await page.evaluate(() =>
					document
						.querySelector("canvas")
						.dispatchEvent(new Event("webglcontextlost", { cancelable: true })),
				);
				await wait(180);
				check(
					!(await page.evaluate(() => document.documentElement.dataset.gpu)),
					"context fallback",
				);
			} catch (e) {
				check(false, width + " " + e.message.slice(0, 350));
			} finally {
				await ctx.close();
			}
		}
		for (const mode of ["noJS", "noGL", "reduce"]) {
			const p = await browser.newPage({
				javaScriptEnabled: mode !== "noJS",
				reducedMotion: mode === "reduce" ? "reduce" : "no-preference",
				viewport: { width: 390, height: 844 },
			});
			if (mode === "noGL")
				await p.addInitScript(() => {
					HTMLCanvasElement.prototype.getContext = () => null;
				});
			await p.goto(url + "#work");
			await wait(650);
			check(
				(await p.locator("h1").isVisible()) &&
					(await p.locator('a[href="https://ctxbee.vercel.app/"]').isVisible()),
				mode,
			);
			check(
				!(await p.evaluate(() => document.documentElement.dataset.gpu)),
				mode + " fallback",
			);
			await p.close();
		}
	} finally {
		await browser.close();
	}
}
const html = fs.readFileSync("dist/index.html", "utf8");
for (const text of [
	"3-month internship",
	"did not receive formal sanction",
	"https://github.com/Chetantupe0303",
	"https://leetcode.com/u/chetano3o3/",
	"https://www.linkedin.com/in/chetan-tupe-a2b0a4334/",
	"https://ctxbee.vercel.app/",
	"DSP project",
])
	assert.ok(html.includes(text), text);
for (const file of fs
	.readdirSync("dist", { recursive: true })
	.filter((x) => /\.(html|js|json)$/.test(x)))
	assert.doesNotMatch(
		fs.readFileSync("dist/" + file, "utf8"),
		/Student Project Management System|Smart Governance Complaint System/,
	);
assert.equal(errors.length, 0);
