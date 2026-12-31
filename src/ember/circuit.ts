import { BufferGeometry, Float32BufferAttribute } from "three";
import { random, surface } from "./form";

// One bus per blade. Each packet starts at a square contact, travels a
// right-angle route, and lands at a sampled point on its own metal ribbon.
export function circuit(compact: boolean) {
	const rng = random(721);
	const count = compact ? 192 : 352;
	const target = [],
		routes = [];
	for (let blade = 0; blade < 36; blade++) {
		for (let i = 0; i < count; i++) {
			const distance = (i + rng()) / count;
			const u = (distance - 0.25) * Math.PI * 2;
			const side = Math.floor(blade / 9);
			const lane = (blade % 9) - 4;
			const pos = surface(u, rng(), blade);
			target.push(...pos.toArray());
			routes.push(side, lane, distance, rng());
		}
	}
	const geo = new BufferGeometry();
	geo.setAttribute("position", new Float32BufferAttribute(target, 3));
	geo.setAttribute("route", new Float32BufferAttribute(routes, 4));
	return geo;
}

export const signalVertex = `
attribute vec4 route;
uniform vec3 field,cursor;
uniform float screen;
varying vec3 tint;
varying float strength;
mat2 turn(float a){float c=cos(a),s=sin(a);return mat2(c,s,-s,c);}
void main(){
 float t=field.x/7.,aspect=field.z;
 float side=route.x,lane=route.y,u=route.z,k=route.w;
 float stepIn=smoothstep(.30,.44,t);
 float release=smoothstep(.39,.66,t+.047*u-.036*k);
 float settle=smoothstep(.59,.861,t+.046*u-.07*k);
 float orbit=3.141593*.5*side;
 float dist=(1.-u)*.66;
 float band=lane*.028;
 vec2 p=vec2(band+sign(lane)*clamp(dist-.12,.0,.15)*abs(lane)*.43,.31+dist);
 p=turn(-orbit)*p;
 float size=min(1.,aspect*1.36);
 float fan=sin(release*3.141593);
 float theta=1.570796- orbit-lane*.174533;
 theta+=u*2.68+release*2.06+1.75*(t-.48);
 float r=.31+.275*cos((u-.25)*6.283185);
 vec2 q=r*vec2(cos(theta),sin(theta));
 vec2 packet=mix(turn(-release*1.25)*p,q,release);
 packet+=fan*.19*normalize(packet+vec2(.0001));
 packet*=size;
 packet+=cursor.xy*.04*(1.-settle);
 vec4 endPoint=projectionMatrix*modelViewMatrix*vec4(position,1.);
 vec2 finalPoint=endPoint.xy/endPoint.w*vec2(aspect,1.);
 packet=mix(packet,finalPoint,settle);
 gl_Position=vec4(packet/vec2(aspect,1.),0.,1.);
 float bit=step(.78,fract(u*18.-t*22.+lane*.7));
 float bright=step(.94,k);
 gl_PointSize=(1.08+bit*1.25+bright*1.8)*clamp(screen*.18,.92,2.2);
 tint=mix(vec3(1.,.19,.024),vec3(1.,.84,.54),bright+.18*bit);
 strength=(.23+.44*bit+bright*.54)*stepIn*(1.-smoothstep(.71,.94,t-k*.03));
}`;
export const signalFragment = `
varying vec3 tint;
varying float strength;
void main(){
 vec2 uv=abs(gl_PointCoord-.5);
 gl_FragColor=vec4(tint,strength*(1.-smoothstep(.19,.5,max(uv.x,uv.y))));
}`;
