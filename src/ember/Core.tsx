import { Canvas, useFrame, useThree } from "@react-three/fiber";

import { Component, useEffect, useMemo, useRef, type ReactNode } from "react";
import {
	AdditiveBlending,
	type Points,
	BackSide,
	DoubleSide,
	Vector3,
	type Group,
	type Mesh,
	type PerspectiveCamera as Camera,
} from "three";
import { circuit, signalVertex, signalFragment } from "./circuit";
import { cloud, ribbons, trains } from "./form";
import { trajectory, range, type Flight } from "./flight";
import {
	fragment,
	vertex,
	sparksFragment,
	trainVertex,
	trainFragment,
	sparksVertex,
	haloVertex,
	haloFragment,
} from "./shaders";
type Props = { flight: Flight; ready: () => void; failed: () => void };
class Failure extends Component<
	Props & { children: ReactNode },
	{ error: boolean }
> {
	state = { error: false };
	static getDerivedStateFromError() {
		return { error: true };
	}
	componentDidCatch(err: Error) {
		console.error(err);
		this.props.failed();
	}
	render() {
		return this.state.error ? null : this.props.children;
	}
}
function Eye({ flight, ready, failed }: Props) {
	const advance = useThree((x) => x.advance);
	const gl = useThree((x) => x.gl);
	const camera = useThree((x) => x.camera) as Camera;
	const software = useMemo(() => {
		const context = gl.getContext();
		const info = context.getExtension("WEBGL_debug_renderer_info");
		return (
			!!info &&
			/swiftshader|llvmpipe|software/i.test(
				context.getParameter(info.UNMASKED_RENDERER_WEBGL),
			)
		);
	}, [gl]);
	const compact =
		software || matchMedia("(max-width:800px), (pointer:coarse)").matches;
	const uniform = useMemo(
		() => ({
			time: { value: 0 },
			passage: { value: 0 },
			birth: { value: 0 },
			field: { value: new Vector3() },
			cursor: { value: new Vector3() },
			wave: { value: new Vector3() },
			screen: { value: 9 },
			darkness: { value: 0 },
			burst: { value: 0 },
			layers: { value: 0 },
			orbit: { value: 0 },
			sheet: { value: 0 },
			panel: { value: new Vector3() },
			pulse: { value: 0 },
			horizon: { value: 0 },
		}),
		[],
	);
	const packets = useMemo(
		() => (document.documentElement.dataset.opening ? circuit(compact) : null),
		[compact],
	);
	const signals = useRef<Points>(null);
	const arcs = useRef<Points>(null);
	const heart = useRef<Group>(null);
	const trails = useMemo(() => trains(compact), [compact]);
	const metal = useRef<Mesh>(null);
	const shell = useMemo(() => ribbons(compact), [compact]);
	const dust = useMemo(() => cloud(compact), [compact]);
	const world = useRef<Group>(null),
		halo = useRef<Mesh>(null);
	const began = useRef(-1);
	const budget = useRef({ last: 0, slow: 0, quality: 0, still: false });
	const notify = useRef({ ready, failed });
	useEffect(() => {
		let announced = false;
		const stop = () => notify.current.failed();
		gl.domElement.addEventListener("webglcontextlost", stop);
		let dynamicRatio = Math.min(gl.getPixelRatio(), 0.63);
		let lastBoot = -1;
		let previous = -1,
			px = 0,
			py = 0,
			w = 0,
			h = 0,
			interacted = 0;
		const max = gl.getPixelRatio();
		if (software) {
			dynamicRatio = 0.55;
			gl.setPixelRatio(dynamicRatio);
			budget.current.quality = 2;
		}
		flight.draw = (time) => {
			const b = budget.current;
			const moving =
				lastBoot !== flight.boot ||
				time - flight.rippleAt < 1.7 ||
				Math.abs(flight.x - px) + Math.abs(flight.y - py) > 0.001 ||
				flight.scroll !== previous ||
				innerWidth !== w ||
				innerHeight !== h;
			if (
				announced &&
				((lastBoot === 0 && flight.boot === 0) ||
					(flight.tools === 1 && flight.index === 0))
			)
				return;
			if (moving) interacted = time;
			// Keep the same buffer across short pauses in a scroll gesture.
			if (
				b.still &&
				!moving &&
				time - interacted > 0.6 &&
				(!flight.cover || time - b.last < 0.065)
			)
				return;
			if (b.quality && !b.still && !moving && time - b.last < 0.033) return;
			if (!b.still && b.last > 0 && time - began.current > 0.25) {
				const delta = time - b.last;
				// Sustained stalls need a smaller drawing buffer immediately.
				b.slow = Math.max(
					0,
					b.slow + (delta > 0.08 ? 5 : delta > 0.038 ? 2 : -1),
				);
				if (b.slow >= 10) {
					b.slow = 0;
					b.quality++;
					if (b.quality === 1) gl.setPixelRatio(Math.min(max, 0.82));
					if (b.quality === 2) gl.setPixelRatio(Math.min(max, 0.63));
					if (b.quality === 3) {
						b.still = true;
						if (delta > 0.09) dynamicRatio = Math.min(dynamicRatio, 0.44);
						gl.setPixelRatio(dynamicRatio);
					}
				}
			}
			b.last = time;
			lastBoot = flight.boot;
			previous = flight.scroll;
			px = flight.x;
			py = flight.y;
			w = innerWidth;
			h = innerHeight;
			advance(time, false);
			if (!announced) {
				announced = true;
				notify.current.ready();
			}
		};
		return () => {
			flight.draw = null;
			gl.domElement.removeEventListener("webglcontextlost", stop);
		};
	}, [gl, advance, flight, software]);
	useFrame(({ size, clock }) => {
		const root = world.current;
		if (!root || !halo.current) return;
		const { width: w, height: h } = size;
		const mobile = (w <= 700 && w <= h) || (w <= 980 && w / h <= 0.8);
		const t = flight.progress;
		const frame = trajectory(t, mobile);
		if (began.current === -1)
			began.current = clock.elapsedTime - (t > 0.01 ? 2 : 0);
		const time = clock.elapsedTime - began.current;
		const intro = flight.cover;
		const birth = flight.boot * 7;
		const approach = range(4.07, 6.71, birth);
		const rush = Math.sin(Math.PI * intro);
		const waveAge = performance.now() / 1000 - flight.rippleAt;
		uniform.field.value.set(birth, intro, w / h);
		uniform.cursor.value.set(flight.x, -flight.y, rush);
		uniform.wave.value.set(flight.rippleX, flight.rippleY, waveAge);
		const a = range(3.58, 6.82, birth);
		const { life, tools, split, index, work, orbit, archive, contact, final } =
			flight;
		const after = 1 - life;
		const passage = frame.open * after;
		const dispersion = tools * (1 - index);
		const backdrop = work * (1 - archive);
		const land = range(0.01, 0.95, final);
		uniform.burst.value = dispersion;
		uniform.layers.value = split;
		uniform.orbit.value = backdrop;
		uniform.sheet.value = flight.sheet;
		uniform.panel.value.set(
			flight.screenWidth / w,
			flight.screenHeight / h,
			1 - (2 * flight.screenY) / h,
		);
		uniform.pulse.value =
			life * (1 - tools) + index * (1 - work) + archive * (1 - contact);
		uniform.horizon.value = contact;
		uniform.birth.value = 1;
		uniform.passage.value = passage;
		uniform.time.value = time;
		uniform.screen.value =
			Math.min(12, Math.max(w, h) * 0.008) * gl.getPixelRatio();
		uniform.darkness.value =
			frame.about * after +
			(0.91 - 0.85 * flight.sheet) * backdrop +
			0.21 * contact;
		const ratio = mobile
			? Math.min(0.896 * w, 0.421 * h)
			: Math.min(0.479 * w, 0.783 * h);
		const x = mobile ? w * 0.51 : w * 0.709;
		const y = mobile ? h * 0.704 : h * 0.5;
		camera.position.z =
			frame.z * after +
			life * (9.4 - 2.4 * index * (1 - work) - 2.1 * backdrop);
		const dx = mobile ? 0 : w * 0.218,
			dy = mobile ? h * 0.188 : 0;
		const shift = (1 - frame.center) * (1 - intro);
		const side =
			-life + 2 * tools - index - work * 0.12 + archive * 1.12 - contact;
		const offsetX = (w / 2 - x) * shift - dx * side;
		const offsetY =
			(h / 2 - y) * shift -
			dy * (life - index + archive - contact) -
			contact * h * (0.02 + 0.18 * land) -
			(mobile ? dispersion * h * (h < 705 ? 0.049 : 0.025) : 0);
		const normal =
			(ratio / h / 0.817) * (1 - frame.center) +
			(mobile ? 0.82 : 1) * frame.center;
		const localSize =
			(mobile ? Math.min(0.83 * w, 0.384 * h) : Math.min(0.48 * w, 0.79 * h)) /
			h /
			0.817;
		const ring =
			localSize * (1 - (mobile && h < 705 ? 0.39 : 0.28) * dispersion);
		const fill = mobile ? 0.86 : 1.17;
		const zoom =
			normal * after +
			life * ring +
			(index - archive) * (fill - ring) +
			contact * ((mobile ? 0.57 : 1.32) - ring + land * (mobile ? 0.29 : 0.7));
		camera.zoom =
			zoom * (1 - intro) +
			intro *
				(w / h <= 1.3
					? Math.min(0.535, (w / h) * 0.81)
					: Math.min(0.73, (w / h) * 0.45)) *
				(1 +
					0.14 * Math.sin(Math.PI * approach) +
					0.025 * Math.sin(time * 1.4) +
					1.78 * rush * rush);
		camera.setViewOffset(w, h, offsetX, offsetY, w, h);
		camera.updateProjectionMatrix();
		const u = (1 - frame.align) * (1 - intro);
		const turn =
			life * 1.22 - tools * 1.4 + split * 0.67 - index * 0.54 + orbit * 5.4;
		root.rotation.set(
			intro *
				(flight.y * 0.38 * approach +
					0.46 * (1 - approach) +
					0.08 * Math.sin(time * 0.7)) +
				(0.29 + flight.y * 0.19 + Math.cos(time * 0.36) * 0.052) * u +
				life * 0.54 +
				tools * 0.6 -
				index * 1.14 +
				backdrop * (0.21 * Math.sin(orbit * 6.28)) +
				0.18 * archive * (1 - contact) +
				contact * (0.27 + 0.99 * land),
			intro *
				(flight.x * 0.51 * approach -
					0.36 * (1 - approach) +
					0.11 * Math.cos(time * 0.51)) +
				(-0.45 + flight.x * 0.24 + Math.sin(time * 0.4) * 0.055) * u +
				life * 0.52 -
				tools * 0.58 +
				index * 0.06 +
				backdrop * 0.21 * Math.cos(orbit * 12.56) -
				0.45 * archive * (1 - contact),
			-0.32 +
				time * 0.024 -
				intro * 1.42 +
				frame.entry * 0.91 +
				(1 - a) * 1.54 +
				turn +
				contact * 1.42 +
				land * 1.08,
		);
		halo.current.scale.setScalar(
			(1 + passage * 0.57) *
				(1 - 0.95 * dispersion) *
				(1 - 0.95 * flight.sheet),
		);
		root.children[0].visible = root.children[1].visible =
			dispersion < 0.38 && birth > 4.65;
		if (arcs.current)
			arcs.current.visible = birth === 0 || (birth > 5 && intro > 0);
		if (heart.current) {
			const scale = range(5.41, 6.74, birth) * range(0.49, 1, intro);
			heart.current.visible = scale > 0;
			heart.current.rotation.set(
				0.24 * time,
				0.75 * time,
				1.74 + 0.25 * Math.sin(time),
			);
			const beat = Math.pow(0.5 + 0.5 * Math.sin(time * 2.6), 6);
			const flash = range(0, 0.14, waveAge) * (1 - range(0.14, 1.07, waveAge));
			heart.current.scale.setScalar(
				scale * (0.29 + 0.052 * beat + 0.18 * flash),
			);
		}
		if (signals.current)
			signals.current.visible = birth === 0 || (birth > 2.05 && birth < 6.8);
		// Warm the materials on frame zero, skip invisible geometry during flight.
		if (metal.current) metal.current.visible = birth === 0 || birth > 4.52;
		root.children[root.children.length - 1].visible =
			tools < 0.14 && birth > 5.28;
	});
	return (
		<>
			<group ref={world}>
				{[-1, 1].map((direction) => (
					<mesh
						key={direction}
						rotation={[direction * 0.51, 0.12, direction * 0.57]}
					>
						<ringGeometry
							args={[
								direction === 1 ? 2.76 : 2.89,
								direction === 1 ? 2.79 : 2.92,
								240,
								1,
							]}
						/>
						<shaderMaterial
							args={[{ uniforms: uniform }]}
							side={DoubleSide}
							transparent
							depthWrite={false}
							blending={AdditiveBlending}
							vertexShader={boreVertex}
							fragmentShader={orbit}
						/>
					</mesh>
				))}
				{packets && (
					<points
						ref={signals}
						geometry={packets}
						frustumCulled={false}
						renderOrder={3}
					>
						<shaderMaterial
							args={[{ uniforms: uniform }]}
							vertexShader={signalVertex}
							fragmentShader={signalFragment}
							transparent
							depthTest={false}
							depthWrite={false}
							blending={AdditiveBlending}
						/>
					</points>
				)}
				<points
					ref={arcs}
					geometry={trails}
					frustumCulled={false}
					renderOrder={2}
				>
					<shaderMaterial
						args={[{ uniforms: uniform }]}
						vertexShader={trainVertex}
						fragmentShader={trainFragment}
						transparent
						depthWrite={false}
						blending={AdditiveBlending}
					/>
				</points>
				<group ref={heart}>
					<mesh>
						<octahedronGeometry />
						<meshBasicMaterial
							color="#ff8d37"
							transparent
							opacity={0.3}
							depthWrite={false}
						/>
					</mesh>
					<mesh scale={1.04}>
						<octahedronGeometry />
						<meshBasicMaterial wireframe color="#ffe8c4" />
					</mesh>
					<mesh scale={0.5}>
						<octahedronGeometry />
						<meshBasicMaterial color="#ff711d" />
					</mesh>
				</group>
				<mesh ref={metal} geometry={shell} frustumCulled={false}>
					<shaderMaterial
						args={[{ uniforms: uniform }]}
						side={DoubleSide}
						vertexShader={vertex}
						fragmentShader={fragment}
					/>
				</mesh>
				<points geometry={dust} frustumCulled={false}>
					<shaderMaterial
						args={[{ uniforms: uniform }]}
						vertexShader={sparksVertex}
						fragmentShader={sparksFragment}
						transparent
						depthWrite={false}
						blending={AdditiveBlending}
					/>
				</points>
				<mesh ref={halo} position={[0, 0, 0.08]} renderOrder={2}>
					<planeGeometry args={[4.26, 4.26]} />
					<shaderMaterial
						args={[{ uniforms: uniform }]}
						transparent
						depthTest={false}
						depthWrite={false}
						blending={AdditiveBlending}
						vertexShader={haloVertex}
						fragmentShader={haloFragment}
					/>
				</mesh>
				<mesh rotation={[Math.PI * 0.5, 0, 0]} position={[0, 0, -5.15]}>
					<cylinderGeometry args={[1.18, 2.95, 10, 100, 1, true]} />
					<shaderMaterial
						args={[{ uniforms: uniform }]}
						side={BackSide}
						vertexShader={boreVertex}
						fragmentShader={boreFragment}
					/>
				</mesh>
			</group>
		</>
	);
}
const boreVertex = `
varying vec2 c;
void main(){c=uv; gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;
const orbit = `
varying vec2 c;
uniform float time, passage,birth;
uniform vec3 field;
void main(){
 float rad=length(c-.5);
 float a=atan(c.y-.5,c.x-.5);
 float q=sin(a*2.-time*.14);
 float light=.095+.70*pow(max(0.,q),6.);
 float core=1.-smoothstep(.00005,.0023,abs(rad-.49745));
 gl_FragColor=vec4(mix(vec3(.67,.65,.64),vec3(1.,.35,.10),max(q,0.)),core*light*(1.-passage)*birth*smoothstep(4.7,6.6,field.x));
}
`;
const boreFragment = `
varying vec2 c;
uniform float time,passage,darkness;
void main(){
 float u=1.-c.y; if(passage<.05 && u>.26)discard;
 float a=c.x*6.283185;
 float s=fract(u*8.+.087*sin(a*4.-5.*u));
 float slit=smoothstep(.7,.99,s)*.26+.02;
 float hot=exp(-abs(s-.9)*145.);
 float energy=pow(.5+.5*sin(a*3.+time*.22+u*8.),5.);
 vec3 glow=vec3(1.,.245,.04)*(energy*(1.9*hot+.29*pow(s,7.)));
 vec3 col=vec3(.71,.75,.81)*slit*(.17+.77*pow(.5+.5*cos(a*2.+u*6.),3.))+glow;
 gl_FragColor=vec4(col*(1.-.95*smoothstep(.64,1.,u))*(1.-darkness*.12),1.);
}`;
export default function Core(props: Props) {
	return (
		<Failure {...props}>
			<Canvas
				aria-hidden="true"
				camera={{ fov: 38, near: 0.035, far: 65, position: [0, 0, 9.4] }}
				dpr={[1, matchMedia("(pointer: coarse)").matches ? 1.1 : 1.25]}
				gl={{
					alpha: true,
					antialias: false,
					powerPreference: "high-performance",
				}}
				frameloop="never"
			>
				<Eye {...props} />
			</Canvas>
		</Failure>
	);
}
