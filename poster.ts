import { evaluate, point, surface, seam } from "./src/pose.ts";
import { CatmullRomCurve3, type Vector3 } from "three";
import fs from "node:fs";
import sharp from "sharp";
function poster(k: number) {
	const leaves = Array.from({ length: 12 }, (_, i) => evaluate(k, i));
	const xy = (v: Vector3) =>
		[Math.round(v.x * 300), Math.round(-v.y * 300)].join(",");
	const line = new CatmullRomCurve3(leaves.map(seam))
		.getPoints(90)
		.map(xy)
		.join(" ");
	const faces = leaves
		.map((l, i) => {
			const edge = (v: number, back = false) =>
				Array.from({ length: 19 }, (_, j) =>
					xy(point(l, surface((v < 0 ? j : 18 - j) / 18, v, back))),
				);
			const angle = Math.round(Math.atan2(l.root.y, l.root.x) * 57);
			return {
				z: l.root.z,
				html:
					'<linearGradient id="g' +
					i +
					'" gradientTransform="rotate(' +
					angle +
					' .5 .5)"><stop stop-color="#373735"/><stop offset=".24" stop-color="#aaa9a4"/><stop offset=".55" stop-color="#fcfbf6"/><stop offset=".88" stop-color="#969796"/><stop offset="1" stop-color="#454647"/></linearGradient>' +
					[true, false]
						.map(
							(b) =>
								'<polygon points="' +
								edge(-1, b).concat(edge(1, b)).join(" ") +
								'" fill="' +
								(b ? "#232321" : "url(#g" + i + ")") +
								'" stroke="' +
								(b ? "#444" : "white") +
								'"/>',
						)
						.join(""),
			};
		})
		.sort((a, b) => a.z - b.z)
		.map((x) => x.html)
		.join("");
	return (
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-420 -420 840 840">' +
		faces +
		["#661704", "#f04424", "#ffac8d"]
			.map(
				(c, i) =>
					'<polyline points="' +
					line +
					'" fill="none" stroke-linecap="round" stroke="' +
					c +
					'" stroke-width="' +
					[26, 22, 4][i] +
					'"/>',
			)
			.join("") +
		(k === 1
			? [5, 6]
					.map(
						(i) =>
							'<circle transform="translate(' +
							xy(seam(leaves[i])) +
							')" r="14" fill="#fff"/>',
					)
					.join("")
			: "") +
		"</svg>"
	);
}
export async function generate() {
	for (let i = 0; i < 5; i++)
		fs.writeFileSync(".cache/site/" + i + ".svg", poster(i));
	fs.writeFileSync(
		".cache/site/icon.svg",
		'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 40 40"><path d="M31 10a15 15 0 1 0 0 20" fill="none" stroke="#f04424" stroke-width="8"/></svg>',
	);
	await sharp(
		Buffer.from(
			'<svg width="1200" height="630" xmlns="http://www.w3.org/2000/svg"><rect width="100%" height="100%" fill="#f4f1e9"/><g font-family="Arial" font-weight="bold" font-size="158" letter-spacing="-10" fill="#171815"><text x="70" y="300">Chetan</text><text x="70" y="440">Tupe</text></g>' +
				poster(0).replace("<svg ", '<svg x="565" width="630" height="630" ') +
				"</svg>",
		),
	)
		.png()
		.toFile(".cache/site/social.png");
}
