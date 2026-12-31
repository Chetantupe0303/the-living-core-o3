import { useEffect, useRef } from "react";
import type { Flight } from "./flight";
import { Processor } from "./Processor";
import s from "./launch.module.css";
export function Launch({ flight }: { flight: Flight }) {
	const layer = useRef<HTMLDivElement>(null);

	useEffect(() => {
		const controller = new AbortController();
		const options = { passive: true, signal: controller.signal };
		window.addEventListener(
			"pointerup",
			(e) => {
				if (
					!document.documentElement.dataset.opening ||
					document.documentElement.dataset.motion !== "on" ||
					flight.cover < 0.5 ||
					(e.target as Element).closest("a,button") ||
					!e.isPrimary ||
					e.button !== 0
				)
					return;

				const ring = layer.current?.querySelector<HTMLElement>("[data-ripple]");
				if (ring) {
					ring.style.left = e.clientX + "px";
					ring.style.top = e.clientY + "px";
					for (const previous of ring.getAnimations()) previous.cancel();
					ring.animate(
						[
							{ transform: "scale(.04)", opacity: 0 },
							{ opacity: 0.86, offset: 0.1 },
							{ transform: "scale(1)", opacity: 0 },
						],
						{ duration: 950, easing: "cubic-bezier(.15,.5,.3,1)" },
					);
				}
				flight.rippleAt = performance.now() / 1000;
				flight.rippleX = (e.clientX / innerWidth) * 2 - 1;
				flight.rippleY = 1 - (e.clientY / innerHeight) * 2;
			},
			options,
		);

		return () => controller.abort();
	}, [flight]);
	return (
		<div ref={layer} className={s.layer} data-boot="">
			<div className={s.ripple} aria-hidden="true" data-ripple="" />
			<Processor />
			<div className={s.mast}>
				<span className={s.identity}>Chetan Tupe</span>
				<span className={s.kind}>Developer portfolio</span>
			</div>
			<div className={s.foot}>
				<div className={s.meter} aria-hidden="true">
					<span data-percent="">00</span>
					<small>%</small>
				</div>
				<div className={s.bar} aria-hidden="true">
					<i />
				</div>
				<div className={s.prompt}>
					<span data-instruction="">Scroll to power on</span>
					<svg
						viewBox="0 0 24 24"
						width="18"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.6"
						aria-hidden="true"
					>
						<path d="M12 2v19M4 13l8 8 8-8" />
					</svg>
				</div>
			</div>
			<div className={s.cover}>
				<div className={s.orbit} aria-hidden="true">
					<svg aria-hidden="true" viewBox="-500 -500 1000 1000" fill="none">
						<circle
							r="476"
							stroke="#ffad7a"
							strokeOpacity=".3"
							strokeDasharray="1 8"
							strokeWidth="5"
						/>
						<circle r="460" stroke="#ffd4b2" strokeOpacity=".23" />
						<circle
							r="460"
							stroke="#ff6820"
							strokeDasharray="95 1350"
							strokeWidth="2"
						/>
						<circle cx="460" r="6" fill="ivory" />
						<circle cx="-460" r="6" fill="#ff7135" />
					</svg>
				</div>
				<div className={s.type} aria-hidden="true">
					<span>
						<b>Living</b>
					</span>
					<span>
						<b>Core</b>
					</span>
				</div>

				<div className={s.interact} aria-hidden="true">
					<svg
						width="30"
						height="20"
						viewBox="0 0 30 20"
						fill="none"
						stroke="currentColor"
						strokeWidth="1.5"
						aria-hidden="true"
					>
						<path d="M0 10H8L11 5L15 18L19 2L22 10H30" />
					</svg>
					<span>Click</span>
					<span>Tap</span> to pulse
				</div>
				<div className={s.enter}>
					Scroll to enter <span>&#8595;</span>
				</div>
			</div>
		</div>
	);
}
