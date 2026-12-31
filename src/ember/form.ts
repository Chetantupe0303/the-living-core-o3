import { BufferGeometry, Float32BufferAttribute, Vector3 } from "three";
const tau = Math.PI * 2;
const count = 36;
const pitch = tau / count;
export function random(seed: number) {
	let x = seed;
	return () => {
		x = (Math.imul(1664525, x) + 1013904223) >>> 0;
		return x / 4294967296;
	};
}
// A ribbon starts at the rim, turns through the mouth and closes at the rear.
export function surface(u: number, v: number, i: number) {
	const a = i * pitch;
	const spiral = 0.51 * u + 0.21 * Math.sin(u - 0.7);
	const angle = a + spiral + pitch * 0.996 * v;
	const scallop =
		0.09 * Math.sin(a * 3 + u * 0.75) + 0.045 * Math.sin(a * 5 - u * 1.4);
	const bevel = Math.pow(Math.abs(v * 2 - 1), 9);
	const h =
		0.118 * (v - 0.5) - 0.04 * bevel + 0.017 * Math.sin(a * 11) + scallop;
	const r = 1.63 + (0.9 + h) * Math.cos(u);
	const z =
		(1.31 + h) * Math.sin(u) +
		0.14 * Math.cos(u) +
		0.11 * Math.sin(a * 2 + u) +
		0.055 * Math.cos(a * 3 + u);
	return new Vector3(r * Math.cos(angle), r * Math.sin(angle), z);
}
export function ribbons(small: boolean) {
	const positions = [],
		uv = [],
		indices = [];
	const x = small ? 44 : 68,
		y = small ? 8 : 11;
	for (let i = 0; i < count; i++) {
		for (let j = 0; j <= x; j++)
			for (let k = 0; k <= y; k++) {
				const u = (j / x - 0.25) * tau,
					v = k / y;
				const pos = surface(u, v, i);
				positions.push(...pos.toArray());
				uv.push(u, v, i);
				if (j && k) {
					const a = positions.length / 3 - 1,
						b = a - y - 1;
					indices.push(b - 1, b, a, b - 1, a, a - 1);
				}
			}
	}
	const geometry = new BufferGeometry();
	geometry.setAttribute("position", new Float32BufferAttribute(positions, 3));
	geometry.setAttribute("params", new Float32BufferAttribute(uv, 3));
	geometry.setIndex(indices);
	geometry.computeVertexNormals();
	return geometry;
}
export function cloud(small: boolean) {
	const positions = [],
		seeds = [],
		rng = random(33);
	for (let k = 0; k < (small ? 3600 : 7600); k++) {
		const a = rng() * tau,
			b = rng(),
			c = rng();
		const v = surface(a - Math.PI / 2, b, k % count);
		if (c < 0.31) {
			v.normalize().multiplyScalar(2.53 + Math.pow(rng(), 2) * 2.32);
			v.z += rng() - 0.5;
		}
		positions.push(...v.toArray());
		seeds.push(rng(), rng(), c);
	}
	const geo = new BufferGeometry();
	geo.setAttribute("position", new Float32BufferAttribute(positions, 3));
	geo.setAttribute("seeds", new Float32BufferAttribute(seeds, 3));
	return geo;
}

// Each train has a leading light, a thin continuous trail and scattered sparks.
// Use denser sampling at the tip so it stays solid under perspective.
export function trains(compact: boolean) {
	const samples = compact ? 420 : 820;
	const vertices: number[] = [];
	for (let lane = 0; lane < 3; lane++) {
		vertices.push(0, lane, 2);
		for (let i = 0; i < samples; i++) {
			const u = i / samples;
			vertices.push(u * (0.58 + 0.42 * u), lane, i % 4 === 0 ? 1 : 0);
		}
	}
	const geometry = new BufferGeometry();
	geometry.setAttribute("position", new Float32BufferAttribute(vertices, 3));
	return geometry;
}
