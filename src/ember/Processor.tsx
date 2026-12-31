import { type CSSProperties, memo } from "react";
import s from "./launch.module.css";

const sides = [0, 90, 180, 270];
const contacts = Array.from({ length: 25 }, (_, i) => i - 12);

// Route each group of pins as a parallel bus, with two 45 degree turns.
// Distances are in the same coordinate system as the processor package.
function trace(i: number) {
	const n = Math.abs(i),
		side = i < 0 ? -1 : 1;
	const start = i * 8;
	const elbow = 180 + (12 - n) * 6;
	const bend = (n * 12 + (n > 8 ? 60 : 0) + (n > 4 ? 32 : 0)) * side;
	const extent = Math.max(
		elbow + Math.abs(bend) + 142,
		430 + ((n * 43 + 7) % 8) * 38,
	);
	const end = start + bend;
	const last = end + side * (n % 3 === 0 && n !== 0 ? 14 : 0);
	return {
		d: `M${last} ${-extent} V${-extent + 60} L${end} ${-extent + 60 + Math.abs(end - last)} V${-elbow - Math.abs(bend)} L${start} ${-elbow} V-133`,
		last,
		extent,
	};
}

function Bus() {
	return (
		<g id="bus">
			{contacts.map((i) => {
				const { d, last, extent } = trace(i);
				return (
					<g key={i}>
						<path
							d={d}
							stroke={i % 4 === 0 ? "#815441" : "#575259"}
							strokeWidth={i % 4 === 0 ? 2.2 : 1.1}
							opacity=".66"
						/>
						<circle
							cx={last}
							cy={-extent}
							r="4"
							fill="#101015"
							stroke="#685044"
							strokeWidth="1.6"
						/>
						<path
							pathLength="1"
							d={d}
							className={s.line}
							strokeWidth={i % 4 === 0 ? 2.8 : 1.5}
						/>
						<path
							pathLength="1"
							d={d}
							className={s.head}
							strokeWidth={i % 4 === 0 ? 3 : 1.8}
						/>
						{i % 3 === 0 && (
							<circle
								cx={i * 8}
								cy={-182}
								r="2.5"
								fill="#fc8846"
								className={s.via}
							/>
						)}
					</g>
				);
			})}
			{[-1, 1].map((flip) => (
				<g key={flip} transform={`scale(${flip} 1)`}>
					{Array.from({ length: 6 }, (_, i) => (
						<g
							key={String(i)}
							transform={`translate(${150 + i * 11} ${-150 - i * 11})`}
						>
							<path
								d="M-42 -8L-15 -8L-8 -15V-45"
								stroke="#63534a"
								strokeWidth="1.3"
							/>
							<circle cx="-8" cy="-45" r="2.7" stroke="#8d776b" />
						</g>
					))}
					{Array.from({ length: 5 }, (_, i) => (
						<g key={String(i)} transform={`translate(${28 + i * 15} -224)`}>
							<rect
								width="8"
								height="19"
								rx="2"
								fill="#27262b"
								stroke="#030304"
							/>
							<path d="M0 2H8M0 16H8" stroke="#75685b" strokeWidth="3" />
						</g>
					))}
				</g>
			))}
		</g>
	);
}
// Independent pulses follow the actual pin routes. Keep these on a separate
// surface so the static board and its fade mask need no animated styles.
function Incoming() {
	return (
		<svg
			className={[s.routes, s.streams].join(" ")}
			viewBox="-700 -700 1400 1400"
			fill="none"
			aria-hidden="true"
		>
			{sides.map((angle, side) => (
				<g key={angle} transform={"rotate(" + angle + ")"}>
					{[-12, -8, -5, -1, 3, 7, 11].map((lane, index) => {
						const { d } = trace(lane + (side % 2));
						return (
							<g
								key={lane}
								style={
									{
										"--period":
											2.25 + ((side * 3 + index * 5) % 8) * 0.17 + "s",
										"--phase": -0.47 * index - side * 0.82 + "s",
									} as CSSProperties
								}
							>
								<path
									d={d}
									pathLength="100"
									stroke="#ff490a"
									strokeWidth="7"
									strokeOpacity=".17"
								/>
								<path
									d={d}
									pathLength="100"
									stroke="#ff6a25"
									strokeWidth="2.4"
								/>
								<path
									d={d}
									pathLength="100"
									stroke="#fff3ce"
									strokeWidth="3.4"
								/>
							</g>
						);
					})}
				</g>
			))}
		</svg>
	);
}
function Pins() {
	return (
		<g id="pins">
			{contacts.map((i) => (
				<g key={i} transform={`translate(${i * 8} -151)`}>
					<rect
						x="-3.4"
						width="6.8"
						height="32"
						rx="2"
						fill="#08080a"
						stroke="#51443c"
					/>
					<rect
						x="-2.25"
						y="1.5"
						width="4.5"
						height="31"
						rx="1.1"
						fill="url(#copper)"
					/>
					<path
						d="M0 0V9"
						stroke="#ffd3a4"
						strokeWidth="2.7"
						className={s.contact}
					/>
				</g>
			))}
		</g>
	);
}
export const Processor = memo(function Processor() {
	return (
		<div className={s.board} aria-hidden="true">
			<svg
				className={s.routes}
				viewBox="-700 -700 1400 1400"
				fill="none"
				aria-hidden="true"
			>
				<defs>
					<Bus />
					<radialGradient id="edgeFall">
						<stop offset=".13" stopColor="white" />
						<stop offset=".56" stopColor="#aaa" />
						<stop offset="1" stopColor="black" />
					</radialGradient>
					<mask id="fadeBoard">
						<rect
							x="-700"
							y="-700"
							width="1400"
							height="1400"
							fill="url(#edgeFall)"
						/>
					</mask>
					<pattern
						id="matrix"
						width="22"
						height="22"
						patternUnits="userSpaceOnUse"
					>
						<circle cx="11" cy="11" r="1" fill="#d9b19e" opacity=".26" />
					</pattern>
				</defs>
				<g mask="url(#fadeBoard)">
					<rect
						x="-700"
						y="-700"
						width="1400"
						height="1400"
						fill="url(#matrix)"
					/>
					{sides.map((angle) => (
						<use key={angle} href="#bus" transform={`rotate(${angle})`} />
					))}
				</g>
			</svg>
			<Incoming />
			<svg className={s.package} viewBox="-180 -180 360 360" aria-hidden="true">
				<defs>
					<linearGradient id="copper" x1="0" y1="0" x2="0" y2="1">
						<stop stopColor="#57321d" />
						<stop offset=".14" stopColor="#ffcb94" />
						<stop offset=".23" stopColor="#81401e" />
						<stop offset=".47" stopColor="#f37c36" />
						<stop offset=".66" stopColor="#311c17" />
						<stop offset=".9" stopColor="#ffba7d" />
					</linearGradient>
					<linearGradient id="rim" x2="1" y2=".87">
						<stop stopColor="#fee2c6" />
						<stop offset=".13" stopColor="#725c50" />
						<stop offset=".31" stopColor="#f8ac78" />
						<stop offset=".47" stopColor="#381d11" />
						<stop offset=".77" stopColor="#ff7e3d" />
						<stop offset="1" stopColor="#fff2c4" />
					</linearGradient>
					<linearGradient id="die" x2=".52" y2="1">
						<stop stopColor="#45474b" />
						<stop offset=".23" stopColor="#25272a" />
						<stop offset=".66" stopColor="#111215" />
						<stop offset="1" stopColor="#201a19" />
					</linearGradient>
					<linearGradient id="platinum" x2=".24" y2="1">
						<stop stopColor="white" />
						<stop offset=".42" stopColor="#d6d7d7" />
						<stop offset=".77" stopColor="#87898c" />
						<stop offset="1" stopColor="#d6bca8" />
					</linearGradient>
					<pattern
						id="silicon"
						width="3.3"
						height="3.3"
						patternUnits="userSpaceOnUse"
					>
						<path
							d="M0 1H3.3"
							stroke="#fff"
							strokeOpacity=".042"
							strokeWidth=".65"
						/>
					</pattern>
					<Pins />
				</defs>
				{sides.map((angle) => (
					<use key={angle} href="#pins" transform={`rotate(${angle})`} />
				))}
				<rect
					x="-129"
					y="-129"
					width="258"
					height="258"
					rx="15"
					fill="#08090a"
					stroke="#49413f"
					strokeWidth="2"
				/>
				<rect
					x="-122"
					y="-122"
					width="244"
					height="244"
					rx="11"
					fill="#141417"
					stroke="#352d29"
					strokeWidth="3"
				/>
				{sides.map((angle) => (
					<g key={angle} transform={`rotate(${angle})`}>
						<circle
							cx="-111"
							cy="-111"
							r="5.4"
							stroke="url(#rim)"
							fill="#060607"
						/>
						<path d="M-96 -111H96" stroke="#070708" strokeWidth="10" />
						<path
							d="M-91 -111H91"
							stroke="#bc612d"
							strokeWidth="6"
							strokeDasharray="2 4"
						/>
						<path
							d="M-91 -113H91"
							stroke="#ffc491"
							strokeWidth="1.3"
							strokeDasharray="2 4"
						/>
					</g>
				))}
				<rect
					x="-103"
					y="-103"
					width="206"
					height="206"
					rx="10"
					fill="#0e0e10"
					stroke="url(#rim)"
					strokeWidth="2.5"
				/>
				<rect
					x="-99"
					y="-99"
					width="198"
					height="198"
					rx="8.3"
					fill="url(#die)"
					stroke="#9c6850"
					strokeWidth=".8"
				/>
				<rect
					x="-98"
					y="-98"
					width="196"
					height="196"
					rx="8"
					fill="url(#silicon)"
				/>
				<path d="M-84 -70V-84H-70Z" fill="#ff6d2b" />
				<g fill="url(#platinum)" transform="translate(-54 -42) scale(1.36)">
					<path d="M44 3H25C13 3 3 13 3 25s9 20 21 20h9l7-10H25c-6 0-11-4-11-10s5-12 12-12h11zM48 3h29l-7 10H58L46 45H35l12-32h-6z" />
				</g>
				<text
					x="0"
					y="49"
					textAnchor="middle"
					fill="#d2cbc7"
					fontSize="12"
					fontFamily="Plex, monospace"
					letterSpacing="2"
				>
					CT-03
				</text>
				<g className={s.status}>
					<circle cx="79" cy="-78" r="3" fill="#ff783a" />
				</g>
				<rect
					x="-103"
					y="-103"
					width="206"
					height="206"
					rx="10"
					stroke="#ff7928"
					strokeWidth="2.3"
					fill="none"
					className={s.outline}
				/>
			</svg>
		</div>
	);
});
