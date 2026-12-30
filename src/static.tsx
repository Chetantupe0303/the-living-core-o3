import { renderToString } from "react-dom/server";
import App from "./App";
import { profile as p } from "./content";
export const html =
	renderToString(<App />) +
	'<script type="application/ld+json">' +
	JSON.stringify({
		"@context": "https://schema.org",
		"@type": "Person",
		name: p.full,
		alternateName: p.name,
		sameAs: Object.values(p.links),
	}) +
	"</script>";
