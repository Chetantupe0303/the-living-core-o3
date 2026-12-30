export const vertex = `
uniform float passage;
uniform float birth;
uniform float burst,layers,orbit,pulse,horizon,time,sheet;
uniform vec3 panel;
attribute vec3 params;
varying vec3 vn,vp,coord;
void main(){
 coord=params;
 vec3 pos=position;
 float j=params.z;
 float phase=smoothstep(0.,1.,birth*1.42-.4*fract(j*.381));
 float a=(1.-phase)*(.4+.5*fract(j*.47));
 float r=length(pos.xy);
 pos.xy=mat2(cos(a),-sin(a),sin(a),cos(a))*pos.xy;
 pos.xy*=1.+a*.49+passage*.42/r;
 pos.z+=a*2.5*cos(j*4.)+passage*.34*sin(j*.5236);
 float group=floor(j/12.)-1.;
 float offset=sin(j*2.62+time*.52);
 float twist=burst*(group*(.62+layers*1.54)+offset*.075)+pulse*.42*sin(params.x*2.+time*.43);
 pos.xy=mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*pos.xy;
 pos.xy*=1.+burst*(.09+.11*offset)+pulse*.15*cos(j*.523599+time*.51)+orbit*.09*sin(j*2.+time);
 pos.z+=burst*(group*(1.25+layers*.76)+offset*.38)+pulse*.47*sin(j*.523599+time*.4);
 pos.z*=1.-.54*horizon;
 vec4 mv=modelViewMatrix*vec4(pos,1.);
 vn=normalMatrix*normal;
 vp=mv.xyz;
 gl_Position=projectionMatrix*mv;
 // Unroll 36 physical ribbons across the measured 16:9 poster. Work in
 // projected space so the last edge also meets the button on tall screens.
 if(sheet>0.){
   float f=smoothstep(0.,1.,sheet*1.32-.31*fract(j*.381));
   vec2 tile=vec2((params.x+1.5707963)/3.1415926-1.,(j+params.y)/18.-1.);
   vec2 goal=tile*panel.xy + vec2(0.,panel.z);
   goal.x+=.21*sin(j*1.46)*sin(3.141593*f);
   gl_Position.xy=mix(gl_Position.xy,goal*gl_Position.w,f);
 }
}`;
export const fragment = `
varying vec3 vn,vp,coord;
uniform float birth;
uniform float passage;
uniform float time;
uniform float darkness,burst,layers,horizon;
const vec3 orange=vec3(1.,.24,.035);
const vec3 amber=vec3(1.,.46,.14);
float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
float band(float x,float w){return exp(-x*x/(w*w));}
float line(float x,float w){float a=max(fwidth(x)*.58,.0001);return 1.-smoothstep(w,w+a,abs(x));}
void main(){
 float u=coord.x,v=coord.y,j=coord.z;
 float seed=fract(j*.618);
 float f=hash(gl_FragCoord.xy);
 float phase=smoothstep(0.,1.,birth*1.42-.4*fract(j*.381));
 float mask=phase*1.56-.16*(1.-sin(u))-.18*f;
 if(mask<.04)discard;
 vec3 n=normalize(vn);
 vec3 eye=normalize(-vp);
 if(dot(n,eye)<0.)n=-n;
 float grain=hash(vec2(floor(u*94.),floor((v+j)*710.)))-.5;
 vec3 refl=reflect(-eye,n);
 float facing=max(0.,dot(n,eye));
 float fres=pow(1.-facing,3.);
 float seam=min(v,1.-v);
 float ao=.28+.72*smoothstep(0.,.42,v);
 vec3 steel=vec3(.81,.86,.94);
 float top=dot(refl,normalize(vec3(-.45,.81,.39)));
 float edge=dot(refl,normalize(vec3(.9,.54,-.43)));
 float fill=dot(refl,normalize(vec3(-.8,-.71,.1)));
 float glare=dot(refl,normalize(vec3(.35,-.53,.64)));
 float glint=dot(refl,normalize(vec3(-.86,.17,.22)));
 float strip=dot(refl,normalize(vec3(.65,.7,-.12)));
 float shine=.061+.27*pow(max(top,0.),6.)+1.06*pow(max(top,0.),52.)+.51*pow(max(edge,0.),22.)+.34*pow(max(fill,0.),19.)+.27*pow(max(glare,0.),16.);
 shine+=.28*band(strip,.11)*max(refl.y,0.)+.47*band(strip-.01,.025)*smoothstep(-.3,.4,refl.y);
 shine+=1.3*pow(max(glint,0.),46.);
 shine*=.69+.33*seed+.09*grain+.065*f;
 float highlight=(line(seam-.068,.004)*.6+line(seam-.086,.002)*.28)*(.12+shine);
 float spec=shine*ao;
 vec3 col=steel*spec+fres*steel*(.08+shine*.44)+highlight*steel;
 col+=vec3(.85,.78,.74)*pow(max(top,0.),35.)*.2;
 float throat=band(u-2.96,.65);
 float hot=band(u-2.91,.15);
 float under=band(u-3.5,.65);
 col*=1.-.51*throat;
 col+=orange*(.48*throat+1.55*hot+.47*under)*(.26+ao*.63+shine);
 float seamlight=band(v-.028,.028);
 float flame=smoothstep(.22,.87,sin(u*1.7-j*.55+.4*time));
 float trace=step(.79,seed)*smoothstep(-.5,1.7,u)*smoothstep(-4.,-2.45,-u);
 col+=orange*(trace*(seamlight*(1.8+flame)+.23*band(v,.22))+.024*band(v,.24));
 col+=amber*trace*line(v-.038,.007)*1.5;
 col+=orange*band(u-1.62,.48)*max(0.,refl.z)*(.21+.25*seed);
 col+=vec3(.64,.68,.72)*(.018*grain+.022*(f-.5));
 col+=orange*(1.-smoothstep(.04,.18,mask))*.92;
 col*=1.-darkness*.85;
 float selectLayer=1.-smoothstep(.45,1.,abs(floor(j/12.)-layers*2.));
 col+=orange*burst*selectLayer*(.1+band(v-.05,.07)*.71+.4*band(u,.9));
 col+=orange*horizon*(hot*.9+.18*band(v,.056));
 gl_FragColor=vec4(col,1.);
}`;
export const sparksVertex = `
attribute vec3 seeds;
uniform float time,birth,screen,passage,burst,layers,orbit,horizon;
varying float lit,alpha;
void main(){
 float mass=smoothstep(0.,1.,birth*1.45-.42*seeds.x);
 float t=(1.-mass);
 vec3 pos=position;
 float rot=t*(2.+seeds.y*2.)+time*.032*(seeds.z<.31?1.:0.);
 pos.xy=mat2(cos(rot),sin(rot),-sin(rot),cos(rot))*pos.xy;
 pos.xy*=1.+t*(.7+seeds.y)+passage*.35;
 pos.z+=t*6.*(seeds.x-.5);
 pos.z+=burst*(seeds.x-.5)*6.;
 pos.xy*=1.+orbit*.72+burst*.42;
 pos.z*=1.-horizon*.84;
 vec4 mv=modelViewMatrix*vec4(pos,1.);
 gl_Position=projectionMatrix*mv;
 lit=seeds.x;
 alpha=seeds.z<.31?.62+.31*sin(seeds.y*41.+time*1.2):t+.12*step(.95,seeds.y);
 alpha*=.13+.77*seeds.y*seeds.y+t*.53;
 gl_PointSize=clamp((1.+3.*pow(seeds.x,10.))*screen/max(-mv.z,1.),1.,6.);
}`;
export const sparksFragment = `
varying float alpha,lit;
void main(){
 float r=length(gl_PointCoord-.5);
 gl_FragColor=vec4(mix(vec3(.66,.65,.65),vec3(1.,.29,.035),step(.58,lit)),alpha*(1.-smoothstep(.1,.5,r)));
}`;
export const haloVertex = `
varying vec2 p;
void main(){p=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}
`;
export const haloFragment = `
varying vec2 p;
uniform float time,passage,birth;
void main(){
 float d=length(p);if(d>.92||passage>.98)discard;
 float a=atan(p.y,p.x);
 float r=d-.334;
 float lines=0.;
 if(abs(r)<.09)for(int i=0;i<7;i++){
 float j=float(i);
 float ripple=.008*sin(5.*a+time*.44+j*2.)+.009*cos(3.*a+j*4.-time*.22);
 lines+=.6*exp(-abs(r-ripple-.004*j)*225.);
 }
 float x=pow(max(0.,1.-abs(r)*1.6),5.)*(.73+.21*sin(5.*a+time*.26)+.12*cos(3.*a));
 vec3 col=vec3(1.,.245,.021)*(x*.83+lines*.63)+vec3(1.,.61,.25)*.65*exp(-abs(r)*180.);
 gl_FragColor=vec4(col, (1.-smoothstep(.15,.97,passage))*smoothstep(.03,.62,birth)*min(1.,col.r*4.));
}`;
