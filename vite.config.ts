import { defineConfig } from "vite";
export default defineConfig({
	publicDir: ".cache/site",
	server: {
		fs: {
			deny: [
				"**/.env*",
				"**/*.pem",
				"**/.git/**",
				"**/approved/**",
				"**/drafts/**",
				"**/content.ts",
			],
		},
	},
});
