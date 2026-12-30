import { createServer } from "vite";
import fs from "node:fs";
const server = await createServer({
	server: { middlewareMode: true, hmr: false },
	appType: "custom",
});
try {
	const { html } = await server.ssrLoadModule("/src/static.tsx");
	const file = "dist/index.html";
	fs.writeFileSync(
		file,
		fs.readFileSync(file, "utf8").replace("<!--app-->", () => html),
	);
} finally {
	await server.close();
}
