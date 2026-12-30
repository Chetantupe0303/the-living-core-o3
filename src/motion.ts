import {gsap} from 'gsap'
import {ScrollTrigger} from 'gsap/ScrollTrigger'
import {rig} from './rig'
import {smooth} from './pose'
gsap.registerPlugin(ScrollTrigger)
export function start(){
const slots=Array.from(document.querySelectorAll<HTMLElement>('[data-art]'))
const canvas=document.createElement('canvas')
canvas.setAttribute('aria-hidden','true')
const doc=document.documentElement
document.body.append(canvas)
const mobile=()=>innerWidth<768
const fine=matchMedia('(hover:hover) and (pointer:fine)')
const low=navigator.hardwareConcurrency<=4
let engine:ReturnType<typeof rig>|undefined
function fallback(){
 engine?.dispose();engine=undefined;canvas.hidden=true
 delete doc.dataset.gpu
}
try{engine=rig(canvas,low)}catch{fallback()}
const events=new AbortController()
const options={passive:true,signal:events.signal}
let tx=0,ty=0,rx=0,ry=0,pivot=0,preview=0,layer=-1,scrollTime=0
let started=performance.now(),last=started,playing=false,slow=0,dpr=low?1:1.75,cheap=low
const lifts=[0,0,0]
const demo=document.querySelector<HTMLElement>('[data-step]')
let previous=-1,from=0,switchTime=0
function stop(){gsap.ticker.remove(frame);playing=false}
function wake(){
 if(!playing&&!document.hidden){playing=true;last=performance.now();gsap.ticker.add(frame)}
}
function frame(){
 const now=performance.now(),dt=now-last;last=now
 if(document.hidden){stop();return}
 const phone=mobile()
 const rects=slots.map(el=>el.getBoundingClientRect())
 const center=innerHeight*.52
 let index=0,dist=Infinity
 rects.forEach((r,i)=>{
 const delta=Math.abs(r.top+r.height/2-center)
 if(delta<dist){index=i;dist=delta}
 })
 const rect=rects[index]
 const pos=rect.top+rect.height/2
 const bridge=!phone&&innerHeight>600&&index<2
 const direction=pos<center?1:-1
 const next=index+direction
 const other=rects[next]
 let t=index,x=rect.left+rect.width/2,y=pos,size=Math.min(rect.height,rect.width*(phone?1:1.1))
 if(other){
 const distance=Math.abs(other.top+other.height/2-pos)
 const connected=bridge&&index+next===1
 const ratio=Math.min(.5,Math.max(0,(dist-innerHeight*.12)/Math.max(1,distance-innerHeight*.24)))
 const u=connected?ratio:Math.min(.5,Math.max(0,(dist-innerHeight*.26)/(innerHeight*.53)))
 t+=direction*u
 if(connected){
 const v=ratio
 x+=(other.left+other.width/2-x)*v
 y+=(other.top+other.height/2-y)*v
 size+=(Math.min(other.height,other.width*1.1)-size)*v
 size+=(Math.min(innerHeight,innerWidth*.5)-size)*smooth(ratio*2)
 }
 }
 const step=Number(demo?.dataset.step)
 const target=step?(fine.matches?32:16)*Math.PI/180:0
 if(target!==previous){from=pivot;previous=target;switchTime=now}
 pivot=from+(target-from)*smooth((now-switchTime)/(fine.matches?420:300))
 preview+=Math.sign(Number(step===2)-preview)*Math.min(Math.abs(Number(step===2)-preview),dt/360)
 const damp=1-Math.exp(-dt/140)
 rx+=(tx-rx)*damp;ry+=(ty-ry)*damp
 let moving=Math.abs(tx-rx)+Math.abs(ty-ry)>.0005||pivot!==target||preview!==Number(step===2)
 lifts.forEach((value,i)=>{
 const goal=i===layer?6*2.8/size:0
 lifts[i]+=Math.sign(goal-value)*Math.min(Math.abs(goal-value),6*2.8/size*dt/220)
 if(Math.abs(goal-lifts[i])>.00001)moving=true
 })
 const intro=scrollY>5?1:Math.min(1,(now-started)/1026)
 const visible=y+size/2>0&&y-size/2<innerHeight
 slots.forEach((el,i)=>{
 el.toggleAttribute('data-live',!!engine&&(i===index||bridge&&i<2)&&visible)
 el.style.setProperty('--tilt',i===index?((t-index)*24)+'deg':'0deg')
 })
 doc.style.setProperty('--pass',String(t<1?smooth(t/.42):0))
 if(engine&&visible){
 canvas.style.cssText='width:'+size+'px;height:'+size+'px;transform:translate3d('+(x-size/2)+'px,'+(y-size/2)+'px,0)'
 canvas.dataset.pose=t.toFixed(4)
 try{
 engine.draw(size,Math.min(devicePixelRatio,dpr,phone?1.25:1.75),t,pivot,lifts,rx,ry,intro,phone,preview)
 doc.dataset.gpu='on'
 }catch{fallback()}
 }else canvas.style.width='0'
 if(dt>55&&visible&&engine)slow++;else slow=Math.max(0,slow-1)
 if(slow>24){
 if(cheap){fallback();doc.dataset.slow='true'}
 else{engine?.dispose();cheap=true;dpr=.85;try{engine=rig(canvas,true)}catch{fallback()}}
 slow=0
 }
 if(!visible||(!moving&&intro===1))stop()
}
canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fallback();wake()},{signal:events.signal})
addEventListener('scroll',()=>{scrollTime=performance.now();tx=ty=0;wake()},options)
addEventListener('resize',wake,options);addEventListener('pageshow',wake,options)
document.addEventListener('visibilitychange',wake,options)
function reset(){tx=ty=0;wake()}
document.addEventListener('pointerleave',reset,options)
addEventListener('pointermove',e=>{
 if(!fine.matches||performance.now()-scrollTime<150||scrollY>20)return
 tx=(e.clientY/innerHeight-.5)*.11;ty=(e.clientX/innerWidth-.5)*.11;wake()
},options)
for(const button of document.querySelectorAll<HTMLElement>('[data-layer]')){
 const select=()=>{layer=Number(button.dataset.layer);wake()}
 const clear=()=>{layer=-1;wake()}
 for(const event of ['focus','pointerenter','click'])button.addEventListener(event,select,options)
 button.addEventListener('blur',clear,options)
 button.addEventListener('pointerleave',()=>{if(document.activeElement!==button)clear()},options)
}
const resize=new ResizeObserver(wake)
for(const el of document.querySelectorAll('section,header,[data-art]'))resize.observe(el)
const observer=new MutationObserver(wake)
if(demo)observer.observe(demo,{attributes:true})
const trigger=ScrollTrigger.create({trigger:'#work',start:'top bottom',end:'top 10%',onUpdate:self=>doc.style.setProperty('--draw',String(smooth((self.progress-.36)/.42)))})
wake()
return ()=>{stop();events.abort();observer.disconnect();resize.disconnect();trigger.kill();fallback();canvas.remove();slots.forEach(el=>{el.removeAttribute("data-live")})}
}
