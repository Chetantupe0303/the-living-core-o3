import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { rig } from "./rig";
import { smooth, evaluate, seam } from "./pose";
gsap.registerPlugin(ScrollTrigger);
export function start() {
	const slots = Array.from(
		document.querySelectorAll<HTMLElement>("[data-art]"),
	);
	const canvas = document.createElement("canvas");
	canvas.setAttribute("aria-hidden", "true");
	const doc = document.documentElement;
	delete doc.dataset.slow;
	document.body.append(canvas);
	const mobile = () => innerWidth < 768;
	const fine = matchMedia("(hover:hover) and (pointer:fine)");
	const low = navigator.hardwareConcurrency <= 4;
	const link = document.querySelector<HTMLElement>("#contact article>a");
	const wire = document.createElementNS("http://www.w3.org/2000/svg", "svg");
	const path = document.createElementNS(wire.namespaceURI, "path");
	wire.setAttribute("aria-hidden", "true");
	wire.style.cssText =
		"position:fixed;inset:0;width:100%;height:100%;pointer-events:none;z-index:2";
	path.setAttribute("fill", "none");
	path.setAttribute("stroke", "#f04424");
	path.setAttribute("stroke-width", "2");
	wire.append(path);
	document.body.append(wire);
	let engine: ReturnType<typeof rig> | undefined;
	function fallback() {
		engine?.dispose();
		engine = undefined;
		canvas.hidden = true;
		delete doc.dataset.gpu;
	}
	try {
		engine = rig(canvas, low);
	} catch {
		fallback();
	}
	const events = new AbortController();
	const options = { passive: true, signal: events.signal };
	let tx = 0,
		ty = 0,
		rx = 0,
		ry = 0,
		pivot = 0,
		preview = 0,
		layer = -1,
		scrollTime = 0;
	let started = performance.now(),
		last = started,
		playing = false,
		slow = 0,
		dpr = low ? 1 : 1.75,
		cheap = low;
	const lifts = [0, 0, 0];
	const demo = document.querySelector<HTMLElement>("[data-step]");
	let previous = -1,
		from = 0,
		switchTime = 0;
	function stop() {
		gsap.ticker.remove(frame);
		playing = false;
	}
	function wake() {
		if (!playing && !document.hidden && !doc.dataset.slow) {
			playing = true;
			last = performance.now();
			gsap.ticker.add(frame);
		}
	}
	function frame() {
		const now = performance.now(),
			dt = now - last;
		last = now;
		if (document.hidden) {
			stop();
			return;
		}
		const phone = mobile();
		const rects = slots.map((el) => el.getBoundingClientRect());
		const center = innerHeight * 0.52;
		let index = 0,
			dist = Infinity;
		rects.forEach((r, i) => {
			const delta = Math.abs(r.top + r.height / 2 - center);
			if (delta < dist) {
				index = i;
				dist = delta;
			}
		});
		const rect = rects[index];
		const pos = rect.top + rect.height / 2;
		const bridge = !phone && innerHeight > 600 && index < 2;
		const direction = pos < center ? 1 : -1;
		const next = index + direction;
		const other = rects[next];
		let transfer = 0;
		let t = index,
			x = rect.left + rect.width / 2,
			y = pos,
			size = Math.min(rect.height, rect.width * (phone ? 1 : 1.1));
		if (other) {
			const distance = Math.abs(other.top + other.height / 2 - pos);
			const cross =
				!phone &&
				Math.min(index, next) >= 2 &&
				distance <= innerHeight * 1.08 &&
				innerHeight >= 640;
			const connected = (bridge && index + next === 1) || cross;
			const ratio = Math.min(
				0.5,
				Math.max(
					0,
					(dist - innerHeight * 0.12) /
						Math.max(1, distance - innerHeight * 0.24),
				),
			);
			const u = connected
				? ratio
				: Math.min(
						0.5,
						Math.max(0, (dist - innerHeight * 0.26) / (innerHeight * 0.53)),
					);
			t += direction * u;
			if (connected) {
				transfer = smooth(ratio * 2);
				const v = cross ? smooth(ratio) : ratio;
				x += (other.left + other.width / 2 - x) * v;
				y += (other.top + other.height / 2 - y) * v;
				size += (Math.min(other.height, other.width * 1.1) - size) * v;
				if (cross) {
					size *= 1 - 0.59 * smooth(ratio * 2);
					y = pos + (other.top + other.height / 2 - pos) * ratio;
				} else {
					size +=
						(Math.max(innerHeight * 1.52, innerWidth * 0.65) - size) *
						smooth(ratio * 2);
				}
			}
		}
		if (phone && index === 0)
			t = Math.min(
				0.5,
				Math.max(0, (scrollY - innerHeight * 0.19) / (innerHeight * 0.98)),
			);
		if (phone && index > 0) {
			const section = document.querySelectorAll("section")[index];
			const gap =
				section.getBoundingClientRect().top -
				parseFloat(getComputedStyle(section).scrollMarginTop);
			if (gap > 0) t = index - Math.min(0.5, gap / (innerHeight * 0.46));
			else if (index < 4)
				t =
					index +
					Math.min(
						0.5,
						Math.max(
							0,
							(center - pos - innerHeight * (index === 1 ? 0.34 : 0.13)) /
								(innerHeight * (index === 1 ? 0.32 : 0.56)),
						),
					);
			else t = index;
		}
		if (Math.abs(t - Math.round(t)) < 0.002) t = Math.round(t);
		if (link && index === 4 && t > 3.86) {
			const hit = seam(evaluate(t, 6));
			const box = link.getBoundingClientRect(),
				endX = x + (size * hit.x) / 2.8,
				endY = y - (size * hit.y) / 2.8;
			const a = box.right,
				b = box.bottom - 1;
			path.setAttribute(
				"d",
				phone
					? "M" +
							a +
							" " +
							b +
							" H" +
							(innerWidth - 14) +
							" V" +
							(y - size * 0.43) +
							" H" +
							endX +
							" V" +
							endY
					: "M" +
							a +
							" " +
							b +
							" C" +
							(a + 80) +
							" " +
							b +
							" " +
							(endX - 150) +
							" " +
							endY +
							" " +
							endX +
							" " +
							endY,
			);
			path.setAttribute("opacity", String(smooth((t - 3.86) / 0.14)));
		} else path.removeAttribute("d");
		// Resume at the right of the project index once the demo has scrolled past.
		const ledger = document.querySelector<HTMLElement>("#work>div:last-child");
		if (!phone && innerWidth >= 1060 && ledger && innerHeight >= 620) {
			const bounds = ledger.getBoundingClientRect();
			if (
				bounds.top < center + innerHeight * 0.56 &&
				rects[2].top > center - innerHeight * 0.42
			) {
				const incoming = rects[2],
					mid = bounds.top + bounds.height * 0.5;
				const dest = incoming.top + incoming.height * 0.5;
				const blend = smooth((center - mid) / (dest - mid));
				if (y < 0 || index === 2 || !Number.isFinite(y)) {
					x = incoming.left + incoming.width / 2;
					y = mid + (dest - mid) * blend;
					size =
						Math.min(innerWidth * 0.4, innerHeight * 0.56) +
						(Math.min(incoming.height, incoming.width * 1.1) -
							Math.min(innerWidth * 0.4, innerHeight * 0.56)) *
							blend;
					t = 1.28 + 0.72 * smooth((center - bounds.top) / (dest - bounds.top));
				}
			}
		}
		if (index === 1 && t > 1 && pos > innerHeight * 0.16 && t < 1.28) t = 1;
		if (Math.abs(t - Math.round(t)) < 0.002) t = Math.round(t);
		const step = Number(demo?.dataset.step);
		const target = step ? ((fine.matches ? 32 : 16) * Math.PI) / 180 : 0;
		if (target !== previous) {
			from = pivot;
			previous = target;
			switchTime = now;
		}
		pivot =
			from +
			(target - from) * smooth((now - switchTime) / (fine.matches ? 420 : 300));
		preview +=
			Math.sign(Number(step === 2) - preview) *
			Math.min(Math.abs(Number(step === 2) - preview), dt / 360);
		const damp = 1 - Math.exp(-dt / 140);
		rx += (tx - rx) * damp;
		ry += (ty - ry) * damp;
		let moving =
			Math.abs(tx - rx) + Math.abs(ty - ry) > 0.0005 ||
			pivot !== target ||
			preview !== Number(step === 2);
		lifts.forEach((value, i) => {
			const goal = i === layer ? (6 * 2.8) / size : 0;
			lifts[i] +=
				Math.sign(goal - value) *
				Math.min(Math.abs(goal - value), (((6 * 2.8) / size) * dt) / 220);
			if (Math.abs(goal - lifts[i]) > 0.00001) moving = true;
		});
		if (scrollY > 5) started = 0;
		const intro = started === 0 ? 1 : Math.min(1, (now - started) / 1026);
		const visible = y + size / 2 > 0 && y - size / 2 < innerHeight;
		slots.forEach((el, i) => {
			el.style.setProperty(
				"--shadow",
				String(i === index || i === next ? 1 - smooth(transfer * 2) : 1),
			);
			el.toggleAttribute(
				"data-live",
				!!engine &&
					(i === index ||
						(t > 1.25 && t < 2 && i === 2) ||
						(bridge && i < 2) ||
						(Math.abs(t - index) > 0.001 &&
							i === next &&
							!phone &&
							Math.min(index, next) >= 2 &&
							innerHeight >= 640)) &&
					visible,
			);
			el.style.setProperty(
				"--tilt",
				i === index ? (t - index) * 24 + "deg" : "0deg",
			);
		});
		doc.style.setProperty("--pass", String(t < 1 ? smooth(t / 0.42) : 0));
		if (engine && visible) {
			canvas.style.cssText =
				"width:" +
				size +
				"px;height:" +
				size +
				"px;transform:translate3d(" +
				(x - size / 2) +
				"px," +
				(y - size / 2) +
				"px,0)";
			if (bridge && t > 0 && t < 1)
				canvas.style.maskImage =
					"linear-gradient(to bottom, transparent, black 8%,black 92%,transparent)";
			if (bridge && t > 0 && t < 1)
				canvas.style.clipPath =
					"inset(0 0 0 " +
					Math.max(0, innerWidth * 0.502 - (x - size / 2)) +
					"px)";
			canvas.dataset.pose = t.toFixed(4);
			canvas.dataset.pivot = pivot.toFixed(3);
			try {
				engine.draw(
					size,
					Math.min(devicePixelRatio, dpr, phone ? 1.25 : 1.75),
					t,
					pivot,
					lifts,
					rx,
					ry,
					intro,
					phone,
					preview,
					now - scrollTime < 90 && t % 1 !== 0,
				);
				doc.dataset.gpu = "on";
			} catch {
				fallback();
			}
		} else canvas.style.width = "0";
		if (dt > 55 && visible && engine) slow++;
		else slow = Math.max(0, slow - 1);
		if (slow > 24) {
			if (cheap) {
				fallback();
				doc.dataset.slow = "true";
				path.removeAttribute("d");
				stop();
				return;
			} else {
				engine?.dispose();
				cheap = true;
				dpr = 0.85;
				try {
					engine = rig(canvas, true);
				} catch {
					fallback();
				}
			}
			slow = 0;
		}
		if (!visible || (!moving && intro === 1 && now - scrollTime > 90)) stop();
	}
	canvas.addEventListener(
		"webglcontextlost",
		(e) => {
			e.preventDefault();
			fallback();
			wake();
		},
		{ signal: events.signal },
	);
	addEventListener(
		"scroll",
		() => {
			scrollTime = performance.now();
			tx = ty = 0;
			wake();
		},
		options,
	);
	addEventListener("resize", wake, options);
	addEventListener("pageshow", wake, options);
	document.addEventListener("visibilitychange", wake, options);
	function reset() {
		tx = ty = 0;
		wake();
	}
	document.addEventListener("pointerleave", reset, options);
	addEventListener(
		"pointermove",
		(e) => {
			if (!fine.matches || performance.now() - scrollTime < 150 || scrollY > 20)
				return;
			tx = (e.clientY / innerHeight - 0.5) * 0.11;
			ty = (e.clientX / innerWidth - 0.5) * 0.11;
			wake();
		},
		options,
	);
	for (const button of document.querySelectorAll<HTMLElement>("[data-layer]")) {
		const select = () => {
			layer = Number(button.dataset.layer);
			wake();
		};
		const clear = () => {
			layer = -1;
			wake();
		};
		for (const event of ["focus", "pointerenter", "click"])
			button.addEventListener(event, select, options);
		button.addEventListener("blur", clear, options);
		button.addEventListener(
			"pointerleave",
			() => {
				if (document.activeElement !== button) clear();
			},
			options,
		);
	}
	const resize = new ResizeObserver(wake);
	for (const el of document.querySelectorAll("section,header,[data-art]"))
		resize.observe(el);
	const observer = new MutationObserver(wake);
	if (demo) observer.observe(demo, { attributes: true });
	const trigger = ScrollTrigger.create({
		trigger: "#work",
		start: "top bottom",
		end: "top 10%",
		onUpdate: (self) =>
			doc.style.setProperty(
				"--draw",
				String(smooth((self.progress - 0.36) / 0.42)),
			),
	});
	wake();
	return () => {
		stop();
		events.abort();
		observer.disconnect();
		resize.disconnect();
		trigger.kill();
		fallback();
		canvas.remove();
		wire.remove();
		slots.forEach((el) => {
			el.removeAttribute("data-live");
		});
	};
}
