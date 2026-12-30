import { chromium } from "playwright";
import sharp from "sharp";
const browser = await chromium.launch({
	args: ["--enable-unsafe-swiftshader"],
});
try {
	const page = await browser.newPage({
		viewport: { width: 1760, height: 960 },
	});
	await page.goto(process.env.PREVIEW_URL || "http://localhost:5174/");
	await page.waitForSelector("[data-ready=true]");
	await page.waitForFunction(() => !document.documentElement.dataset.ignite);
	await page.waitForTimeout(1450);
	if (!process.argv.includes("--social-only")) {
		const style = await page.addStyleTag({
			content:
				"html,body{background:transparent!important;color-scheme:light!important}header,section,button,[data-ready]>div:not(:last-child),[data-ready]:after{visibility:hidden!important}",
		});
		const img = await page.screenshot({ omitBackground: true });
		// The square contains 1.24 diameters, centered at the camera offset.
		const size = Math.round(960 * 0.783 * 1.24);
		await sharp(img)
			.extract({
				width: size,
				height: size,
				left: Math.round(1760 * 0.709 - size / 2),
				top: Math.floor(480 - size / 2),
			})
			.webp({ quality: 95 })
			.toFile("art/core.webp");
		await style.evaluate((el) => el.remove());
	}
	await page.setViewportSize({ width: 1200, height: 630 });
	await page.waitForTimeout(700);
	await sharp(await page.screenshot())
		.png({ palette: true, quality: 96 })
		.toFile("art/social.png");
} finally {
	await browser.close();
}
