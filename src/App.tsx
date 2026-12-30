import { useState, useRef, useEffect } from "react";
import type { Entry } from "./content";
import generated from "./generated.json";
import s from "./style.module.css";
const p = generated.profile;
const records: Omit<Entry, "published">[] = generated.items;
const achievements = records.filter((x) => x.category === "Achievement");
const nav = ["Work", "Experience", "Club", "Contact"];
const { links, featured: f, demo: d } = p;
function RecordRow({ item: x }: { item: (typeof records)[number] }) {
	const [photo, set] = useState(0);
	const modal = useRef<HTMLDialogElement>(null);
	const images = x.images ?? [];
	const selected = images[photo];
	const title = (
		<>
			<strong>{x.title}</strong> <small>{x.category}</small>
		</>
	);
	if (
		!(
			x.summary ||
			x.contribution ||
			x.date ||
			x.technologies?.length ||
			x.links?.length ||
			images.length ||
			x.certificate
		)
	)
		return (
			<div id={x.slug} className={s.row}>
				{title}
			</div>
		);
	return (
		<details id={x.slug} open={x.slug === "trinetra"}>
			<summary>{title}</summary>
			{x.date && <time>{x.date}</time>}
			{x.summary && <p>{x.summary}</p>}
			{x.contribution && <p>{x.contribution}</p>}
			{x.slug === "trinetra" && (
				<p className={s.label}>Photo → Report → Status</p>
			)}
			{x.technologies?.join(" · ")}
			{x.links?.map((a) => (
				<a key={a.url} href={a.url}>
					{a.label} ↗
				</a>
			))}
			{x.certificate && <a href={x.certificate}>View certificate (PDF)</a>}
			{images.map((im, i) => (
				<button
					type="button"
					key={im.file}
					onClick={() => {
						set(i);
						modal.current?.showModal();
					}}
				>
					<img
						src={im.file}
						alt={im.alt}
						width="104"
						height="78"
						style={{ objectFit: "cover" }}
						loading="lazy"
					/>
				</button>
			))}
			{selected && (
				<dialog aria-label={x.title} ref={modal}>
					<button type="button" onClick={() => modal.current?.close()}>
						Close ×
					</button>
					<img src={selected.file} alt={selected.alt} />
					{selected.caption}
					{images.length > 1 && (
						<div>
							<button
								type="button"
								onClick={() => set((photo + images.length - 1) % images.length)}
							>
								Previous
							</button>{" "}
							<button
								type="button"
								onClick={() => set((photo + 1) % images.length)}
							>
								Next
							</button>
						</div>
					)}
				</dialog>
			)}
		</details>
	);
}
function Art({ i }: { i: number }) {
	return (
		<div className={s.art} data-art={i}>
			<img src={"/" + i + ".svg"} alt="" />
		</div>
	);
}
function Demo() {
	const [step, set] = useState(0);
	return (
		<div className={s.demo} data-step={step}>
			<small>Interactive explanation · local simulation</small>
			<div className={s.tools}>
				{["Review", "Switch", "Preview next request", "Reset"].map((t, i) => (
					<button
						type="button"
						key={t}
						aria-pressed={i < 3 ? step === i : undefined}
						onClick={() => set(i % 3)}
					>
						{t}
					</button>
				))}
			</div>
			<div aria-live="polite">
				<b>
					{d.folder} · {f.tools[step ? 1 : 0]}
				</b>{" "}
				<small>2 exchanges</small>
				{d.notes.map((n) => (
					<div key={n}>﹘ {n}</div>
				))}
				{step === 2 && <strong>↳ {d.request}</strong>}
				<p>{d.steps[step]}</p>
			</div>
			<noscript>
				<ol>
					{d.steps.map((line, i) => (
						<li key={line}>
							{["Review", "Switch to Copilot", "Preview · " + d.request][i]} —{" "}
							{line}
						</li>
					))}
				</ol>
			</noscript>
		</div>
	);
}
function App() {
	const [menu, toggle] = useState(false);
	const [motion, change] = useState(false);
	const trigger = useRef<HTMLButtonElement>(null);
	useEffect(() => {
		const pref = matchMedia("(prefers-reduced-motion: reduce)");
		function sync() {
			let on = !pref.matches;
			try {
				on = on && localStorage.getItem("motion") !== "off";
			} catch {}
			change(on);
		}
		sync();
		pref.addEventListener("change", sync);
		function close(e: KeyboardEvent) {
			if (
				e.key === "Escape" &&
				trigger.current?.getAttribute("aria-expanded") === "true"
			) {
				toggle(false);
				trigger.current.focus();
			}
		}
		function active() {
			const ids = ["home", ...nav.map((x) => x.toLowerCase())];
			const id = ids
				.filter(
					(id) =>
						(document.getElementById(id)?.getBoundingClientRect().top ??
							Infinity) <
						innerHeight * 0.42,
				)
				.pop();
			document.documentElement.dataset.scene = id;
			for (const a of document.querySelectorAll("nav a"))
				if (a.getAttribute("href") === "#" + id)
					a.setAttribute("aria-current", "location");
				else a.removeAttribute("aria-current");
		}
		active();
		addEventListener("scroll", active, { passive: true });
		addEventListener("keydown", close);
		return () => {
			pref.removeEventListener("change", sync);
			removeEventListener("keydown", close);
			removeEventListener("scroll", active);
		};
	}, []);
	useEffect(() => {
		document.documentElement.dataset.motion = motion ? "on" : "off";
		if (!motion) return;
		let active = true;
		let cleanup: (() => void) | undefined;
		const id = requestAnimationFrame(() =>
			import("./motion")
				.then((m) => {
					if (active) cleanup = m.start();
				})
				.catch(() => {}),
		);
		return () => {
			active = false;
			cancelAnimationFrame(id);
			cleanup?.();
		};
	}, [motion]);
	return (
		<>
			<a className={s.skip} href="#main">
				Skip to content
			</a>
			<header>
				<a
					href={String("#home")}
					aria-label="Chetan Tupe home"
					onClick={() => toggle(false)}
				>
					<svg
						width="54"
						height="38"
						viewBox="0 0 54 38"
						fill="none"
						stroke="currentColor"
						strokeWidth="6"
						aria-hidden="true"
					>
						<path d="M26 5H18a14 14 0 1 0 9 25" />
						<path d="M21 5H51M36 5V36" />
					</svg>
					<i />
				</a>
				<button
					className={s.motion}
					type="button"
					aria-pressed={motion}
					onClick={() => {
						try {
							localStorage.setItem("motion", motion ? "off" : "on");
						} catch {}
						change(!motion);
					}}
				>
					Motion <span />
				</button>
				<button
					className={s.menu}
					ref={trigger}
					type="button"
					aria-expanded={menu}
					aria-controls="links"
					onClick={() => toggle(!menu)}
				>
					{menu ? "Close −" : "Menu +"}
				</button>
				<nav id="links" data-open={menu}>
					{nav.map((t) => (
						<a
							key={t}
							href={"#" + t.toLowerCase()}
							onClick={() => toggle(false)}
						>
							{t}
						</a>
					))}
				</nav>
			</header>
			<main id="main">
				<section id="home">
					<div className={s.spread}>
						<div className={s.intro}>
							<small>
								<i /> {p.location}
							</small>
							<h1>
								{p.name.split(" ").map((n) => (
									<span key={n}>
										<b>{n}</b>
									</span>
								))}
							</h1>
							<p>{p.role}</p>
							<div>
								{p.study}
								<br />
								{p.objective}
							</div>
							<div className={s.actions}>
								<a className={s.cta} href="#work">
									Explore CtxBee <em>↓</em>
								</a>
								<a href={links.LinkedIn}>LinkedIn ↗</a>
							</div>
						</div>
						<Art i={0} />
					</div>
					<footer>
						<small>
							<b>01</b> / 05
						</small>
						<span /> <small>Scroll to unfold ↓</small>
						<small>Fig. 01 &nbsp; / &nbsp; The Living Core</small>
					</footer>
				</section>
				<section id="work">
					<div className={s.spread}>
						<article>
							<small>01 — {f.category}</small>
							<h2>{f.title}</h2>
							<h3>{f.line}</h3>
							<p>{f.description}</p>
							<p>{f.tools.join(" · ")}</p>
							<a className={s.cta} href={f.url}>
								Visit CtxBee <em>↗</em>
							</a>{" "}
							<small style={{ display: "inline-block" }}>{f.status}</small>
						</article>
						<aside>
							<Art i={1} />
							<Demo />
						</aside>
					</div>
					<div className={s.list}>
						<small>02 / Additional work</small>
						{records
							.filter((x) => x.category !== "Achievement")
							.map((x) => (
								<RecordRow key={x.slug} item={x} />
							))}
						<a href={links.GitHub}>Explore GitHub ↗</a>
					</div>
				</section>
				<section id="experience" className={s.spread}>
					<article>
						<small>03 / Experience</small>
						<h2>{p.internship}</h2>
						<h3>{p.duration}</h3>
						<p>{p.experience}</p>
						<p>REST APIs · {p.skills.slice(0, 5).join(" · ")}</p>
						<p>{p.degree}</p>
					</article>
					<aside>
						<Art i={2} />
						<div className={s.layers}>
							{p.layers.map((l, i) => (
								<button
									type="button"
									data-layer={i}
									onClick={(e) => e.currentTarget.focus()}
									key={l}
								>
									{l}
								</button>
							))}
						</div>
					</aside>
				</section>
				<section id="club" className={s.spread}>
					<Art i={3} />
					<article>
						<small>04 / Leadership</small>
						<h2>{p.lead}</h2>
						<p>
							I’m {p.position} of {p.club}.
						</p>
						{achievements.length > 0 && (
							<>
								<h3>Achievements</h3>
								{achievements.map((x) => (
									<RecordRow key={x.slug} item={x} />
								))}
							</>
						)}
						<p>{p.hobby}</p>
					</article>
				</section>
				<section id="contact">
					<div className={s.spread}>
						<article>
							<small>05 / Contact</small>
							<h2>{p.contact}</h2>
							<a
								className={s.wave}
								href={links.LinkedIn}
								aria-label={p.invitation}
							>
								{Array.from(p.invitation).map((l, i) => (
									<span
										aria-hidden="true"
										key={String(i) + l}
										style={{ animationDelay: i * 20 + "ms" }}
									>
										{l}
									</span>
								))}
							</a>
							<div className={s.actions}>
								<a href={links.GitHub}>GitHub ↗</a>
								<a href={links.LeetCode}>LeetCode ↗</a>
								{generated.resume && (
									<a href={generated.resume}>Résumé (PDF)</a>
								)}
							</div>
						</article>
						<Art i={4} />
					</div>
					<footer>
						<small>
							{p.name} · {p.location}
						</small>
						<a href="#home">Back to top ↑</a>
					</footer>
				</section>
			</main>
		</>
	);
}
export default App;
