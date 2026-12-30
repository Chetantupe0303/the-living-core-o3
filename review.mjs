import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import sharp from "sharp";
import fs from "node:fs";
import AxeBuilder from "@axe-core/playwright";
const out = "screenshots/ember";
fs.mkdirSync(out, { recursive: true });
const url = process.env.PREVIEW_URL || "http://localhost:4180/";
const bad = [];
const ensure = (ok, label) => {
	if (!ok) bad.push(label);
};
const audit = async (browser, engine, width, height) => {
	const phone = width < 1000;
	const ctx = await browser.newContext({
		viewport: { width, height },
		isMobile: phone,
		hasTouch: phone,
	});
	const p = await ctx.newPage();
	p.setDefaultTimeout(12000);
	const key = engine.name() + "-" + width;
	p.on("pageerror", (e) => bad.push(key + " " + e.message));
	p.on("console", (m) => {
		if (m.type() === "error") bad.push(key + " " + m.text().slice(0, 300));
	});
	const wait = (n) => p.waitForTimeout(n);
	const act = async (sel) =>
		phone ? p.locator(sel).tap() : p.locator(sel).click();
	try {
		await p.goto(url);
		await p.waitForSelector("[data-ready=true]");
		await p.evaluate(
			() => (window.original = document.querySelector("canvas")),
		);
		await wait(2050);
		console.log(
			key,
			await p.evaluate(() => [
				document.documentElement.scrollWidth,
				document.documentElement.scrollHeight,
				innerWidth,
				innerHeight,
				document.querySelector("canvas").width,
			]),
		);
		ensure(
			await p.evaluate(
				() =>
					document.documentElement.scrollWidth === innerWidth &&
					document.querySelectorAll("canvas").length === 1,
			),
			key + " overflow",
		);
		if (width === 1440 || width === 390) {
			await sharp(await p.screenshot())
				.webp({ quality: 93 })
				.toFile(out + "/" + key + "-hero.webp");
			if (!phone) {
				await p.mouse.move(1400, 50);
				await wait(410);
				const first = await p.screenshot();
				await p.mouse.move(34, 620);
				await wait(420);
				ensure(!first.equals(await p.screenshot()), key + " tilt");
				await p.mouse.move(720, 450);
			}
			await act('nav a[href="#about"]');
			await p.waitForFunction(
				() => document.documentElement.scrollHeight - innerHeight - scrollY < 3,
			);
			await wait(440);
			await sharp(await p.screenshot())
				.webp({ quality: 93 })
				.toFile(out + "/" + key + "-about.webp");
			console.log("about", p.url());
			ensure(
				await p.evaluate(
					() =>
						window.original === document.querySelector("canvas") &&
						parseFloat(
							getComputedStyle(document.querySelector("#about>div")).opacity,
						) > 0.99,
				),
				key + " about",
			);
			const ax = await new AxeBuilder({ page: p }).analyze();
			for (const a of ax.violations)
				if (a.impact === "serious" || a.impact === "critical")
					bad.push(
						key + " axe " + a.id + JSON.stringify(a.nodes.map((n) => n.target)),
					);
			await act("#about>a");
			await p.waitForFunction(() => scrollY < 2);
			const frames = [];
			const w = phone ? 215 : 520,
				h = Math.round((w * height) / width);
			for (const [i, t] of [
				0, 0.13, 0.28, 0.43, 0.54, 0.66, 0.8, 1,
			].entries()) {
				await p.evaluate(
					(t) =>
						scrollTo(
							0,
							Math.round(
								(document.documentElement.scrollHeight - innerHeight) * t,
							),
						),
					t,
				);
				await wait(350);
				const shot = await p.screenshot();
				frames.push({
					input: await sharp(shot).resize(w, h).png().toBuffer(),
					top: Math.floor(i / (phone ? 4 : 2)) * h,
					left: (i % (phone ? 4 : 2)) * w,
				});
			}
			await sharp({
				create: {
					width: w * (phone ? 4 : 2),
					height: h * (phone ? 2 : 4),
					channels: 3,
					background: "black",
				},
			})
				.composite(frames)
				.webp({ quality: 93 })
				.toFile(out + "/" + key + "-flight.webp");
			await act("button[aria-pressed]");
			await p.waitForFunction(() => document.querySelector("canvas") === null);
			await p.reload();
			await wait(400);
			ensure(!(await p.locator("canvas").count()), key + " motion off");
			await act("button[aria-pressed]");
			await p.waitForSelector("[data-ready=true]");
			if (phone) {
				await p.setViewportSize({ width: 844, height: 390 });
				await wait(350);
				ensure(
					await p.evaluate(
						() => document.documentElement.scrollWidth <= innerWidth,
					),
					key + " rotation",
				);
			}
			await p.evaluate(() =>
				document
					.querySelector("canvas")
					.dispatchEvent(new Event("webglcontextlost", { cancelable: true })),
			);
			await p.waitForSelector("[data-failed=true]");
		} else {
			await p.screenshot({ path: ".cache-" + key + ".png" });
			await act('nav a[href="#about"]');
			await p.waitForFunction(
				() =>
					document.documentElement.scrollHeight - innerHeight - scrollY < 3 ||
					Math.abs(
						document.querySelector("#about").getBoundingClientRect().top,
					) < 2,
			);
			await wait(380);
			await p.screenshot({ path: ".cache-" + key + "-about.png" });
		}
	} catch (err) {
		console.log(key, err.message);
		bad.push(key + " " + err.message.slice(0, 180));
	} finally {
		await ctx.close();
	}
};
for (const engine of [chromium, webkit]) {
	const browser = await engine.launch(
		engine === chromium ? { args: ["--enable-unsafe-swiftshader"] } : undefined,
	);
	try {
		for (const dimensions of engine === chromium
			? [
					[1440, 900],
					[390, 844],
					[768, 1024],
					[844, 390],
					[320, 568],
				]
			: [[375, 667]])
			await audit(browser, engine, ...dimensions);
		if (engine === chromium)
			for (const mode of ["reduce", "nojs", "nogl"]) {
				const p = await browser.newPage({
					javaScriptEnabled: mode !== "nojs",
					reducedMotion: mode === "reduce" ? "reduce" : "no-preference",
					viewport: { width: 390, height: 844 },
				});
				if (mode === "nogl")
					await p.addInitScript(() => {
						HTMLCanvasElement.prototype.getContext = () => null;
					});
				await p.goto(url);
				await p.waitForTimeout(1150);
				ensure(
					!(await p.locator("canvas").count()) &&
						(await p.locator("h1").isVisible()),
					mode + " fallback",
				);
				await p.screenshot({ path: ".cache-" + mode + ".png" });
				await p.locator('nav a[href="#about"]').focus();
				await p.keyboard.press("Enter");
				await p.waitForTimeout(1400);
				ensure(
					await p.evaluate(
						() =>
							document.querySelector("#about").getBoundingClientRect().top < 10,
					),
					mode + " keyboard nav",
				);
				await p.close();
			}
	} finally {
		await browser.close();
	}
}
console.log("failures", bad);
assert.deepEqual(bad, []);
