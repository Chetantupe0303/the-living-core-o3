import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "lenis/dist/lenis.css";
import { range, type Flight } from "./flight";
gsap.registerPlugin(ScrollTrigger);
export function connect(state: Flight) {
	const root = document.documentElement;
	const lenis = new Lenis({
		lerp: 0.115,
		syncTouch: false,
		smoothWheel: true,
		anchors: true,
	});
	function update({ progress: t }: { progress: number }) {
		state.progress = t;
		root.style.setProperty("--cut", `${Math.max(0, scrollY)}px`);
		root.style.setProperty("--away", String(range(0, 0.26, t)));
		root.style.setProperty("--exit", String(range(0.005, 0.105, t)));
		root.style.setProperty(
			"--flyby",
			String(range(0.08, 0.38, t) * (1 - range(0.62, 0.93, t))),
		);
		root.style.setProperty("--return", String(range(0.6, 0.96, t)));
	}
	const trigger = ScrollTrigger.create({
		start: 0,
		end: "max",
		onUpdate: update,
		onRefresh: update,
		invalidateOnRefresh: true,
	});
	update(trigger);
	const fine = matchMedia("(hover:hover) and (pointer:fine)");
	const controller = new AbortController();
	let px = 0,
		py = 0;
	function reset() {
		px = py = 0;
	}
	function pointer(e: PointerEvent) {
		if (!fine.matches || e.pointerType === "touch") return;
		px = (e.clientX / innerWidth) * 2 - 1;
		py = (e.clientY / innerHeight) * 2 - 1;
	}
	const options = { passive: true, signal: controller.signal };
	window.addEventListener("pointermove", pointer, options);
	document.addEventListener("pointerleave", reset, options);
	window.addEventListener("blur", reset, options);
	window.addEventListener("pageshow", () => ScrollTrigger.refresh(), options);
	lenis.on("scroll", ScrollTrigger.update);
	function tick(_time: number, dt: number) {
		if (document.hidden) return;
		lenis.raf(performance.now());
		const blend = 1 - Math.exp(-dt / 160);
		state.x += (px - state.x) * blend;
		state.y += (py - state.y) * blend;
		state.draw?.(performance.now() * 0.001);
	}
	gsap.ticker.add(tick);
	return () => {
		gsap.ticker.remove(tick);
		lenis.destroy();
		trigger.kill();
		controller.abort();
		root.style.removeProperty("--away");
		root.style.removeProperty("--return");
		root.style.removeProperty("--cut");
		root.style.removeProperty("--exit");
		root.style.removeProperty("--flyby");
	};
}
