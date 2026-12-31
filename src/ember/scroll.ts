import Lenis from "lenis";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "lenis/dist/lenis.css";
import {
	activeTool,
	toolStop,
	bootPose,
	clamp,
	range,
	orbitPose,
	type Flight,
} from "./flight";
gsap.registerPlugin(ScrollTrigger);
export function connect(state: Flight) {
	const root = document.documentElement;
	const panels = Array.from(
		document.querySelectorAll<HTMLElement>("[data-scene]"),
	);
	const gallery = document.getElementById("work");
	const cards = Array.from(
		document.querySelectorAll<HTMLElement>("[data-screen]"),
	);
	const counter = gallery?.querySelector("b[data-current]");
	const controls = gallery?.querySelectorAll("[data-controls] button");
	const poster = gallery?.querySelector<HTMLElement>("[data-poster]");
	const meter = document.querySelector<HTMLElement>("[data-meter]");
	const buttons = cards.map((c) => c.querySelector("button"));
	const motion = document.querySelector<HTMLButtonElement>(
		"button[aria-pressed]",
	);
	const stack = panels[3];
	const toolCount = stack.querySelectorAll("[data-tool]").length;
	let currentTool = -1;
	const lenis = new Lenis({
		lerp: 0.082,
		syncTouch: false,
		smoothWheel: true,
		anchors: { duration: 1.18 },
	});
	const stage = document.querySelector<HTMLElement>("[data-boot]");
	const readout = stage?.querySelector<HTMLElement>("[data-percent]");
	const instruction = stage?.querySelector<HTMLElement>("[data-instruction]");
	const opening = !!stage && root.dataset.opening === "true";
	const fine = matchMedia("(hover:hover) and (pointer:fine)");
	const controller = new AbortController();
	const options = { passive: true, signal: controller.signal };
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
	let lastTurn = -1;
	function update() {
		const y = Math.max(0, scrollY);
		const positions = panels.map((el) => el.offsetTop);
		const lengths = panels.map((el) => el.offsetHeight);
		const end = root.scrollHeight - innerHeight;
		const area = gallery?.firstElementChild?.clientHeight ?? innerHeight;
		const progress = clamp((y - positions[5]) / Math.max(1, lengths[5] - area));
		const arrive = clamp(1 + (y - positions[5]) / innerHeight);
		const leave = clamp((positions[5] + lengths[5] - y) / area);
		// Measure the artwork in its resting layout, before CSS perspective.
		if (poster && arrive > 0 && arrive < 1) {
			let top = 0;
			for (
				let el: HTMLElement | null = poster;
				el && el !== gallery?.firstElementChild;
				el = el.offsetParent as HTMLElement | null
			)
				top += el.offsetTop;
			state.screenWidth = poster.offsetWidth;
			state.screenHeight = poster.offsetHeight;
			state.screenY = top + poster.offsetHeight / 2;
		}
		state.sheet = state.screenWidth
			? range(0.01, 0.74, arrive) * (1 - range(0.002, 0.064, progress))
			: 0;
		gallery?.style.setProperty("--pin", (arrive - 1) * innerHeight + "px");
		gallery?.style.setProperty(
			"--screen",
			String(range(0.6, 0.97, arrive) * range(0.04, 0.9, leave)),
		);
		gallery?.style.setProperty(
			"--exposed",
			arrive > 0.6 && leave > 0.04 ? "visible" : "hidden",
		);

		const section = positions.map((top, i) =>
			clamp((y - top) / Math.max(1, (positions[i + 1] ?? end) - top)),
		);
		const [initial, about, life, toolsTime, interlude, work, archive, contact] =
			section;
		const viewport = opening ? lengths[0] / 6.06 : innerHeight;
		const span = opening ? viewport * 2.76 : 0;
		const home = opening
			? clamp((y - span) / Math.max(1, positions[1] - span))
			: initial;
		if (opening && stage) {
			const pose = bootPose(y, viewport);
			const { progress, entry } = pose;
			state.boot = progress;
			stage.toggleAttribute("data-powered", pose.board === 0);
			state.cover = pose.cover;
			const vars: Record<string, number> = {
				progress,
				signal: pose.signal,
				lift: pose.lift,
				chip: pose.chip,
				board: pose.board,
				title: pose.title,
				prompt: range(1.74, 1.89, y / viewport),
				fade: 1 - range(1.7, 1.81, y / viewport),
			};
			for (const [key, value] of Object.entries(vars)) {
				const v = value.toFixed(5);
				if (stage.style.getPropertyValue("--" + key) !== v)
					stage.style.setProperty("--" + key, v);
			}
			const message = progress === 1 ? "Scroll to enter" : "Scroll to power on";
			if (instruction && instruction.textContent !== message)
				instruction.textContent = message;
			const percent = String(Math.floor(progress * 100)).padStart(2, "0");
			if (readout && readout.textContent !== percent)
				readout.textContent = percent;
			root.style.setProperty("--dive", String(range(0, 0.49, entry)));
			root.style.setProperty("--show", String(range(0.49, 0.96, entry)));
			const gate = entry < 0.49 ? "closed" : "open";
			if (root.dataset.gate !== gate) root.dataset.gate = gate;
		}
		const t = range(0.08, 0.94, home);
		state.scroll = y;
		state.progress = t;
		state.life = range(0.44, 1, about);
		state.tools = range(0.44, 1, life);
		state.split = range(0.03, 0.73, toolsTime);
		state.index = range(0.61, 1, toolsTime);
		state.work = range(0.29, 1, interlude);
		state.orbit = work;
		state.archive = range(0.91, 1, work);
		state.contact = range(0.43, 1, archive);
		state.final = contact;
		const set = (k: string, n: number) =>
			root.style.setProperty("--" + k, String(n));
		set("away", range(0.025, 0.42, home));
		set("exit", range(0.01, 0.18, home));
		set("flyby", range(0.06, 0.23, t) * (1 - range(0.65, 0.98, t)));
		set("return", range(0.63, 1, home) * (1 - range(0.28, 0.69, about)));
		set("land", range(0.34, 0.99, contact));
		set(
			"stack",
			range(0.75, 1, state.tools) * (1 - range(0, 0.58, state.index)),
		);
		set("ending", range(0.01, 0.46, contact));

		if (motion) motion.hidden = contact > 0.46;
		meter?.style.setProperty("--read", String(y / Math.max(1, end)));
		panels.forEach((el, i) => {
			const incoming = clamp(1 + (y - positions[i]) / Math.max(1, innerHeight));
			const outgoing = clamp(
				(positions[i] + lengths[i] - y) / Math.max(1, innerHeight),
			);
			el.style.setProperty("--u", String(section[i]));
			el.style.setProperty("--arrive", String(incoming));
			el.style.setProperty(
				"--appear",
				String(range(0.02, 0.9, incoming) * range(0.05, 0.9, outgoing)),
			);
		});
		const tool = activeTool(toolsTime, toolCount);
		if (tool !== currentTool) {
			currentTool = tool;
			window.dispatchEvent(new CustomEvent("tool-highlight", { detail: tool }));
		}
		const { index, turn } = orbitPose(progress, cards.length);
		if (gallery && gallery.dataset.active !== String(index)) {
			gallery.dataset.active = String(index);
			if (counter) counter.textContent = String(index + 1).padStart(2, "0");
			if (controls?.length) {
				controls[0].toggleAttribute("disabled", index === 0);
				controls[1].toggleAttribute("disabled", index === cards.length - 1);
			}
		}
		if (turn === lastTurn) return;
		lastTurn = turn;
		cards.forEach((card, i) => {
			const d = i - turn;
			card.style.setProperty("--distance", String(Math.abs(d)));
			card.style.setProperty("--side", String(d));
			card.style.zIndex = String(100 - Math.round(Math.abs(d) * 10));
			card.inert = Math.abs(d) > 1.26;
			const button = buttons[i];
			if (button) button.tabIndex = i === index ? 0 : -1;
			card.toggleAttribute("data-front", i === index);
		});
	}
	const trigger = ScrollTrigger.create({
		start: 0,
		end: "max",
		onUpdate: update,
		onRefresh: update,
		invalidateOnRefresh: true,
	});
	update();
	window.addEventListener("pointermove", pointer, options);
	document.addEventListener("pointerleave", reset, options);
	window.addEventListener("blur", reset, options);
	window.addEventListener("pageshow", () => ScrollTrigger.refresh(), options);
	window.addEventListener(
		"orbit-select",
		(e) =>
			lenis.scrollTo((e as CustomEvent<number>).detail, { duration: 0.74 }),
		options,
	);
	window.addEventListener(
		"tool-select",
		(e) => {
			const stop = toolStop((e as CustomEvent<number>).detail, toolCount);
			lenis.scrollTo(stack.offsetTop + stop * stack.offsetHeight, {
				duration: 0.75,
			});
		},
		options,
	);
	lenis.on("scroll", ScrollTrigger.update);
	function tick(_time: number, dt: number) {
		if (document.hidden) return;
		lenis.raf(performance.now());
		const blend = 1 - Math.exp(-dt / 160);
		state.x += (px - state.x) * blend;
		state.y += (py - state.y) * blend;
		if (opening && stage && state.boot < 0.58) {
			const x = (state.x * 6).toFixed(2) + "deg",
				y = (state.y * 6).toFixed(2) + "deg";
			if (stage.style.getPropertyValue("--rx") !== x)
				stage.style.setProperty("--rx", x);
			if (stage.style.getPropertyValue("--ry") !== y)
				stage.style.setProperty("--ry", y);
		}
		state.draw?.(performance.now() * 0.001);
	}
	gsap.ticker.add(tick);
	return () => {
		gsap.ticker.remove(tick);
		state.boot = 1;
		state.cover = 0;
		delete root.dataset.gate;
		for (const key of ["--show", "--dive"]) root.style.removeProperty(key);
		lenis.destroy();
		trigger.kill();
		controller.abort();
		meter?.style.removeProperty("--read");
		for (const el of panels)
			for (const key of ["u", "arrive", "appear", "screen", "pin", "exposed"])
				el.style.removeProperty("--" + key);
		cards.forEach((el) => {
			el.inert = false;
			el.querySelector("button")?.removeAttribute("tabindex");
		});
		document.querySelector("button[aria-pressed]")?.removeAttribute("hidden");
		for (const name of [
			"away",
			"return",
			"exit",
			"flyby",
			"land",
			"ending",
			"stack",
		])
			root.style.removeProperty("--" + name);
	};
}
