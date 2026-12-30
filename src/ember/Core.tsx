import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { Component, useEffect, useMemo, useRef, type ReactNode } from "react";
import {
	AdditiveBlending,
	BackSide,
	DoubleSide,
	Vector3,
	type Group,
	type Mesh,
	type PerspectiveCamera as Camera,
} from "three";
import { cloud, ribbons } from "./form";
import { trajectory, range, type Flight } from "./flight";
import {
	fragment,
	vertex,
	sparksFragment,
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
	const compact = useMemo(
		() => matchMedia("(max-width:800px), (pointer:coarse)").matches,
		[],
	);
	const uniform = useMemo(
		() => ({
			time: { value: 0 },
			passage: { value: 0 },
			birth: { value: 0 },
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
	const shell = useMemo(() => ribbons(compact), [compact]);
	const dust = useMemo(() => cloud(compact), [compact]);
	const world = useRef<Group>(null),
		lens = useRef<Camera>(null),
		halo = useRef<Mesh>(null);
	const began = useRef(-1);
	const budget = useRef({ last: 0, slow: 0, quality: 0, still: false });
	const notify = useRef({ ready, failed });
	useEffect(() => {
		const announce = requestAnimationFrame(() => notify.current.ready());
		const stop = () => notify.current.failed();
		gl.domElement.addEventListener("webglcontextlost", stop);
		let dynamicRatio = Math.min(gl.getPixelRatio(), 0.63);
		let introActive = flight.intro;
		let previous = -1,
			px = 0,
			py = 0,
			w = 0,
			h = 0,
			interacted = 0,
			restored = false;
		const max = gl.getPixelRatio();
		flight.draw = (time) => {
			const b = budget.current;
			const moving =
				flight.intro ||
				introActive !== flight.intro ||
				Math.abs(flight.x - px) + Math.abs(flight.y - py) > 0.001 ||
				flight.scroll !== previous ||
				innerWidth !== w ||
				innerHeight !== h;
			if (moving) interacted = time;
			if (b.still) {
				if (!moving && time - interacted > 0.42) {
					if (restored) return;
					restored = true;
					gl.setPixelRatio(max);
				} else if (restored) {
					gl.setPixelRatio(dynamicRatio);
					restored = false;
				}
			}
			if (b.quality && !b.still && !moving && time - b.last < 0.033) return;
			if (!b.still && b.last > 0 && time - began.current > 1.7) {
				const delta = time - b.last;
				// Sustained stalls need a smaller drawing buffer immediately.
				b.slow = Math.max(
					0,
					b.slow + (delta > 0.145 ? 5 : delta > 0.044 ? 1 : -1),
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
			introActive = flight.intro;
			previous = flight.scroll;
			px = flight.x;
			py = flight.y;
			w = innerWidth;
			h = innerHeight;
			advance(time, false);
		};
		return () => {
			flight.draw = null;
			gl.domElement.removeEventListener("webglcontextlost", stop);
			cancelAnimationFrame(announce);
		};
	}, [gl, advance, flight]);
	useFrame(({ size, clock }) => {
		const camera = lens.current,
			root = world.current;
		if (!camera || !root || !halo.current) return;
		const { width: w, height: h } = size;
		const mobile = (w <= 700 && w <= h) || (w <= 980 && w / h <= 0.8);
		const t = flight.progress;
		const frame = trajectory(t, mobile);
		if (began.current === -1)
			began.current = clock.elapsedTime - (t > 0.01 ? 2 : 0);
		const time = clock.elapsedTime - began.current;
		const intro = flight.intro ? 1 - range(1.52, 2.86, time) : 0;
		const a = flight.intro ? Math.min(1, time / 1.95) : 1;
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
		uniform.birth.value = a;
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
				Math.min(0.75, (w / h) * 0.71) *
				(0.6 + 0.64 * range(0, 1.82, time));
		camera.setViewOffset(w, h, offsetX, offsetY, w, h);
		camera.updateProjectionMatrix();
		const u = (1 - frame.align) * (1 - intro);
		const turn =
			life * 1.22 - tools * 1.4 + split * 0.67 - index * 0.54 + orbit * 5.4;
		root.rotation.set(
			(0.29 + flight.y * 0.19 + Math.cos(time * 0.36) * 0.052) * u +
				life * 0.54 +
				tools * 0.6 -
				index * 1.14 +
				backdrop * (0.21 * Math.sin(orbit * 6.28)) +
				0.18 * archive * (1 - contact) +
				contact * (0.27 + 0.99 * land),
			(-0.45 + flight.x * 0.24 + Math.sin(time * 0.4) * 0.055) * u +
				life * 0.52 -
				tools * 0.58 +
				index * 0.06 +
				backdrop * 0.21 * Math.cos(orbit * 12.56) -
				0.45 * archive * (1 - contact),
			-0.32 +
				time * 0.024 +
				frame.entry * 0.91 +
				(1 - a) * 0.62 +
				turn +
				contact * 1.42 +
				land * 1.08,
		);
		halo.current.scale.setScalar(
			(1 + passage * 0.57) *
				(1 - 0.95 * dispersion) *
				(1 - 0.95 * flight.sheet),
		);
		root.children[0].visible = root.children[1].visible = dispersion < 0.38;
		root.children[root.children.length - 1].visible = tools < 0.14 && a > 0.15;
	});
	return (
		<>
			<PerspectiveCamera
				ref={lens}
				makeDefault
				fov={38}
				near={0.035}
				far={65}
				position={[0, 0, 9.4]}
			/>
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
				<mesh geometry={shell} frustumCulled={false}>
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
void main(){
 float rad=length(c-.5);
 float a=atan(c.y-.5,c.x-.5);
 float q=sin(a*2.-time*.14);
 float light=.095+.70*pow(max(0.,q),6.);
 float core=1.-smoothstep(.00005,.0023,abs(rad-.49745));
 gl_FragColor=vec4(mix(vec3(.67,.65,.64),vec3(1.,.35,.10),max(q,0.)),core*light*(1.-passage)*birth);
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
				dpr={[1, matchMedia("(pointer: coarse)").matches ? 1.15 : 1.5]}
				gl={{
					alpha: true,
					antialias: true,
					powerPreference: "high-performance",
				}}
				frameloop="never"
			>
				<Eye {...props} />
			</Canvas>
		</Failure>
	);
}
