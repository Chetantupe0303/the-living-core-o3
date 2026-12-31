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

import {
	orbitPose,
	trajectory,
	bootPose,
	activeTool,
	toolStop,
} from "./src/ember/flight.ts";
import { circuit } from "./src/ember/circuit.ts";
import { ribbons, cloud } from "./src/ember/form.ts";
test("the camera aligns before clearing the iris and reverses exactly", () => {
	for (const portrait of [false, true]) {
		const route = Array.from({ length: 201 }, (_, i) =>
			trajectory(i / 200, portrait),
		);
		for (let i = 200; i >= 0; i--) {
			const frame = route[i];
			assert.deepEqual(frame, trajectory(i / 200, portrait));
			assert.ok(Object.values(frame).every(Number.isFinite));
			if (i) assert.ok(frame.z <= route[i - 1].z);
			if (frame.z < 2) {
				assert.equal(frame.center, 1);
				assert.equal(frame.align, 1);
			}
		}
		assert.ok(route[0].z > 5 && route[200].z < 0);
	}
});
test("both mesh budgets keep the bore open and sample the same surface", () => {
	const meshes = [ribbons(true), ribbons(false)],
		particles = [cloud(true), cloud(false)];
	assert.ok(
		meshes[0].attributes.position.count < meshes[1].attributes.position.count,
	);
	assert.ok(
		particles[0].attributes.position.count <
			particles[1].attributes.position.count,
	);
	for (const mesh of meshes) {
		const p = mesh.attributes.position;
		for (let i = 0; i < p.count; i++)
			assert.ok(Math.hypot(p.getX(i), p.getY(i)) > 0.45);
		assert.ok(mesh.attributes.normal.array.every(Number.isFinite));
	}
	assert.deepEqual(
		particles[0].attributes.position.array,
		particles[1].attributes.position.array.slice(
			0,
			particles[0].attributes.position.array.length,
		),
	);
	for (const geometry of [...meshes, ...particles]) geometry.dispose();
});
test("the project orbit lands on each card and reverses continuously", () => {
	for (const n of [1, 2, 5, 7, 15]) {
		for (let i = 0; i < n; i++) {
			assert.deepEqual(orbitPose((i + 0.5) / n, n), { index: i, turn: i });
			if (i) {
				const left = orbitPose((i - 0.00001) / n, n);
				const right = orbitPose((i + 0.00001) / n, n);
				assert.equal(left.index, i - 1);
				assert.equal(right.index, i);
				assert.ok(Math.abs(right.turn - left.turn) < 0.0001);
			}
		}
		let last = n - 1;
		for (let frame = 1000; frame >= 0; frame--) {
			const { turn, index } = orbitPose(frame / 1000, n);
			assert.ok(
				turn <= last && turn >= 0 && Math.abs(turn - index) <= 0.500001,
			);
			last = turn;
		}
		assert.equal(last, 0);
	}
});

test("processor is driven only by scroll position and reverses continuously", () => {
	for (const height of [640, 844, 1080]) {
		const at = (y: number) => bootPose(y * height, height);
		assert.deepEqual(at(-0.2), at(0));
		assert.equal(at(0).progress, 0);
		assert.ok(Math.abs(at(0.84).progress - 0.5) < 1e-12);
		assert.equal(at(1.8).progress, 1);
		assert.equal(at(2.05).entry, 0);
		assert.equal(at(2.76).cover, 0);
		const poses = Array.from({ length: 301 }, (_, i) => at(i / 100));
		for (let i = 300; i > 0; i--) {
			assert.deepEqual(at(i / 100), poses[i]);
			for (const k of Object.keys(poses[i]) as (keyof ReturnType<typeof at>)[])
				assert.ok(Math.abs(poses[i][k] - poses[i - 1][k]) < 0.06);
		}
	}
});
test("each circuit bus terminates on a core blade", () => {
	for (const compact of [true, false]) {
		const geo = circuit(compact);
		const { route, position } = geo.attributes;
		assert.equal(route.count, position.count);
		const buses = new Set();
		for (let i = 0; i < route.count; i++)
			buses.add(route.getX(i) * 9 + route.getY(i));
		assert.equal(buses.size, 36);
		assert.ok(position.array.every(Number.isFinite));
		assert.ok(route.array.every(Number.isFinite));
		geo.dispose();
	}
});

test("toolkit buttons land within the right layer in both directions", () => {
	const stops = [0, 1, 2].map((i) => toolStop(i, 3));
	assert.equal(activeTool(-0.2, 3), 0);
	assert.equal(activeTool(1, 3), 2);
	for (const i of [0, 2, 1, 0]) {
		assert.ok(stops[i] > 0 && stops[i] < 0.61);
		for (const delta of [-0.01, 0, 0.01])
			assert.equal(activeTool(stops[i] + delta, 3), i);
	}
});
