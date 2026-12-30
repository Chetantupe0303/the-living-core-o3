import { lazy, Suspense, useEffect, useRef, useState } from "react";
import data from "./generated.json";
import s from "./ember/scene.module.css";
import { makeFlight } from "./ember/flight";

const Scene = lazy(() => import("./ember/Core"));
const { profile: p } = data;
function Arrow({ down = false }: { down?: boolean }) {
	return (
		<svg
			viewBox="0 0 24 24"
			width="19"
			height="19"
			fill="none"
			stroke="currentColor"
			strokeWidth="1.6"
			aria-hidden="true"
		>
			<path d={down ? "M12 2v19M4 13l8 8 8-8" : "M5 19 19 5M5 5h14v14"} />
		</svg>
	);
}
function Mark() {
	return (
		<svg
			role="presentation"
			aria-hidden="true"
			viewBox="0 0 78 48"
			width="66"
			fill="currentColor"
		>
			<path d="M44 3H25C13 3 3 13 3 25s9 20 21 20h9l7-10H25c-6 0-11-4-11-10s5-12 12-12h11z" />
			<path d="M48 3h29l-7 10H58L46 45H35l12-32h-6z" />
		</svg>
	);
}
function App() {
	const [on, setOn] = useState(false);
	const [known, check] = useState(false);
	const [ready, show] = useState(false);
	const [about, setAbout] = useState(false);
	const [enabled, enable] = useState(false);
	const [lost, fail] = useState(false);
	const flight = useRef(makeFlight());
	const [first, last] = p.name.split(" ");
	useEffect(() => {
		const reduce = matchMedia("(prefers-reduced-motion: reduce)");
		function sync() {
			let mode = true;
			try {
				mode = localStorage.getItem("ember-motion") !== "off";
			} catch {}
			setOn(mode && !reduce.matches);
			check(true);
		}
		function update() {
			setAbout(
				window.scrollY >=
					(document.documentElement.scrollHeight - innerHeight) * 0.49,
			);
		}
		update();
		sync();
		reduce.addEventListener("change", sync);
		addEventListener("scroll", update, { passive: true });
		addEventListener("resize", update);
		const frame = requestAnimationFrame(() => {
			const c = document.createElement("canvas");
			try {
				const gl = c.getContext("webgl2");
				if (gl) {
					gl.getExtension("WEBGL_lose_context")?.loseContext();
					enable(true);
				} else fail(true);
			} catch {
				fail(true);
			}
		});
		return () => {
			cancelAnimationFrame(frame);
			removeEventListener("scroll", update);
			removeEventListener("resize", update);
			reduce.removeEventListener("change", sync);
		};
	}, []);
	useEffect(() => {
		if (!known) return;
		const root = document.documentElement;
		root.dataset.motion = on && !lost ? "on" : "off";
		if (!on || lost) {
			show(false);
			return;
		}
		const state = flight.current;
		let alive = true,
			stop: (() => void) | undefined;
		import("./ember/scroll").then((m) => {
			if (alive) stop = m.connect(state);
		});
		return () => {
			alive = false;
			stop?.();
		};
	}, [known, on, lost]);
	const motion = on && enabled && !lost;
	return (
		<>
			<a className={s.skip} href="#about">
				Skip to About
			</a>
			<header className={s.head}>
				<a className={s.mark} aria-label="Chetan Tupe home" href="#home">
					<Mark />
				</a>
				<nav aria-label="Main">
					<a href="#home" aria-current={!about ? "location" : undefined}>
						Home
					</a>
					<a href="#about" aria-current={about ? "location" : undefined}>
						About
					</a>
					<a href={p.featured.url}>
						{p.featured.title} <Arrow />
					</a>
				</nav>
				<a
					className={s.contact}
					href={p.links.LinkedIn}
					aria-label="Let’s talk on LinkedIn"
				>
					Let’s talk <Arrow />
				</a>
			</header>
			<main>
				<div
					className={s.stage}
					data-ready={motion && ready}
					data-failed={lost}
					data-inside={about}
					aria-hidden="true"
				>
					<div className={s.haze} />
					<div className={s.poster} />
					{motion && (
						<Suspense fallback={null}>
							<Scene
								flight={flight.current}
								ready={() => show(true)}
								failed={() => fail(true)}
							/>
						</Suspense>
					)}
				</div>
				<section className={s.home} id="home" aria-label="Introduction">
					<div className={s.bio}>
						<div className={s.kicker}>
							<i /> Full-stack developer
						</div>
						<h1 aria-label={p.name}>
							<span>
								<b>
									{first.slice(0, 3)}
									<span className={s.space}>{first.slice(3)}</span>
								</b>
							</span>{" "}
							<span>
								<b>
									{last.slice(0, 1)}
									<span className={s.space}>{last.slice(1)}</span>
									<em>.</em>
								</b>
							</span>
						</h1>
						<p>{p.role}</p>
					</div>
					<a className={s.cue} href="#about">
						<span>
							<Arrow down />
						</span>
						Scroll to explore
					</a>
				</section>
				<section
					id="about"
					className={s.about}
					tabIndex={-1}
					aria-labelledby="about-title"
				>
					<div className={s.inner}>
						<h2 className={s.kicker} id="about-title">
							<i /> About me
						</h2>
						<p className={s.statement}>
							I’m {first}, a computer science student at <strong>GECA.</strong>
						</p>
						<p className={s.detail}>
							I built <a href={p.featured.url}>CtxBee</a> to help developers
							switch tools without losing their conversations. I expect to
							graduate in 2028 and I’m looking for a software engineering
							internship.
						</p>
						<div className={s.actions}>
							<a href={p.links.GitHub}>
								GitHub <Arrow />
							</a>
							<a href={p.links.LeetCode}>
								LeetCode <Arrow />
							</a>
						</div>
					</div>
					<a className={s.cue} href="#home">
						<span>
							<Arrow down />
						</span>
						Back to top
					</a>
				</section>
			</main>
			<button
				type="button"
				className={s.motion}
				disabled={lost}
				aria-label={on && !lost ? "Motion on" : "Motion off"}
				aria-pressed={on && !lost}
				onClick={() => {
					try {
						localStorage.setItem("ember-motion", on ? "off" : "on");
					} catch {}
					if (about)
						requestAnimationFrame(() => {
							window.scrollTo(0, document.documentElement.scrollHeight);
						});
					setOn(!on);
				}}
			>
				<svg
					viewBox="0 0 30 22"
					width="30"
					height="22"
					aria-hidden="true"
					stroke="currentColor"
					strokeWidth="1.7"
				>
					<path d="M1 11h4l4-8 6 16 5-13 4 5h5" />
				</svg>
				Motion {on && !lost ? "on" : "off"}
			</button>
		</>
	);
}
export default App;
