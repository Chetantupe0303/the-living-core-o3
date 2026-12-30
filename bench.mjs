import { chromium } from "playwright";
const browser = await chromium.launch({
	args: ["--enable-unsafe-swiftshader"],
});
try {
	for (const [width, height] of [
		[1440, 900],
		[390, 844],
	]) {
		const page = await browser.newPage({
			viewport: { width, height },
			isMobile: width === 390,
			hasTouch: width === 390,
		});
		await page.goto(process.env.PREVIEW_URL || "http://localhost:4180/");
		await page.waitForSelector("[data-ready=true]");
		await page.waitForTimeout(2000);
		console.log(
			width,
			await page.evaluate(async () => {
				const samples = [];
				let start = performance.now(),
					prev = start;
				const max = document.documentElement.scrollHeight - innerHeight;
				await new Promise((resolve) => {
					function tick(now) {
						samples.push(now - prev);
						prev = now;
						const u = Math.min(1, (now - start) / 10000);
						scrollTo(0, max * u);
						if (u < 1) requestAnimationFrame(tick);
						else resolve();
					}
					requestAnimationFrame(tick);
				});
				samples.sort((a, b) => a - b);
				return {
					frames: samples.length,
					median: samples[Math.floor(samples.length / 2)],
					p95: samples[Math.floor(samples.length * 0.95)],
					gpu: document
						.querySelector("[data-ready]")
						?.getAttribute("data-ready"),
				};
			}),
		);
		await page.close();
	}
} finally {
	await browser.close();
}
