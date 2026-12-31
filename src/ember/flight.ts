export const clamp = (x: number) => Math.min(1, Math.max(0, x));
export function ease(x: number) {
	const t = clamp(x);
	return t * t * (3 - 2 * t);
}
export function range(a: number, b: number, x: number) {
	return ease((x - a) / (b - a));
}
// Reserve the last part of the sticky track for reassembling the stack.
const layersEnd = 0.69;
export function activeTool(progress: number, count: number) {
	return Math.min(count - 1, Math.floor(clamp(progress / layersEnd) * count));
}
export function toolStop(layer: number, count: number) {
	return ((layer + 0.36) * layersEnd) / count;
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
// The extra height of the home track is 276svh. Its first 168svh
// drive the processor, 38svh hold the core, and 70svh reveal the hero.
export function bootPose(y: number, viewport: number) {
	const u = Math.max(0, y) / Math.max(1, viewport);
	const progress = clamp(u / 1.68);
	const entry = clamp((u - 2.06) / 0.7);
	return {
		progress,
		entry,
		cover: 1 - range(0.08, 0.96, entry),
		signal: range(0, 0.39, progress),
		lift: range(0.25, 0.55, progress),
		chip: 1 - range(0.37, 0.57, progress),
		board: 1 - range(0.31, 0.62, progress),
		title: range(0.76, 0.975, progress),
	};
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
		boot: 1,
		cover: 0,
		rippleAt: -10,
		rippleX: 0,
		rippleY: 0,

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
