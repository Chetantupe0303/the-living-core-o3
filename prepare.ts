import fs from "node:fs";
import sharp from "sharp";
import { entry, entries, resume, profile } from "./src/content.ts";
export async function publish(
	input: unknown[],
	approved = "approved",
	out = ".cache/site",
	pdf = resume,
) {
	fs.mkdirSync(out, { recursive: true });
	async function asset(file: string, isPDF = false) {
		try {
			if (
				!/^[\w-]+\.[a-z]+$/.test(file) ||
				fs.lstatSync(approved + "/" + file).isSymbolicLink()
			)
				throw Error();
			const data = fs.readFileSync(approved + "/" + file);
			if (isPDF) {
				if (
					!file.endsWith(".pdf") ||
					!data.toString("ascii", 0, 5).startsWith("%PDF-") ||
					!data.includes("%%EOF")
				)
					throw Error();
				const { PDFDocument } = await import("pdf-lib");
				if (
					!(
						await PDFDocument.load(data, { throwOnInvalidObject: true })
					).getPageCount()
				)
					throw Error();
				fs.writeFileSync(out + "/" + file, data);
			} else {
				if (!/\.(png|jpe?g|webp)$/.test(file)) throw Error();
				await sharp(data)
					.rotate()
					.resize({ width: 1800, withoutEnlargement: true })
					.toFile(out + "/" + file);
			}
			return "/" + file;
		} catch {
			console.warn("Missing or invalid approved asset:", approved + "/" + file);
			return undefined;
		}
	}
	const seen = new Set();
	const items = [];
	for (const raw of input) {
		const { published, ...item } = entry.parse(raw);
		if (!published) continue;
		if (seen.has(item.slug)) throw Error("Duplicate slug " + item.slug);
		seen.add(item.slug);
		item.images = (
			await Promise.all(
				(item.images ?? []).map(async (image) => ({
					...image,
					file: (await asset(image.file)) ?? "",
				})),
			)
		).filter((i) => i.file);
		if (item.certificate)
			item.certificate = await asset(item.certificate, true);
		items.push(item);
	}
	return {
		items: items.sort(
			(a, b) => (b.date ?? "").localeCompare(a.date ?? "") || a.order - b.order,
		),
		resume: pdf ? await asset(pdf, true) : null,
	};
}
if (process.argv[1].endsWith("prepare.ts")) {
	fs.rmSync(".cache/site", { recursive: true, force: true });
	fs.writeFileSync(
		"src/generated.json",
		JSON.stringify({ profile, ...(await publish(entries)) }),
	);
	for (const file of ["core.webp", "social.png", "icon.svg"]) {
		if (fs.existsSync("art/" + file))
			fs.copyFileSync("art/" + file, ".cache/site/" + file);
	}
	const noise = Buffer.alloc(160 * 160);
	let seed = 6245;
	for (let i = 0; i < noise.length; i++) {
		seed = Math.imul(seed, 1664525) + 1013904223;
		noise[i] = seed >>> 25;
	}
	await sharp(noise, { raw: { width: 160, height: 160, channels: 1 } })
		.png()
		.toFile(".cache/site/grain.png");
	for (const font of [
		"@fontsource-variable/inter",
		"@fontsource-variable/manrope",
		"@fontsource/ibm-plex-mono",
	]) {
		fs.copyFileSync(
			"node_modules/" + font + "/LICENSE",
			".cache/site/" + font.split("/")[1] + "-LICENSE.txt",
		);
	}
}
