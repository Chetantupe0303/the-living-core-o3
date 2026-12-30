import { useEffect } from "react";
import type { Flight } from "./flight";
import s from "./launch.module.css";
export function Launch({ flight }: { flight: Flight }) {
	function finish() {
		delete document.documentElement.dataset.ignite;
		flight.intro = false;
	}
	useEffect(() => {
		const html = document.documentElement;
		if (!html.dataset.ignite || scrollY > 5) {
			delete html.dataset.ignite;
			flight.intro = false;
			return;
		}
		flight.intro = true;
		const abort = new AbortController(),
			opt = { signal: abort.signal, passive: true };
		const timer = setTimeout(() => stop(), 3050);
		const stop = () => {
			flight.intro = false;
			delete html.dataset.ignite;
			abort.abort();
			clearTimeout(timer);
		};
		for (const name of ["wheel", "click", "touchmove", "keydown", "scroll"])
			window.addEventListener(name, stop, opt);
		return stop;
	}, [flight]);
	return (
		<div className={s.start}>
			<div className={s.mast} aria-hidden="true">
				<span>CT</span>
				<span>Personal portfolio</span>
			</div>
			<div className={s.radar} aria-hidden="true">
				<svg aria-hidden="true" viewBox="0 0 600 600" fill="none">
					<circle
						cx="300"
						cy="300"
						r="260"
						stroke="currentColor"
						strokeDasharray="1 10.345"
						strokeWidth="6"
					/>
					<circle
						cx="300"
						cy="300"
						r="246"
						stroke="#ffd9bc"
						strokeOpacity=".3"
					/>
					<circle
						cx="300"
						cy="300"
						r="279"
						stroke="#ff5914"
						strokeWidth="2"
						strokeDasharray="400 353 30 970"
					/>
					{Array.from({ length: 48 }, (_, i) => (
						<path
							d={"M300 55V" + (i % 4 === 0 ? 80 : 63)}
							stroke={i % 4 === 0 ? "#ff5a19" : "#c5c0b9"}
							key={i.toString()}
							transform={"rotate(" + i * 7.5 + " 300 300)"}
						/>
					))}
				</svg>
				<div className={s.eye} />
			</div>
			<div className={s.burst} aria-hidden="true" />
			<div className={s.title} aria-hidden="true">
				<b>LIVING</b>
				<b>CORE</b>
			</div>
			<div className={s.base}>
				<span>Chetan Tupe</span>
				<button type="button" onClick={finish}>
					Skip intro ↗
				</button>
			</div>
		</div>
	);
}
