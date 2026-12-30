export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export function ease(x: number) {
	const t = clamp(x);
	return t * t * (3 - 2 * t);
}
export function range(a: number, b: number, x: number) {
	return ease((x - a) / (b - a));
}
// Each stop has a hold around its centre and a smooth blend across the seam.
export function orbitPose(progress: number, count: number) {
	const pos = clamp(progress) * count;
	const index = Math.min(count - 1, Math.floor(pos));
	const turn = Math.min(
		count - 1,
		Math.max(
			0,
			Math.floor(pos) -
				1 +
				range(-0.32, 0.32, pos % 1) +
				range(0.68, 1.32, pos % 1),
		),
	);
	return { index, turn };
}
export function makeFlight() {
	return {
		scroll: 0,
		progress: 0,
		life: 0,
		tools: 0,
		split: 0,
		index: 0,
		work: 0,
		orbit: 0,
		sheet: 0,
		screenWidth: 0,
		screenHeight: 0,
		screenY: 0,
		archive: 0,
		contact: 0,
		final: 0,
		intro: false,
		x: 0,
		y: 0,
		draw: null as null | ((time: number) => void),
	};
}
export type Flight = ReturnType<typeof makeFlight>;
export function trajectory(t: number, portrait: boolean) {
	const center = range(0.02, 0.53, t);
	const entry = range(0.22, 0.84, t);
	const align = range(0.04, 0.49, t);
	return {
		center,
		entry,
		align,
		open: range(0.15, 0.68, t),
		about: range(0.58, 0.95, t),
		z:
			9.4 -
			2.1 * range(0.01, 0.5, t) -
			7.65 * entry -
			(portrait ? 0.6 : 0) * entry,
	};
}
