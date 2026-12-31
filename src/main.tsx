import { hydrateRoot, createRoot } from "react-dom/client";
import App from "./App";
// Fetch the two motion chunks in parallel with hydration on animated visits.
if (document.documentElement.dataset.motion === "on") {
	void import("./ember/Core").catch(() => {});
	void import("./ember/scroll").catch(() => {});
}
const root = document.getElementById("root");
if (root)
	root.children.length
		? hydrateRoot(root, <App />)
		: createRoot(root).render(<App />);
