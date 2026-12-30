import { z } from "zod";
const string = z.string().trim().min(1);
const url = z.url({ protocol: /^https$/ });
export const entry = z.object({
	published: z.boolean(),
	slug: string.regex(/^[a-z0-9-]+$/),
	title: string,
	summary: string.optional(),
	category: string,
	order: z.number(),
	date: z.iso.date().optional(),
	contribution: string.optional(),
	technologies: z.array(string).optional(),
	links: z.array(z.object({ label: string, url })).optional(),
	certificate: string.optional(),
	images: z
		.array(z.object({ file: string, alt: string, caption: string.optional() }))
		.optional(),
});
export type Entry = z.infer<typeof entry>;
export const entries: Entry[] = [
	{
		published: true,
		slug: "ctxbee",
		title: "CtxBee",
		category: "Developer tools",
		order: 1,
		summary: "One conversation across coding tools.",
		contribution:
			"Switching coding tools can mean explaining the same project twice. I built CtxBee to carry recent conversations between tools. You can plan in Codex, switch to Copilot and bring the plan into your next approved request.",
		technologies: ["CLI", "VS Code", "Codex", "Copilot"],
		links: [
			{ label: "Visit CtxBee", url: "https://ctxbee.vercel.app/" },
			{ label: "GitHub", url: "https://github.com/Chetantupe0303/CtxBee" },
		],
	},
	{
		published: true,
		slug: "pulse",
		title: "PulseCtrl",
		category: "Wireless controls",
		order: 2,
		summary: "A trackpad that fits in your pocket.",
		contribution:
			"PulseCtrl turns a phone into a wireless keyboard and trackpad for a laptop. Both devices stay on the same Wi-Fi network. The laptop asks for approval before a phone can send any input.",
		technologies: ["Node.js", "Local Wi-Fi"],
		links: [
			{ label: "GitHub", url: "https://github.com/Chetantupe0303/pulse-ctrl" },
		],
	},
	{
		published: true,
		slug: "monograph",
		title: "Monograph",
		category: "Editorial design",
		order: 5,
		summary: "A quieter place to read on the web.",
		contribution:
			"Monograph is a journal about craft, design and technology. The interface borrows from print, with warm paper tones, terracotta details and wide margins that give the writing room.",
		technologies: ["Next.js", "TypeScript", "Tailwind CSS", "Framer Motion"],
		links: [
			{
				label: "GitHub",
				url: "https://github.com/Chetantupe0303/blog-website",
			},
		],
	},
	{
		published: true,
		slug: "trinetra",
		title: "Trinetra",
		category: "Civic reporting",
		order: 3,
		summary: "From a street photo to a trackable civic report.",
		technologies: ["React", "Node.js", "Express", "MongoDB"],
		contribution:
			"I built a workflow for residents to submit photos of civic problems and track their reports. Express and MongoDB handle intake, categories and status updates.",
		links: [
			{
				label: "View on GitHub",
				url: "https://github.com/Chetantupe0303/Trinetra-smart-governance",
			},
		],
	},
	{
		published: true,
		slug: "dsp",
		title: "DSP project",
		category: "Contributor",
		order: 3,
	},
	{
		published: true,
		slug: "nightguard",
		title: "NightGuard AI",
		category: "Hackathon prototype",
		order: 4,
		links: [
			{
				label: "GitHub",
				url: "https://github.com/Chetantupe0303/graveyard-shift",
			},
		],
		technologies: ["SonarQube", "Omega", "Tirion"],
		summary: "An overnight watch for code quality.",
		contribution:
			"NightGuard collects code quality findings and leaves a morning report for maintainers. We explored a workflow with SonarQube for discovery, Omega for coordination and Tirion for repair attempts, with human review.",
	},
	{
		published: false,
		slug: "student",
		title: "Student Project Management System",
		category: "Project",
		order: 5,
	},
	{
		published: false,
		slug: "governance",
		title: "Smart Governance Complaint System",
		category: "Project",
		order: 6,
	},
];
export const resume: string | undefined = undefined;
export const profile = {
	name: "Chetan Tupe",
	full: "Chetan Vijay Tupe",
	location: "Maharashtra, India",
	role: "I build full-stack apps and tools for developers.",
	bio: "I’m working toward a B.Tech at Government College of Engineering, Aurangabad, class of 2028. My projects connect tools I use every day, from my phone and laptop to the coding assistants in my terminal.",
	toolkit: [
		{ label: "Interfaces", tools: "JavaScript · React" },
		{ label: "Back end", tools: "Node.js · Express · MongoDB" },
		{ label: "Fundamentals", tools: "C · Git · Postman" },
	],
	study: "CSE at GECA · Class of 2028",

	degree:
		"B.Tech in Computer Science and Engineering at Government College of Engineering, Aurangabad (GECA) · Expected 2028",
	skills: [
		"JavaScript",
		"React",
		"Node.js",
		"Express",
		"MongoDB",
		"C",
		"Git",
		"Postman",
	],
	links: {
		GitHub: "https://github.com/Chetantupe0303",
		LinkedIn: "https://www.linkedin.com/in/chetan-tupe-a2b0a4334/",
		LeetCode: "https://leetcode.com/u/chetano3o3/",
	},
	featured: {
		title: "CtxBee",
		url: "https://ctxbee.vercel.app/",
		status: "Live site / CLI prerelease",
		category: "Developer tooling",
		line: "Switch coding tools without starting over.",
		description:
			"I built CtxBee to carry recent project conversations between coding tools in the terminal.",
		tools: ["Codex", "Copilot", "OpenCode", "Ollama"],
	},
	demo: {
		folder: "campus-events",
		notes: [
			"Event times are stored in UTC",
			"Show each event in the visitor’s timezone",
		],
		request: "Add a timezone test",
		steps: [
			"CtxBee keeps up to 12 completed exchanges per folder in local plain text, subject to length limits.",
			"Tool selected · nothing sent",
			"After session approval, the next request includes recent context.",
		],
	},

	layers: ["API", "Access", "Data"],
	lead: "Around the same table.",
	position: "Vice President",
	club: "Hackslash Development Club at GECA",
	hobby: "Outside college, I play badminton for fun.",
	contact: "Let’s build something.",
	invitation: "Message me on LinkedIn ↗",
};
