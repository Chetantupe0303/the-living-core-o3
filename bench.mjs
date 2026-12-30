import { chromium } from "playwright";
const browser = await chromium.launch({
	args:
		process.env.SOFTWARE_GL === "1"
			? ["--use-angle=swiftshader", "--enable-unsafe-swiftshader"]
			: ["--enable-gpu", "--enable-unsafe-swiftshader"],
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
		await page.waitForFunction(() => !document.documentElement.dataset.ignite);
		await page.waitForTimeout(1250);
		console.log(
			width,
			await page.evaluate(async () => {
				const canvas = document.querySelector("canvas");
				const gl = canvas.getContext("webgl2");
				const info = gl?.getExtension("WEBGL_debug_renderer_info");
				const renderer = info
					? gl.getParameter(info.UNMASKED_RENDERER_WEBGL)
					: "unavailable";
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
					renderer,
					pixelWidth: canvas.width,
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
