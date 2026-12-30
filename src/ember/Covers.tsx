import { useId } from "react";
import s from "./story.module.css";
const series = (n: number) => Array.from({ length: n }, (_, i) => i);
const ink = "#110f0f",
	paper = "#f2efe6",
	orange = "#ff5b18";
export function Cover({ id }: { id: string }) {
	const key = useId().replace(/:/g, "");
	const grad = "url(#" + key + ")";
	return (
		<svg
			viewBox="0 0 800 450"
			width="800"
			height="450"
			className={s.cover}
			aria-hidden="true"
			focusable="false"
		>
			<defs>
				<linearGradient id={key} x1=".1" x2=".8" y1=".15" y2="1">
					<stop stopColor="#fff6ce" />
					<stop offset=".22" stopColor="#ff9d48" />
					<stop offset=".52" stopColor={orange} />
					<stop offset="1" stopColor="#521302" />
				</linearGradient>
			</defs>
			{id === "ctxbee" ? (
				<>
					<rect width={800} height={450} fill="#ff6619" />
					<g transform="translate(400,225)">
						{series(26).map((i) => (
							<path
								key={i}
								d="M0 -180L156 -90V90L0 180L-156 90V-90Z"
								transform={
									"rotate(" + i * 5 + ") scale(" + (1 + i * 0.068) + ")"
								}
								fill="none"
								stroke={ink}
								strokeWidth={0.9 + i * 0.13}
							/>
						))}
						<g className={s.float}>
							<path d="M0 -158L137 -79V79L0 158L-137 79V-79Z" fill={ink} />
							<g fill={paper} transform="translate(0 -9)">
								<path d="M-8 2C-124 -7 -101 -109 -42 -65C-15 -44 -8 -22 -8 2M8 2C124 -7 101 -109 42 -65C15 -44 8 -22 8 2" />
								<path d="M-49 18H49L37 41H-37ZM-29 56H29L0 88Z" fill={orange} />
							</g>
						</g>
					</g>
				</>
			) : id === "pulse" ? (
				<>
					<rect width={800} height={450} fill="#100d0e" />
					<g
						transform="translate(400 225) rotate(-18)"
						fill="none"
						stroke={grad}
					>
						{series(61).map((i) => (
							<ellipse
								key={i}
								cx={-420 + i * 14}
								rx={42 + 16 * Math.cos(i / 4)}
								ry={31 + 130 * Math.sin(i / 9) ** 8}
								strokeWidth="2.5"
								style={{ animationDelay: -i * 0.07 + "s" }}
								className={s.wave}
							/>
						))}
					</g>
					<path
						d="M-12 225H810"
						stroke="#ffb67d"
						strokeWidth=".8"
						strokeDasharray="5 5"
					/>
				</>
			) : id === "trinetra" ? (
				<>
					<rect width={800} height={450} fill="#dbd9cf" />
					<g fill="none" stroke="#222120">
						{series(40).map((i) => (
							<path
								key={i}
								transform={"translate(" + -21 * i + " " + 12 * i + ")"}
								d="M-50 -10Q150 -130 420 -90T780 -25T1120 38T1460 -250"
								strokeWidth={i % 5 === 0 ? 3 : 1}
							/>
						))}
					</g>
					<g transform="translate(400 213)">
						{series(5).map((i) => (
							<ellipse
								key={i}
								cy="109"
								rx={55 + i * 33}
								ry={12 + i * 11}
								fill="none"
								stroke={orange}
								strokeWidth="3"
								opacity={1 - i * 0.14}
							/>
						))}
						<path
							fill={orange}
							className={s.float}
							fillRule="evenodd"
							d="M0 110Q-100 1 -100 -54A100 100 0 0 1 100 -54Q100 3 0 110M-40 -54a40 40 0 1 0 80 0a40 40 0 1 0 -80 0"
						/>
					</g>
				</>
			) : id === "nightguard" ? (
				<>
					<rect width={800} height={450} fill="#101114" />
					<g transform="translate(400 225)">
						{series(21).map((i) => (
							<path
								key={i}
								transform={"scale(" + (1.64 - 0.062 * i) + ")"}
								d="M-318 0Q0 -308 318 0Q0 308 -318 0Z"
								stroke={i % 5 === 0 ? orange : "#afa9a2"}
								strokeWidth="1.5"
								fill="none"
							/>
						))}
						<circle r="121" fill={ink} stroke={orange} />
						<g className={s.scan}>
							{series(84).map((i) => (
								<path
									key={i}
									d={"M0 -113L4 " + (-87 + (i % 8) * 5)}
									transform={"rotate(" + (i * 360) / 84 + ")"}
									stroke={i % 3 === 0 ? paper : orange}
									strokeWidth="3"
								/>
							))}
						</g>
						<circle r="45" fill={grad} />
						<circle r="23" fill={ink} />
					</g>
				</>
			) : (
				<>
					<rect width={800} height={450} fill={paper} />
					<g transform="translate(400,225)">
						<g className={s.scan}>
							{series(22).map((i) => (
								<ellipse
									key={i}
									rx={113}
									ry={22}
									cx="98"
									transform={"rotate(" + (i * 360) / 22 + ")"}
									fill="#e1451d"
									stroke={paper}
									strokeWidth="1.9"
								/>
							))}
						</g>
					</g>
					<text
						x="400"
						y="260"
						textAnchor="middle"
						fill={ink}
						fontFamily="Georgia,serif"
						fontSize="122"
						letterSpacing="-10"
					>
						{id === "monograph" ? "Monograph" : "✳"}
					</text>
				</>
			)}
		</svg>
	);
}
