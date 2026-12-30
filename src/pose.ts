import {Euler,Quaternion,Vector3 as V} from 'three'
const rad=Math.PI/180
export const smooth=(n:number)=>{const x=Math.max(0,Math.min(n,1));return x*x*(3-2*x)}
const home={hub:[.09,0,0],orientation:[-10,-17,-7],fan:280,radius:.56,pitch:0,twist:0,flare:1,light:1}
export const poses=[home,{hub:[0,0,0],orientation:[9,0,-12],fan:432,radius:.72,pitch:1.65,twist:-90,flare:.94,light:1.24},
{hub:[0,0,0],orientation:[0,0,0],fan:0,radius:0,pitch:.55,twist:0,flare:1,light:1},
{...home,hub:[0,0,0],orientation:[58,0,0],fan:330},{...home,flare:.7}]
function target(k:number,i:number,pivot:number,lift:number[]){
 const p=poses[k],t=i/11,a=(180+p.fan*(t-.5))*rad,b=a+p.twist*rad+(i===5||i===6?0:pivot)
 const q=new Quaternion().setFromEuler(new Euler(...p.orientation.map(x=>x*rad)))
 const g=Math.floor(i/4)
 const root=k===1?new V(Math.cos(b)*p.radius,(.5-t)*p.pitch,Math.sin(b)*p.radius):
 k===2?new V(-.47,(1-g)*p.pitch+(.5*3-i%4)*.07+(lift[g]||0),0):
 new V(Math.cos(a)*p.radius,Math.sin(a)*p.radius,0)
 const rotation=k===1?new Euler(.98,-b,0,'YXZ'):k===2?new Euler(1.35,.08,-.26,'ZXY'):new Euler(0,0,a)
 const scale=k===2?new V(1.37,.81,.6):new V(p.flare,p.flare,p.flare)
 return {root:root.multiplyScalar(p.flare).applyQuaternion(q).add(new V(...p.hub)),q:q.multiply(new Quaternion().setFromEuler(rotation)),scale,light:p.light}
}
export function evaluate(progress:number,i:number,pivot=0,lift:number[]=[]){
 const k=Math.max(0,Math.min(3,Math.floor(progress)))
 const a=target(k,i,pivot,lift),b=target(k+1,i,pivot,lift)
 const u=smooth((progress-k-.006*i)/.934)
 return {root:a.root.lerp(b.root,u),q:a.q.slerp(b.q,u),scale:a.scale.lerp(b.scale,u),light:a.light+(b.light-a.light)*u}
}
// u follows the brushed face, v crosses the rolled perimeter.
export function surface(u:number,v:number,back=false){
 const w=(.157+.176*u)*(1-.13*Math.pow(2*u-1,12))
 return new V(.70*u-.018*v*v*(2*u-1),v*w+.21*u*u-.05*u,
 .118*v+.05*Math.sin(Math.PI*u)-.025*v*v-.022*v**12-(back?.072:0))
}
export type Leaf=ReturnType<typeof evaluate>
export const point=(l:Leaf,v:V)=>v.multiply(l.scale).applyQuaternion(l.q).add(l.root)
export const seam=(l:Leaf)=>point(l,new V(.035,0,.144))
