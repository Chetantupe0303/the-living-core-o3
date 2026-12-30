import { hydrateRoot, createRoot } from "react-dom/client";
import App from "./App";
const root = document.getElementById("root");
if (root)
	root.children.length
		? hydrateRoot(root, <App />)
		: createRoot(root).render(<App />);
