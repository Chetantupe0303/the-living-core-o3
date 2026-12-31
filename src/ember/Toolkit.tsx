import { useEffect, useState, type CSSProperties } from "react";
import s from "./toolkit.module.css";
import t from "./story.module.css";

type Group = { label: string; tools: string };
const marks = [
	"M-22 -24L-54 0L-22 24M22 -24L54 0L22 24M12 -37L-12 37",
	"M-40 -22a40 15 0 1 0 80 0a40 15 0 1 0-80 0M-40 -22V22a40 15 0 0 0 80 0V-22M-40 0a40 15 0 0 0 80 0",
	"M-28 -23V22M-28 22C-27 -12 28 15 28 -21M-28 -23a11 11 0 1 0 0 -22a11 11 0 1 0 0 22M28 -21a11 11 0 1 0 0 -22a11 11 0 1 0 0 22M-28 22a11 11 0 1 0 0 22a11 11 0 1 0 0 -22",
];
const face =
	"M-227 -8L-19 -107Q0 -116 19 -107L227 -8Q244 0 227 8L19 107Q0 116 -19 107L-227 8Q-244 0 -227 -8Z";
const lip =
	"M-235.5 0V17Q-235.5 22 -227 26L-19 125Q0 134 19 125L227 26Q235.5 22 235.5 17V0L0 109Z";
const rim = "M-235 0Q-235 4 -227 8L-19 107Q0 116 19 107L227 8Q235 4 235 0";
const traces =
	"M-26 -72V-91L-58 -123V-144M-15 -72V-101L-33 -119V-142M-4 -72V-147M9 -72V-124L27 -142M22 -72V-98L68 -144M35 -72V-90L90 -145H131M47 -72V-83L90 -126H116L131 -111V-88";
function Hardware() {
	return (
		<defs>
			<linearGradient id="plate-edge">
				<stop stopColor="#888991" />
				<stop offset=".028" stopColor="#202127" />
				<stop offset=".42" stopColor="#454953" />
				<stop offset=".49" stopColor="#99999e" />
				<stop offset=".52" stopColor="#373942" />
				<stop offset=".87" stopColor="#121316" />
				<stop offset=".975" stopColor="#4f5159" />
				<stop offset="1" stopColor="#9b9793" />
			</linearGradient>
			<linearGradient id="plate-top" x1="0" y1=".15" x2=".9" y2=".88">
				<stop stopColor="#626674" />
				<stop offset=".2" stopColor="#282934" />
				<stop offset=".48" stopColor="#111218" />
				<stop offset=".79" stopColor="#33343a" />
				<stop offset="1" stopColor="#121218" />
			</linearGradient>
			<linearGradient id="plate-heat" x2=".75" y2="1">
				<stop stopColor="#ffbb83" />
				<stop offset=".19" stopColor="#ca4d19" />
				<stop offset=".48" stopColor="#3b140a" />
				<stop offset=".78" stopColor="#822a0b" />
				<stop offset="1" stopColor="#ff792b" />
			</linearGradient>
			<linearGradient id="light-strip">
				<stop stopColor="#ff4514" />
				<stop offset=".22" stopColor="#fff4c3" />
				<stop offset=".6" stopColor="#ff6a1d" />
				<stop offset=".88" stopColor="#ffe9bb" />
				<stop offset="1" stopColor="#fe550b" />
			</linearGradient>
			<pattern
				id="plate-grid"
				width="14"
				height="14"
				patternUnits="userSpaceOnUse"
			>
				<circle r="1.1" cx="7" cy="7" fill="#fff" opacity=".35" />
			</pattern>
			<g id="plate-print" fill="none" stroke="currentColor">
				<path d={traces} strokeWidth="1.6" />
				{[-58, -33, -4, 27, 68, 131].map((x) => (
					<circle key={x} cx={x} cy="-144" r="3" fill="currentColor" />
				))}
				<circle cx="131" cy="-88" r="3.5" />
				<path d="M-151 0V-138Q-151 -151 -138 -151H0" />
				<circle cx="-128" cy="-128" r="9" strokeWidth="3" />
				<circle cx="-128" cy="-128" r="5" fill="#030407" />
				<path strokeWidth="8" strokeDasharray="3 5" d="M-52 -78H52" />
			</g>
			<g id="plate-pins">
				<path d="M-200 27L-66 91" stroke="#08090e" strokeWidth="8" />
				<path
					d="M-200 27L-66 91"
					stroke="#f4caa3"
					strokeWidth="6"
					strokeDasharray="2 5"
				/>
			</g>
		</defs>
	);
}
function Plate({ index, active }: { index: number; active: boolean }) {
	return (
		<g className={s.slot} style={{ "--level": index - 1 } as CSSProperties}>
			<g className={s.plate} data-lit={active || undefined}>
				<path
					d={lip}
					fill="url(#plate-edge)"
					stroke="#101014"
					strokeWidth="2"
				/>
				<path
					d={rim}
					transform="translate(0,12)"
					stroke="#09090d"
					strokeWidth="3"
				/>
				<use href="#plate-pins" />
				<use href="#plate-pins" transform="scale(-1 1)" />
				<path
					d={face}
					fill="url(#plate-top)"
					stroke="#858792"
					strokeWidth="1.8"
				/>
				<path
					className={s.current}
					d={face}
					fill="url(#plate-heat)"
					stroke="#ffb572"
					strokeWidth="2"
				/>
				<path d={face} fill="url(#plate-grid)" opacity=".48" />
				<path
					d={rim}
					transform="translate(0,4)"
					stroke="currentColor"
					strokeWidth="2"
				/>
				<path
					className={s.light}
					d={rim}
					transform="translate(0,4)"
					stroke="url(#light-strip)"
					strokeWidth="4"
				/>
				<g transform="scale(1 .475) rotate(45)">
					{[0, 90, 180, 270].map((n) => (
						<g key={n} transform={"rotate(" + n + ")"}>
							<use href="#plate-print" opacity=".52" />
							<path
								className={s.flow}
								d="M-4 -147V-72M-33 -142V-119L-15 -101V-72M131 -145H90L35 -90V-72"
								stroke="#fff4db"
								strokeWidth="3"
							/>
						</g>
					))}
					<rect
						x="-70"
						y="-70"
						width="140"
						height="140"
						rx="14"
						fill="#080a0e"
						stroke="currentColor"
						strokeWidth="2"
					/>
					<rect
						x="-65"
						y="-65"
						width="130"
						height="130"
						rx="13"
						fill="url(#plate-top)"
						stroke="#07080b"
						strokeWidth="5"
					/>
					<rect
						className={s.current}
						x="-65"
						y="-65"
						width="130"
						height="130"
						rx="13"
						fill="url(#plate-heat)"
					/>
				</g>
				<path
					transform="scale(1 .67)"
					className={s.glyph}
					d={marks[index]}
					stroke="currentColor"
					strokeWidth="8"
					strokeLinejoin="round"
					strokeLinecap="round"
				/>
			</g>
		</g>
	);
}

export function Toolkit({ groups }: { groups: Group[] }) {
	const [highlight, select] = useState(0);
	useEffect(() => {
		function sync(e: Event) {
			select((e as CustomEvent<number>).detail);
		}
		window.addEventListener("tool-highlight", sync);
		return () => window.removeEventListener("tool-highlight", sync);
	}, []);
	function activate(index: number) {
		if (document.documentElement.dataset.motion === "on") {
			window.dispatchEvent(new CustomEvent("tool-select", { detail: index }));
		} else select(index);
	}
	return (
		<section className={s.tools} aria-labelledby="toolkit-title">
			<div className={s.heading}>
				<div className={t.micro}>My toolkit</div>
				<h2 id="toolkit-title">
					What I <br />
					build with<span>.</span>
				</h2>
			</div>
			<div className={s.visual} aria-hidden="true">
				<svg viewBox="-285 -302 570 604" fill="none" aria-hidden="true">
					<Hardware />
					<g
						className={s.guides}
						stroke="#ffc8a1"
						strokeDasharray="2 7"
						strokeWidth="1.2"
					>
						<path d="M-200 -195V196M200 -195V196M0 -278V270" />
						<path opacity=".42" d={face} transform="translate(0,182)" />
					</g>
					{[2, 1, 0].map((i) => (
						<g
							key={i}
							data-plate={i}
							onPointerUp={(event) => {
								if (event.isPrimary && event.button === 0) activate(i);
							}}
						>
							<Plate index={i} active={highlight === i} />
						</g>
					))}
				</svg>
			</div>
			<ol>
				{groups.map((group, index) => (
					<li key={group.label}>
						<button
							data-tool={index}
							type="button"
							aria-current={highlight === index ? "step" : undefined}
							onClick={() => activate(index)}
						>
							<b aria-hidden="true">0{index + 1}</b>
							<span>
								<strong>{group.label}</strong>
								<small>{group.tools}</small>
							</span>
							<svg
								width="24"
								height="24"
								viewBox="0 0 24 24"
								fill="none"
								stroke="currentColor"
								strokeWidth="1.5"
								aria-hidden="true"
							>
								<path d="M4 12H20M13 5L20 12L13 19" />
							</svg>
						</button>
					</li>
				))}
			</ol>
		</section>
	);
}
