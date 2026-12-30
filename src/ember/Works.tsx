import {
	useCallback,
	useEffect,
	useRef,
	useState,
	type CSSProperties,
} from "react";
import data from "../generated.json";
import type { Entry } from "../content";
import s from "./story.module.css";
import { Cover } from "./Covers";

type Work = Omit<Entry, "published">;
const records: Work[] = data.items;
export const projects = records.filter(
	(x) => x.category !== "Achievement" && x.summary,
);
const other = records.filter((x) => x.category !== "Achievement" && !x.summary);
const pad = (x: number) => String(x).padStart(2, "0");

function Screen({ item, index }: { item: Work; index: number }) {
	const modal = useRef<HTMLDialogElement>(null);
	const trigger = useRef<HTMLButtonElement>(null);
	const [photo, select] = useState(0);
	const photos = item.images ?? [];
	const image = photos[photo];
	const info = (
		<>
			<p>{item.contribution}</p>
			<small>{item.technologies?.join(" · ")}</small>
			<div className={s.links}>
				{item.links?.map((link) => (
					<a key={link.url} href={link.url}>
						{link.label} ↗
					</a>
				))}
				{item.certificate && (
					<a href={item.certificate}>View certificate (PDF)</a>
				)}
			</div>
		</>
	);
	return (
		<>
			<article
				data-screen={index}
				className={s.card}
				style={{ "--pos": index } as CSSProperties}
			>
				<button
					type="button"
					ref={trigger}
					aria-haspopup="dialog"
					onClick={() => {
						if (modal.current) {
							// A touch-triggered click may leave focus on the previous control.
							trigger.current?.focus({ preventScroll: true });
							modal.current.showModal();
							modal.current.scrollTop = 0;
						}
					}}
				>
					<div className={s.glass} data-poster="">
						<Cover id={item.slug} />
						<span className={s.openIcon} aria-hidden="true">
							↗
						</span>
					</div>
					<div className={s.caption}>
						<span className={s.micro}>
							{pad(index + 1)} &nbsp;/&nbsp; {item.category}
						</span>
						<h3>{item.title}</h3>
						<span>{item.summary}</span>
					</div>
				</button>
				<noscript>
					<h3>{item.title}</h3>
					<p>{item.summary}</p>
					{info}
				</noscript>
			</article>
			<dialog
				ref={modal}
				className={s.modal}
				data-lenis-prevent=""
				aria-label={item.title}
				onClose={() => trigger.current?.focus({ preventScroll: true })}
			>
				<button
					type="button"
					className={s.close}
					onClick={() => modal.current?.close()}
					aria-label="Close project"
				>
					×
				</button>
				<div className={s.artwork}>
					<Cover id={item.slug} />
				</div>
				<section>
					<div className={s.micro}>{item.category}</div>
					<h2>{item.title}</h2>
					<p className={s.line}>{item.summary}</p>
					{info}
					{image && (
						<figure>
							<img src={image.file} alt={image.alt} />
							<figcaption>{image.caption}</figcaption>
							{photos.length > 1 && (
								<div className={s.links}>
									<button
										type="button"
										onClick={() =>
											select((photo + photos.length - 1) % photos.length)
										}
									>
										Previous
									</button>
									<button
										type="button"
										onClick={() => select((photo + 1) % photos.length)}
									>
										Next
									</button>
								</div>
							)}
						</figure>
					)}
				</section>
			</dialog>
		</>
	);
}
export function Works() {
	const gallery = useRef<HTMLDivElement>(null);
	const move = useCallback((dir: number) => {
		const track = gallery.current;
		if (!track) return;
		const i = Number(track.dataset.active ?? 0);
		const next = Math.max(0, Math.min(projects.length - 1, i + dir));
		const y =
			track.offsetTop +
			((track.offsetHeight -
				(track.firstElementChild?.clientHeight ?? innerHeight)) *
				(next + 0.5)) /
				projects.length;
		window.dispatchEvent(new CustomEvent("orbit-select", { detail: y }));
	}, []);
	useEffect(() => {
		const track = gallery.current;
		if (!track) return;
		// Following a swipe, mobile browsers can consume the next generated click
		// to stop a fling. Resolve deliberate taps once, on release, within the reel.
		let start: Touch | null = null;
		const down = (event: TouchEvent) => {
			start =
				event.touches.length === 1 &&
				!(event.target as Element).closest("dialog")
					? event.touches[0]
					: null;
		};
		const up = (event: TouchEvent) => {
			const first = start;
			start = null;
			if (!first || document.documentElement.dataset.motion !== "on") return;
			const t = event.changedTouches[0];
			const dx = t.clientX - first.clientX,
				dy = t.clientY - first.clientY;
			const target = event.target as Element;
			if (
				Math.abs(dx) > 52 &&
				Math.abs(dx) > 1.8 * Math.abs(dy) &&
				target.closest("[data-screen]")
			) {
				if (event.cancelable) event.preventDefault();
				move(dx < 0 ? 1 : -1);
				return;
			}
			const button = target.closest("button");
			if (
				button &&
				event.cancelable &&
				Math.hypot(dx, dy) < 10 &&
				button.contains(document.elementFromPoint(t.clientX, t.clientY))
			) {
				event.preventDefault();
				button.click();
			}
		};
		track.addEventListener("touchstart", down, { passive: true });
		track.addEventListener("touchend", up, { passive: false });
		return () => {
			track.removeEventListener("touchstart", down);
			track.removeEventListener("touchend", up);
		};
	}, [move]);
	return (
		<div
			className={s.reel}
			ref={gallery}
			id="work"
			data-scene="work"
			data-count={projects.length}
			style={{ "--length": projects.length } as CSSProperties}
		>
			<section className={s.gallery} aria-labelledby="gallery-title">
				<h2 id="gallery-title" className={s.micro}>
					Selected projects
				</h2>
				<div className={s.orbit}>
					{projects.map((item, i) => (
						<Screen key={item.slug} item={item} index={i} />
					))}
				</div>
				<div className={s.controls} data-controls="">
					<button
						type="button"
						aria-label="Previous project"
						onClick={() => move(-1)}
					>
						←
					</button>
					<span aria-live="polite" className={s.micro}>
						<b data-current="">01</b> / {pad(projects.length)}
					</span>
					<button
						type="button"
						aria-label="Next project"
						onClick={() => move(1)}
					>
						→
					</button>
				</div>
			</section>
		</div>
	);
}
export function Credits() {
	return (
		<div className={s.credits}>
			{other.map((x) => (
				<span key={x.slug}>
					{x.title} <em>· {x.category}</em>
				</span>
			))}
			<a href={data.profile.links.GitHub}>All repositories ↗</a>
		</div>
	);
}
