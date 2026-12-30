import * as T from "three";
import { evaluate, surface, seam, smooth } from "./pose";
const V = T.Vector3;
function blade(low: boolean) {
	const geo = new T.BufferGeometry(),
		pos = [],
		colors = [],
		indices = [];
	const m = low ? 16 : 42,
		n = low ? 12 : 32;
	for (let side = 0; side < 2; side++)
		for (let j = 0; j <= m; j++)
			for (let i = 0; i <= n; i++) {
				const u = j / m,
					v = (i / n) * 2 - 1;
				const p = surface(u, v, !!side);
				const rim = Math.abs(2 * u - 1) ** 24;
				p.z -= rim * 0.017 * (side ? -1 : 1);
				pos.push(...p.toArray());
				const shade = side
					? 0.14
					: (0.18 + 0.82 * smooth(u * 2.9)) *
						(0.16 + 0.84 * smooth((v + 1) * 1.15)) *
						(1 - 0.32 * rim);
				colors.push(
					shade,
					shade * (1 - 0.39 * (1 - u) ** 8),
					shade * (1 - 0.53 * (1 - u) ** 8),
				);
				const a = pos.length / 3 - 1,
					b = a - n - 1;
				if (i && j)
					indices.push(
						...(side
							? [b - 1, b, a, a, a - 1, b - 1]
							: [b - 1, a - 1, a, a, b, b - 1]),
					);
			}
	const count = (m + 1) * (n + 1);
	function wall(a: number, b: number) {
		indices.push(a, b, b + count, a, b + count, a + count);
	}
	for (let i = 0; i < n; i++) {
		wall(i, i + 1);
		wall(count - i - 1, count - i - 2);
	}
	for (let j = 0; j < m; j++) {
		wall((j + 1) * (n + 1), j * (n + 1));
		wall(j * (n + 1) + n, (j + 1) * (n + 1) + n);
	}
	geo.setIndex(indices);
	geo.setAttribute("position", new T.Float32BufferAttribute(pos, 3));
	geo.setAttribute("color", new T.Float32BufferAttribute(colors, 3));
	geo.computeVertexNormals();
	return geo;
}
function studio(low: boolean) {
	const w = low ? 256 : 512,
		h = w / 2,
		data = new Float32Array(w * h * 4);
	for (let y = 0; y < h; y++)
		for (let x = 0; x < w; x++) {
			const u = x / w,
				v = y / h;
			const box = (a: number, b: number, c: number, d: number) =>
				Math.exp(-(((u - a) / c) ** 8 + ((v - b) / d) ** 8));
			const key =
				box(0.3, 0.36, 0.19, 0.072) * 4 +
				box(0.79, 0.32, 0.035, 0.28) * 5 +
				box(0.56, 0.65, 0.15, 0.04) * 2;
			const edge = box(0.94, 0.5, 0.022, 0.42) * 3;
			const base = 0.035 + key + 0.49 * (1 - v) ** 3;
			data.set(
				[base + edge * 0.7, base + edge * 0.86, base + edge, 1],
				4 * (x + y * w),
			);
		}
	const tex = new T.DataTexture(data, w, h, T.RGBAFormat, T.FloatType);
	tex.mapping = T.EquirectangularReflectionMapping;
	tex.needsUpdate = true;
	return tex;
}
export function rig(canvas: HTMLCanvasElement, low: boolean) {
	const renderer = new T.WebGLRenderer({
		canvas,
		alpha: true,
		antialias: !low,
		powerPreference: "low-power",
	});
	const scene = new T.Scene(),
		camera = new T.OrthographicCamera(-1.4, 1.4, 1.4, -1.4, 0.1, 40);
	camera.position.z = 14;
	const env = studio(low);
	scene.environment = env;
	const group = new T.Group();
	scene.add(group);
	const pixels = new Uint8Array(256 * 256 * 4);
	for (let i = 0; i < pixels.length; i += 4) {
		const grain =
			222 +
			Math.sin(i * 483.42) * 12 +
			Math.sin(Math.floor(i / 1024) * 713) * 19;
		pixels.set([grain, grain, grain, 255], i);
	}
	const brush = new T.DataTexture(pixels, 256, 256);
	brush.magFilter = T.LinearFilter;
	brush.needsUpdate = true;
	const uv = [];
	for (let side = 0; side < 2; side++)
		for (let j = 0; j <= (low ? 16 : 42); j++)
			for (let i = 0; i <= (low ? 12 : 32); i++)
				uv.push(j / (low ? 16 : 42), i / (low ? 12 : 32));
	const metal = new T.MeshStandardMaterial({
		map: brush,
		vertexColors: true,
		color: 0xbdbab3,
		metalness: 0.8,
		roughness: 0.37,
		side: T.DoubleSide,
	});
	const steel = blade(low);
	steel.setAttribute("uv", new T.Float32BufferAttribute(uv, 2));
	const engrave = new T.MeshStandardMaterial({
		color: 0x302e2b,
		metalness: 0.6,
	});
	const signal = new T.MeshStandardMaterial({
		color: 0xff3105,
		roughness: 0.19,
		metalness: 0.33,
		emissive: 0x9e0d00,
	});
	const filament = new T.MeshBasicMaterial({ color: 0xffba87 });
	const notch = new T.BoxGeometry(0.065, 0.013, 0.006);
	const leaves = Array.from({ length: 12 }, (_, i) => {
		const leaf = new T.Mesh(steel, metal);
		group.add(leaf);
		for (let j = 0; j < 3; j++) {
			const tick = new T.Mesh(notch, engrave);
			tick.position.copy(surface(0.82, j * 0.092 - 0.4));
			tick.position.z += 0.003;
			tick.rotation.set(0.38, 0.17, 0.32);
			tick.scale.x = j === 0 ? 1 : 0.48;
			leaf.add(tick);
		}
		const pin: T.Mesh = new T.Mesh(new T.SphereGeometry(0.051, 16, 10), signal);
		pin.position.set(0.035, 0, 0.144);
		leaf.add(pin);
		return { leaf, pin, marked: i === 5 || i === 6 };
	});
	const glow = new T.MeshBasicMaterial({ color: 0xfff3c9, depthTest: false });
	const marks = [5, 6].map(() => {
		const dot = new T.Mesh(new T.RingGeometry(0.062, 0.084, 32), glow);
		dot.renderOrder = 2;
		group.add(dot);
		const path = new T.Line(
			new T.BufferGeometry().setFromPoints([new V(), new V(), new V()]),
			new T.LineBasicMaterial({ color: 0xff673f, depthTest: false }),
		);
		path.renderOrder = 1;
		group.add(path);
		path.frustumCulled = false;
		return { dot, path };
	});
	const key = new T.DirectionalLight(0xfff9ed, 1.25);
	key.position.set(2, 4, 4);
	scene.add(key, new T.HemisphereLight(0xf5f9ff, 0xbcb1a1, 1.1));
	const bounce = new T.PointLight(0xff390e, 1.3, 1.38);
	bounce.position.z = 0.33;
	group.add(bounce);
	const curve = new T.CatmullRomCurve3(leaves.map(() => new V()));
	const segments = low ? 54 : 110;
	// Reuse indexed tube buffers as the attachment curve changes.
	function tube(radius: number, material: T.Material, front: number) {
		const geo = new T.PlaneGeometry(1, 1, 12, segments);
		const tube = new T.Mesh(geo, material);
		group.add(tube);
		tube.frustumCulled = false;
		const pos = geo.attributes.position,
			norm = geo.attributes.normal;
		return (frames: ReturnType<typeof curve.computeFrenetFrames>) => {
			const v = new V();
			for (let j = 0; j <= segments; j++) {
				const p = curve.getPointAt(j / segments);
				for (let i = 0; i <= 12; i++) {
					const a = (-i * Math.PI) / 6,
						k = j * 13 + i;
					v.copy(frames.normals[j])
						.multiplyScalar(Math.cos(a))
						.addScaledVector(frames.binormals[j], Math.sin(a));
					norm.setXYZ(k, v.x, v.y, v.z);
					v.multiplyScalar(radius).add(p);
					pos.setXYZ(k, v.x, v.y, v.z + front);
				}
			}
			pos.needsUpdate = norm.needsUpdate = true;
		};
	}
	const spine = tube(0.051, signal, 0),
		thread = tube(0.006, filament, 0.052);
	let last = 0,
		previousFrame = "";
	// Moving the canvas in CSS alone doesn't require another GPU submission.
	return {
		draw(
			size: number,
			dpr: number,
			t: number,
			pivot: number,
			lifts: number[],
			rx: number,
			ry: number,
			intro: number,
			mobile: boolean,
			preview: number,
			scrubbing: boolean,
		) {
			const px = Math.round(
				scrubbing
					? mobile
						? low
							? 216
							: 288
						: low
							? 320
							: 480
					: Math.min(size * dpr, low ? 720 : 1280),
			);
			const signature = [
				px,
				t,
				pivot,
				...lifts,
				rx.toFixed(4),
				ry.toFixed(4),
				intro,
				mobile,
				preview,
			].join();
			if (previousFrame === signature) return;
			previousFrame = signature;
			if (last !== px) {
				renderer.setSize(px, px, false);
				last = px;
			}
			const macro = t < 1 ? smooth(t / 0.4) * smooth((0.82 - t) / 0.42) : 0;
			const scale = 1 + macro * (mobile ? 0.07 : 1.86);
			group.scale.setScalar(scale);
			group.rotation.set(rx, ry + macro * (mobile ? 0.21 : 0.42), 0);
			group.position.set(mobile ? 0 : macro * 0.43, 0, 0);
			leaves.forEach(({ leaf, pin, marked }, i) => {
				const l = evaluate(t, i, pivot, lifts);
				leaf.position.copy(l.root);
				leaf.quaternion.copy(l.q);
				leaf.scale.copy(l.scale);
				if (intro < 1 && t === 0) {
					const angle = (1 - smooth((intro * 1026 - i * 16) / 850)) * 0.157;
					leaf.rotateZ(angle);
					leaf.position.applyAxisAngle(new V(0, 0, 1), angle);
				}
				curve.points[i].copy(
					seam({ ...l, root: leaf.position.clone(), q: leaf.quaternion }),
				);
				const lit = marked && Math.abs(t - 1) < 0.27;
				pin.material = lit ? filament : signal;
				pin.scale.setScalar(lit ? 1.8 + 0.25 * preview : 0.96);
				scene.environmentIntensity = l.light * 0.66;
			});
			marks.forEach(({ dot, path }, i) => {
				dot.visible = Math.abs(t - 1) < 0.15;
				dot.position.copy(curve.points[5 + i]);
				dot.position.z += 0.13;
				path.visible = dot.visible && preview > 0;
				const pos = path.geometry.attributes.position,
					p = dot.position;
				pos.setXYZ(0, p.x, p.y, p.z);
				pos.setXYZ(1, p.x, p.y + (-1.18 - p.y) * smooth(preview * 1.4), p.z);
				pos.setXYZ(2, p.x * (1 - smooth(preview * 3 - 2)), pos.getY(1), p.z);
				pos.needsUpdate = true;
			});
			curve.updateArcLengths();
			const frames = curve.computeFrenetFrames(segments, false);
			spine(frames);
			thread(frames);
			renderer.render(scene, camera);
		},
		dispose() {
			marks.forEach(({ path }) => {
				path.material.dispose();
				path.geometry.dispose();
			});
			glow.dispose();
			group.traverse((o) => {
				if (o instanceof T.Mesh) o.geometry.dispose();
			});
			for (const m of [metal, engrave, signal, filament, env, brush])
				m.dispose();
			renderer.dispose();
		},
	};
}
