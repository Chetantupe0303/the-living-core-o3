import { chromium, webkit } from "playwright";
import assert from "node:assert/strict";
import sharp from "sharp";
import fs from "node:fs";
import AxeBuilder from "@axe-core/playwright";
const url = process.env.PREVIEW_URL || "http://localhost:4180/";
const output = "screenshots/living";
const capture = process.argv.includes("--capture");
const short = process.argv.includes("--quick");
if (capture) fs.mkdirSync(output, { recursive: true });
const errors = [];
for (const engine of [chromium, webkit]) {
	if (process.argv.includes("--webkit") && engine !== webkit) continue;
	const b = await engine.launch(
		engine === chromium
			? { args: ["--enable-gpu", "--enable-unsafe-swiftshader"] }
			: undefined,
	);
	try {
		const sizes =
			engine === chromium
				? [
						[1440, 900],
						[390, 844],
						[768, 1024],
						[844, 390],
						[320, 568],
					]
				: [
						[375, 667],
						[390, 844],
					];
		for (const [width, height] of sizes) {
			if (short && width !== 390) continue;
			const phone = width < 1000;
			const name = engine.name() + "-" + width;
			const ctx = await b.newContext({
				viewport: { width, height },
				isMobile: phone,
				hasTouch: phone,
			});
			const p = await ctx.newPage();
			p.setDefaultTimeout(12000);
			const wait = (n) => p.waitForTimeout(n);
			const act = async (sel) =>
				phone ? p.locator(sel).tap() : p.locator(sel).click();
			const screenshot = async (label) => {
				if (capture && engine === chromium && (width === 1440 || width === 390))
					await sharp(await p.screenshot({ timeout: 45000 }))
						.resize({ width: Math.min(width, 1100) })
						.webp({ quality: 82 })
						.toFile(output + "/" + width + "-" + label + ".webp");
			};
			p.on("pageerror", (e) => errors.push(name + " " + e.message));
			p.on("console", (m) => {
				if (m.type() === "error")
					errors.push(name + " " + m.text().slice(0, 200));
			});
			try {
				await p.goto(url);
				await wait(730);
				await screenshot("loader");
				if (width === 375 || width === 320)
					await act('button:has-text("Skip intro")');
				await p.waitForSelector("[data-ready=true]");
				await p.waitForFunction(() => !document.documentElement.dataset.ignite);
				await wait(940);
				await p.evaluate(
					() => (window.saved = document.querySelector("canvas")),
				);
				console.log(
					name,
					"length",
					await p.evaluate(
						() => document.documentElement.scrollHeight - innerHeight,
					),
				);
				await screenshot("hero");
				if (width === 1440) await p.mouse.move(1310, 700);
				for (const id of ["about", "tools", "work"]) {
					await act('nav a[href="#' + id + '"]');
					// WebKit can report a native hash jump before the smooth scroll begins.
					if (engine === webkit) await wait(1220);
					await p.waitForFunction(
						(id) =>
							Math.abs(
								document.getElementById(id).getBoundingClientRect().top,
							) < 4,
						id,
					);
					await wait(capture ? 940 : 480);
					await screenshot(id);
					assert.ok(
						await p.evaluate(
							() => document.documentElement.scrollWidth <= innerWidth + 1,
						),
						"overflow " + id,
					);
				}
				const count = await p.locator("[data-screen]").count();
				assert.ok(count >= 5);
				console.log(name, "cards", count);
				assert.ok(
					await p.locator('[aria-label="Previous project"]').isDisabled(),
				);
				if (width === 390 && engine === chromium) {
					const cdp = await ctx.newCDPSession(p);
					for (const [type, x] of [
						["touchStart", 304],
						["touchMove", 238],
						["touchMove", 155],
						["touchMove", 90],
						["touchEnd", 0],
					])
						await cdp.send("Input.dispatchTouchEvent", {
							type,
							touchPoints: x ? [{ x, y: 344 }] : [],
						});
					await p.waitForFunction(
						() => document.querySelector("#work").dataset.active === "1",
					);
					console.log(name, "swipe advanced");
					await wait(850);
					await act('[aria-label="Previous project"]');
					await p.waitForFunction(
						() => document.querySelector("#work").dataset.active === "0",
					);
					console.log(name, "previous after swipe");
					await wait(850);
				}

				for (
					let i = 0;
					i < (width === 390 || width === 1440 ? count : 2);
					i++
				) {
					if (i > 0) {
						await act('[aria-label="Next project"]');
						await p.waitForFunction(
							(i) =>
								document.querySelector("#work").dataset.active === String(i),
							i,
						);
						await wait(630);
					}
					const btn = p.locator("[data-front] button");
					const heading = btn.locator("h3");
					await heading.waitFor({ state: "visible" });
					const title = await heading.textContent();
					assert.ok(title?.trim());
					if (!phone && i === 0) {
						await btn.focus();
						await p.keyboard.press("Enter");
					} else if (phone) await btn.tap();
					else await btn.click();
					await p.waitForSelector("dialog[open]");
					assert.equal(await p.locator("dialog[open] h2").innerText(), title);
					if (i === 0) {
						await wait(700);
						await screenshot("case");
						const bounds = await p.locator("dialog[open]").evaluate((el) => ({
							art: el.querySelector("svg").getBoundingClientRect().bottom,
							heading: el.querySelector("h2").getBoundingClientRect().top,
							overflow: el.scrollWidth - el.clientWidth,
						}));
						assert.ok(
							bounds.art <= bounds.heading && bounds.overflow <= 1,
							"case study layout " + JSON.stringify(bounds),
						);
					}
					assert.ok(
						await p
							.locator('dialog[open] button[aria-label="Close project"]')
							.isEnabled(),
					);
					if (i % 2 === 0)
						await act('dialog[open] button[aria-label="Close project"]');
					else await p.keyboard.press("Escape");
					await p.waitForFunction(
						() => !document.querySelector("dialog[open]"),
					);
					await p.waitForFunction(
						() =>
							document.activeElement ===
							document.querySelector("[data-front] button"),
						undefined,
						{ timeout: 1600 },
					);
				}
				await act('[aria-label="Previous project"]');
				await wait(920);
				await act('header a[href="#contact"]');
				if (engine === webkit) await wait(1220);
				await p.waitForFunction(
					() =>
						document.documentElement.scrollHeight - innerHeight - scrollY < 6 &&
						Number(document.documentElement.style.getPropertyValue("--land")) >
							0.999,
				);
				await wait(capture ? 1000 : 400);
				await screenshot("end");
				assert.ok(
					await p
						.locator("footer a[href='#home']")
						.evaluate(
							(el) => el.getBoundingClientRect().bottom <= innerHeight + 1,
						),
					"footer links in viewport",
				);
				assert.ok(
					await p.evaluate(
						() =>
							window.saved === document.querySelector("canvas") &&
							document.querySelectorAll("canvas").length === 1,
					),
					"canvas",
				);
				if (engine === chromium && (width === 390 || width === 1440)) {
					const ax = await new AxeBuilder({ page: p }).analyze();
					for (const a of ax.violations)
						if (a.impact === "serious" || a.impact === "critical")
							errors.push(
								name +
									" " +
									a.id +
									" " +
									a.nodes
										.map((n) => n.target)
										.join(",")
										.slice(0, 400),
							);
				}
				await act('footer a[href="#home"]');
				if (engine === webkit) await wait(1220);
				await p.waitForFunction(() => scrollY < 4);
				if (phone) {
					await p.setViewportSize({ width: 844, height: 390 });
					await wait(150);
				}
				await act("button[aria-pressed]");
				await p.waitForFunction(() => !document.querySelector("canvas"));
				await p.reload();
				await wait(480);
				assert.equal(await p.locator("canvas").count(), 0);
				await act("button[aria-pressed]");
				await p.waitForSelector("[data-ready=true]");
				await p.evaluate(() =>
					document
						.querySelector("canvas")
						.dispatchEvent(new Event("webglcontextlost", { cancelable: true })),
				);
				await p.waitForSelector("[data-failed=true]");
				console.log(name, "pass");
			} catch (e) {
				console.log(
					name,
					"FAIL",
					e.message.slice(0, 450),
					p.url(),
					e.stack.slice(-160),
				);
				errors.push(name + " " + e.message.slice(0, 150));
				await p
					.screenshot({ path: ".cache-fail-" + name + ".png" })
					.catch(() => {});
			} finally {
				await ctx.close();
			}
		}
		for (const mode of ["reduce", "nogl", "nojs"]) {
			const p = await b.newPage({
				viewport: { width: 390, height: 844 },
				javaScriptEnabled: mode !== "nojs",
				reducedMotion: mode === "reduce" ? "reduce" : "no-preference",
			});
			if (mode === "nogl")
				await p.addInitScript(() => {
					HTMLCanvasElement.prototype.getContext = () => null;
				});
			await p.goto(url);
			await p.waitForTimeout(770);
			if (
				(await p.locator("canvas").count()) ||
				!(await p.locator("h1").isVisible())
			)
				errors.push(mode + " fallback");
			await p.locator('nav a[href="#work"]').focus();
			await p.keyboard.press("Enter");
			await p.waitForTimeout(540);
			if (
				mode === "nojs" &&
				!(await p
					.locator("noscript h3")
					.filter({ hasText: "PulseCtrl" })
					.isVisible())
			)
				errors.push(mode + " card");
			if (
				mode !== "nojs" &&
				(await p.locator("[data-screen] button:visible").count()) < 5
			)
				errors.push(mode + " static reel");
			await p.close();
		}
	} finally {
		await b.close();
	}
}
console.log("errors", errors);
assert.deepEqual(errors, []);
