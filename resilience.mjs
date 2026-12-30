import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
	args: ["--enable-unsafe-swiftshader"],
});
try {
	const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
	await p.goto("http://localhost:4173/");
	await p.waitForFunction(() => document.documentElement.dataset.gpu === "on");
	const glLost = await p.evaluate(() => {
		const ext = document
			.querySelector("canvas")
			.getContext("webgl2")
			?.getExtension("WEBGL_lose_context");
		ext?.loseContext();
		return !!ext;
	});
	assert.ok(glLost);
	await p.waitForFunction(() => !document.documentElement.dataset.gpu);
	await p.close();
	const slow = await browser.newPage({
		viewport: { width: 390, height: 844 },
		hasTouch: true,
	});
	await slow.addInitScript(() => {
		Object.defineProperty(navigator, "hardwareConcurrency", { value: 2 });
		const original = performance.now.bind(performance);
		let elapsed = 0;
		performance.now = () => original() + elapsed;
		window.delayFrame = () => {
			elapsed += 100;
		};
	});
	await slow.goto("http://localhost:4173/");
	await slow.waitForFunction(
		() => document.documentElement.dataset.gpu === "on",
	);
	await slow.evaluate(async () => {
		for (let i = 0; i < 65 && !document.documentElement.dataset.slow; i++) {
			window.delayFrame();
			scrollTo(0, 200 + i * 3);
			await new Promise(requestAnimationFrame);
		}
	});
	console.log(
		"Slow path",
		await slow.evaluate(() => ({ ...document.documentElement.dataset })),
	);
	assert.equal(
		await slow.evaluate(() => document.documentElement.dataset.slow),
		"true",
	);
	assert.ok(await slow.locator('[data-art="0"] img').isVisible());
} finally {
	await browser.close();
}
