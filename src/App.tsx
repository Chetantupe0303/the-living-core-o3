import { lazy, Suspense, useEffect, useRef, useState } from "react";
import data from "./generated.json";
import s from "./ember/scene.module.css";
import { makeFlight } from "./ember/flight";

import t from "./ember/story.module.css";
import { Works, Credits } from "./ember/Works";
import { Launch } from "./ember/Launch";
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

const links = ["About", "Tools", "Work"];
function App() {
	const [on, setOn] = useState(false);
	const [ready, show] = useState(false);
	const [lost, fail] = useState(false);
	const [active, focus] = useState("home");
	const flight = useRef(makeFlight());
	const [first, last] = p.name.split(" ");
	const restore = useRef<string | null>(null);
	const enabled = on && !lost;
	useEffect(() => {
		const root = document.documentElement;
		const reduce = matchMedia("(prefers-reduced-motion: reduce)");
		const sync = () => {
			let allow = !reduce.matches;
			try {
				allow = allow && localStorage.getItem("ember-motion") !== "off";
			} catch {}
			if (!allow) {
				delete root.dataset.ignite;
				root.dataset.motion = "off";
			}
			setOn(allow);
		};
		sync();
		reduce.addEventListener("change", sync);
		const panels = Array.from(
			document.querySelectorAll<HTMLElement>("[data-scene]"),
		);
		function update() {
			const panel = panels
				.filter((el) => el.getBoundingClientRect().top <= innerHeight * 0.48)
				.at(-1);
			focus(panel?.dataset.scene ?? "home");
		}
		update();
		addEventListener("scroll", update, { passive: true });
		addEventListener("resize", update);
		return () => {
			reduce.removeEventListener("change", sync);
			removeEventListener("scroll", update);
			removeEventListener("resize", update);
		};
	}, []);
	useEffect(() => {
		const root = document.documentElement;
		if (!enabled && !lost && root.dataset.motion === "on" && !restore.current)
			return;
		root.dataset.motion = enabled ? "on" : "off";
		if (restore.current) {
			const target = document.querySelector<HTMLElement>(
				'[data-scene="' + restore.current + '"]',
			);
			if (target)
				scrollTo(
					0,
					restore.current === "contact"
						? document.documentElement.scrollHeight
						: target.offsetTop,
				);
			restore.current = null;
		}
		if (!enabled) {
			show(false);
			delete root.dataset.ignite;
			return;
		}
		const state = flight.current;
		let alive = true,
			stop: (() => void) | undefined;
		import("./ember/scroll")
			.then((m) => {
				if (alive) stop = m.connect(state);
			})
			.catch(() => fail(true));
		return () => {
			alive = false;
			stop?.();
		};
	}, [enabled, lost]);
	function switchMotion() {
		restore.current = active;
		try {
			localStorage.setItem("ember-motion", on ? "off" : "on");
		} catch {}
		setOn(!on);
	}
	return (
		<>
			<a className={s.skip} href="#about">
				Skip to About
			</a>
			<Launch flight={flight.current} />
			<header className={s.head}>
				<a className={s.mark} aria-label={p.name + " home"} href="#home">
					<Mark />
				</a>
				<nav aria-label="Main">
					{links.map((label) => (
						<a
							href={"#" + label.toLowerCase()}
							key={label}
							aria-current={
								(active === "life"
									? "about"
									: ["index", "archive"].includes(active)
										? "work"
										: active) === label.toLowerCase()
									? "location"
									: undefined
							}
						>
							{label}
						</a>
					))}
				</nav>
				<a className={s.contact} href="#contact">
					Connect <Arrow down />
				</a>
			</header>
			<main>
				<div
					className={s.stage}
					data-ready={enabled && ready}
					data-failed={lost}
					aria-hidden="true"
				>
					<div className={s.haze} />
					<div className={s.poster} />
					{enabled && (
						<Suspense fallback={null}>
							<Scene
								flight={flight.current}
								ready={() => show(true)}
								failed={() => fail(true)}
							/>
						</Suspense>
					)}
				</div>
				<div id="home" className={t.track} data-scene="home">
					<section className={s.home} aria-label="Introduction">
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
				</div>
				<div className={t.track} id="about" data-scene="about">
					<section
						className={s.about}
						tabIndex={-1}
						aria-labelledby="about-title"
					>
						<div className={s.inner}>
							<h2 className={s.kicker} id="about-title">
								<i /> {p.location}
							</h2>
							<p className={s.statement}>
								I’m {first}, a computer science student at{" "}
								<strong>GECA.</strong>
							</p>
							<p className={s.detail}>{p.bio}</p>
						</div>
					</section>
				</div>
				<div className={t.track} id="life" data-scene="life">
					<section className={t.life}>
						<div className={t.copy}>
							<span className={t.micro}>Beyond the screen</span>
							<h2>
								Campus
								<br /> &amp; court<span>.</span>
							</h2>
							<p>
								I’m {p.position} of {p.club}. {p.hobby}
							</p>
						</div>
					</section>
				</div>
				<div className={t.track} id="tools" data-scene="tools">
					<section className={t.tools}>
						<div className={t.copy}>
							<div className={t.micro}>My toolkit</div>
							<h2>
								What I<br /> build with<span>.</span>
							</h2>
							<ol>
								{p.toolkit.map((group, i) => (
									<li key={group.label} data-tool={i}>
										<b>0{i + 1}</b>
										<div>
											<strong>{group.label}</strong>
											<small>{group.tools}</small>
										</div>
									</li>
								))}
							</ol>
						</div>
						<div className={t.tags} aria-hidden="true">
							{p.toolkit.map((g, i) => (
								<span key={g.label} data-tool={i}>
									0{i + 1} ── {g.label}
								</span>
							))}
						</div>
					</section>
				</div>
				<div className={t.track} id="index" data-scene="index">
					<section className={t.interlude}>
						<div>
							<div className={t.micro}>From my GitHub</div>
							<h2>
								Selected
								<br />
								<em>work.</em>
							</h2>
						</div>
					</section>
				</div>
				<Works />
				<div className={t.track} id="archive" data-scene="archive">
					<section className={t.archive}>
						<div className={t.copy}>
							<div className={t.micro}>More work</div>
							<h2>
								Beyond
								<br />
								the reel<span>.</span>
							</h2>
							<Credits />
						</div>
					</section>
				</div>
			</main>
			<div className={t.track} data-scene="contact">
				<div id="contact" className={t.target} />
				<footer className={t.end}>
					<div className={t.finalTitle}>
						<div className={t.micro}>Get in touch</div>
						<h2>
							Let’s{" "}
							<a href={p.links.LinkedIn}>
								talk<span>.</span>
								<Arrow />
							</a>
						</h2>
					</div>
					<div className={t.signature}>
						<div className={t.links}>
							{Object.entries(p.links).map(([name, url]) => (
								<a key={name} href={url}>
									{name} <Arrow />
								</a>
							))}
							{data.resume && <a href={data.resume}>Résumé ↗</a>}
						</div>
						<div className={t.sign}>
							<span>
								{p.name} &nbsp; / &nbsp; {p.location}
							</span>
							<a href="#home">Back to top ↑</a>
						</div>
					</div>
				</footer>
			</div>
			<div className={t.meter} data-meter="" aria-hidden="true" />
			<button
				type="button"
				className={s.motion}
				disabled={lost}
				aria-label={enabled ? "Motion on" : "Motion off"}
				aria-pressed={enabled}
				onClick={switchMotion}
			>
				<svg
					viewBox="0 0 30 22"
					width="30"
					height="22"
					aria-hidden="true"
					fill="none"
					stroke="currentColor"
					strokeWidth="1.7"
				>
					<path d="M1 11h4l4-8 6 16 5-13 4 5h5" />
				</svg>
				Motion {enabled ? "on" : "off"}
			</button>
		</>
	);
}
export default App;
