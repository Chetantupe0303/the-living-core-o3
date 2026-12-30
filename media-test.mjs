import { chromium } from "playwright";
import { createServer } from "vite";
import assert from "node:assert/strict";
import fs from "node:fs";
const data = JSON.parse(fs.readFileSync("src/generated.json", "utf8"));
const dsp = data.items.find((x) => x.slug === "dsp");
const images = ["one", "two"].map((alt) => ({ file: "/" + alt + ".png", alt }));
data.items.push(
	...["PDF", "Photos", "Both"].map((title, i) => ({
		...dsp,
		category: "Achievement",
		slug: title.toLowerCase(),
		title,
		certificate: i !== 1 ? "/test.pdf" : undefined,
		images: i !== 0 ? images : [],
	})),
);
const server = await createServer({
	server: { host: "127.0.0.1", port: 5382, strictPort: true },
	plugins: [
		{
			name: "private-test",
			enforce: "pre",
			load(id) {
				if (id.endsWith("/src/generated.json")) return JSON.stringify(data);
			},
		},
	],
});
const browser = await chromium.launch();
try {
	await server.listen();
	const p = await browser.newPage({
		viewport: { width: 390, height: 844 },
		hasTouch: true,
		reducedMotion: "reduce",
	});
	p.setDefaultTimeout(6000);
	await p.route(/\/(one|two).png$/, (r) =>
		r.fulfill({ path: ".cache/site/social.png" }),
	);
	await p.goto("http://127.0.0.1:5382/#club");
	await p.waitForSelector("#pdf summary");
	assert.equal(
		await p.locator("#dsp a,#dsp img,#pdf img,#photos a").count(),
		0,
	);
	assert.equal(await p.locator("#pdf a,#both a").count(), 2);
	await p.locator("#both summary").tap();
	const thumb = p.getByRole("button", { name: "one" });
	await thumb.focus();
	await p.keyboard.press("Enter");
	await p.locator("dialog[open]").getByText("Next", { exact: true }).tap();
	assert.equal(await p.locator("dialog[open] img").getAttribute("alt"), "two");
	await p.keyboard.press("Escape");
	assert.ok(await thumb.evaluate((e) => document.activeElement === e));
	await thumb.tap();
	await p.locator("dialog[open]").getByText("Close ×", { exact: true }).tap();
	assert.equal(await p.locator("dialog[open]").count(), 0);
	console.log("Media modes, keyboard focus return and touch dialog passed");
} finally {
	await browser.close();
	await server.close();
}
