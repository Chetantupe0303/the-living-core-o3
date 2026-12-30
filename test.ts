import test from "node:test";
import assert from "node:assert/strict";
import { evaluate, seam } from "./src/pose.ts";
import { publish } from "./prepare.ts";
import fs from "node:fs";
import sharp from "sharp";
test("deterministic finite transforms, continuous joins and return scale", () => {
	for (let i = 0; i < 12; i++) {
		const samples = Array.from({ length: 101 }, (_, n) => evaluate(n / 25, i));
		for (let n = 100; n >= 0; n--) {
			assert.deepEqual(samples[n], evaluate(n / 25, i));
			assert.ok(seam(samples[n]).toArray().every(Number.isFinite));
			assert.ok(Math.abs(samples[n].q.length() - 1) < 1e-6);
		}
		for (let k = 1; k < 5; k++)
			assert.ok(
				seam(evaluate(k, i)).distanceTo(seam(evaluate(k - 0.0001, i))) < 0.001,
			);
		assert.equal(evaluate(4, i).scale.x, 0.7);
	}
});
test("public assets and achievement order", async () => {
	const dir = fs.mkdtempSync(".cache-");
	try {
		await sharp({
			create: { width: 4, height: 4, channels: 3, background: "red" },
		})
			.png()
			.toFile(dir + "/a.png");
		const pdf = await (await import("pdf-lib")).PDFDocument.create();
		pdf.addPage();
		fs.writeFileSync(dir + "/a.pdf", await pdf.save());
		const base = {
			published: true,
			title: "DSP project",
			slug: "dsp",
			category: "Contributor",
			order: 1,
		};
		for (const images of [[], [{ file: "a.png", alt: "fixture" }]])
			for (const certificate of [undefined, "a.pdf"]) {
				const { items } = await publish(
					[{ ...base, images, certificate, secret: "private" }],
					dir,
					dir + "/out",
				);
				assert.equal(items[0].images?.length, images.length);
				assert.equal(!!items[0].certificate, !!certificate);
				assert.ok(!("secret" in items[0]));
			}
		const { items } = await publish(
			[undefined, "2024-01-01", "2025-02-02"].map((date, i) => ({
				...base,
				category: "Achievement",
				date,
				slug: "a" + i,
			})),
			dir,
			dir + "/out",
		);
		assert.deepEqual(
			items.map((i) => i.slug),
			["a2", "a1", "a0"],
		);
	} finally {
		fs.rmSync(dir, { recursive: true });
	}
});
test("handoff anchors remain stationary while the surrounding leaves pivot", () => {
	for (const i of [5, 6])
		assert.deepEqual(evaluate(1, i, 0), evaluate(1, i, (Math.PI * 32) / 180));
	assert.notDeepEqual(evaluate(1, 3, 0), evaluate(1, 3, 0.5));
	for (const n of [0, 2, 3, 4])
		assert.deepEqual(evaluate(n, 3, 0), evaluate(n, 3, 0.5));
});
