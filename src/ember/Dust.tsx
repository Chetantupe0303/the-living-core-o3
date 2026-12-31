import { useEffect, useRef } from "react";
import s from "./scene.module.css";

export function Dust() {
	const ref = useRef<HTMLCanvasElement>(null);
	useEffect(() => {
		const canvas = ref.current!;
		const draw = () => {
			const w = canvas.clientWidth,
				h = canvas.clientHeight;
			const d = Math.min(2, devicePixelRatio);
			canvas.width = w * d;
			canvas.height = h * d;
			const c = canvas.getContext("2d");
			if (!c) return;
			c.scale(d, d);
			const portrait = w / h < 0.84;
			c.translate(w * (portrait ? 0.51 : 0.709), h * (portrait ? 0.704 : 0.5));
			const r = portrait
				? Math.min(w * 0.5, h * 0.24)
				: Math.min(w * 0.27, h * 0.43);
			let seed = 17;
			function rand() {
				seed = (seed * 16807) % 2147483647;
				return seed / 2147483647;
			}
			c.rotate(-0.44);
			for (let i = 0; i < 4600; i++) {
				const t = rand() * Math.PI * 2;
				const spread = rand() ** 3;
				const radius =
					r * (1.52 + 0.1 * Math.sin(t * 4) + spread * (rand() - 0.5) * 1.2);
				const x = radius * Math.cos(t),
					y =
						radius * 0.38 * Math.sin(t) +
						(rand() - 0.5) * r * (0.075 + spread * 0.64);
				const size = 0.3 + rand() ** 6 * 1.65;
				c.fillStyle = rand() > 0.36 ? "#ff7339" : "#ffe0ba";
				c.globalAlpha =
					(0.12 + rand() * 0.7) *
					Math.min(1, Math.max(0, (x + r * 1.85) / (0.6 * r)));
				c.fillRect(x, y, size, size);
			}
		};
		const observer = new ResizeObserver(draw);
		observer.observe(canvas);
		return () => observer.disconnect();
	}, []);
	return <canvas ref={ref} className={s.dust} />;
}
