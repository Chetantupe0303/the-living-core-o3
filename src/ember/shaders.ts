export const vertex = `
uniform vec3 field,wave;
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
 float r=length(pos.xy);
 pos.xy*=1.+passage*.42/r;
 pos.z+=passage*.34*sin(j*.5236);
  float group=floor(j/12.)-1.;
 float offset=sin(j*2.62+time*.52);
 float twist=burst*(group*(.62+layers*1.54)+offset*.075)+pulse*.42*sin(params.x*2.+time*.43);
 pos.xy=mat2(cos(twist),sin(twist),-sin(twist),cos(twist))*pos.xy;
 pos.xy*=1.+burst*(.09+.11*offset)+pulse*.15*cos(j*.523599+time*.51)+orbit*.09*sin(j*2.+time);
 pos.z+=burst*(group*(1.25+layers*.76)+offset*.38)+pulse*.47*sin(j*.523599+time*.4);
 pos.z*=1.-.54*horizon;
 // A tap opens the throat first, then propagates down to the outer rim.
 float front=wave.z*4.-r+.65;
 float impulse=field.y*exp(-front*front*3.)*smoothstep(0.,.11,wave.z);
 pos.xy*=1.+.25*impulse;
 pos.z+=.33*impulse*sin(j*.523599);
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
uniform vec3 field;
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
 // The heat front winds from the throat out around each blade.
 float mask=(field.x-4.52)*1.1-.5*(1.+cos(u-.05))-.34*seed-.13*v-.05*f;
 if(mask<0.)discard;
  vec3 n=normalize(vn); vec3 eye=normalize(-vp);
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
 col+=amber*(1.-smoothstep(.0,.12,mask))*(.24+1.35*band(v,.18));
  col*=1.-darkness*.85;
 float selectLayer=1.-smoothstep(.45,1.,abs(floor(j/12.)-layers*2.));
 col+=orange*burst*selectLayer*(.1+band(v-.05,.07)*.71+.4*band(u,.9));
 col+=orange*horizon*(hot*.9+.18*band(v,.056));
 gl_FragColor=vec4(col,1.);
}`;
export const sparksVertex = `
attribute vec3 seeds;
uniform vec3 field,cursor,wave;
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

 if(field.y>0.){
 float age=field.x,aspect=field.z,id=seeds.z;
 float drift=smoothstep(4.75,6.9,age);
 vec2 q=vec2(0.);
  // Six flowing bands bend around the pointer in screen space.
 float x=seeds.x*2.8-1.4;
 float lane=floor(fract(id*2.3)*6.);
 float y=.46*sin(x*2.9+time*.33+lane*.52)+.45*cos(x*1.4+lane*1.25-time*.23);
 y+=.17*(seeds.y-.5)+.16*sin(x*6.+lane+time*.25);
 q=vec2(x,y)*(1.+cursor.z*1.4);
 vec2 metric=vec2(aspect,1.);
 vec2 delta=(q-cursor.xy)*metric;
 q+=drift*exp(-dot(delta,delta)*5.)*(.36*vec2(-delta.y,delta.x)-.33*delta)/metric;
 vec2 fromTap=(q-wave.xy)*metric;
 float dist=length(fromTap);
 float front=dist-wave.z*1.9;
 float ripple=exp(-front*front*65.)*(1.-smoothstep(.2,1.6,wave.z));
 q+=.17*ripple*fromTap/(metric*max(.02,dist));
 float weight=field.y*(1.-drift*smoothstep(.42,.49,id));
 float strength=mix(.27+.64*seeds.y,.09+.52*pow(seeds.y,3.),drift);
 alpha=mix(alpha,strength+ripple*.92,weight);
 alpha*=mix(1.,drift,field.y);

 gl_PointSize=mix(gl_PointSize,1.35+1.75*pow(seeds.y,6.)+ripple*2.2,weight);
 gl_Position=mix(gl_Position,vec4(q,.02,1.),weight);
 }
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
uniform vec3 field;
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
 float heart=field.y*smoothstep(5.41,6.74,field.x)*(.81+.19*sin(time*2.6));
 col+=heart*(vec3(1.,.35,.06)*exp(-d*9.)+vec3(1.,.84,.49)*exp(-abs(p.y)*115.-abs(p.x)*10.));
 gl_FragColor=vec4(col, smoothstep(4.33,5.97,field.x)*(1.-smoothstep(.15,.97,passage))*smoothstep(.03,.62,birth)*min(1.,col.r*4.));
}`;

// These paths live in the blade coordinate system. Depth testing lets each
// spark disappear behind the machine and emerge in front of the aperture.
export const trainVertex = `
uniform float time,screen;
uniform vec3 field,wave;
varying vec3 tint;
varying float strength,beacon;
void main(){
 float u=position.x,lane=position.y;
 float ember=step(.5,position.z);
 beacon=step(1.5,position.z);
 float noise=fract(sin(position.x*418.17+lane)*2571.45);
 float pulse=(1.-smoothstep(.12,1.65,wave.z))*smoothstep(.0,.3,wave.z);
 float birth=smoothstep(5.,6.85,field.x);
 float a=(lane==1.?-1.:1.)*(time*(.83+.19*lane)+lane*2.13-u*6.283185);
 float angle=1.74+lane*1.0472+.18*sin(time*.35+lane);
 float tilt=1.21+.13*cos(lane*1.6+time*.44)-.29*pulse;
 float r=(3.12+.13*lane+.4*pulse+ember*(noise-.5)*.42*sqrt(u))*mix(.31,1.,birth);
 vec3 p=r*vec3(cos(a),sin(a)*cos(tilt),sin(a)*sin(tilt));
 p.xy=mat2(cos(angle),sin(angle),-sin(angle),cos(angle))*p.xy;
 vec4 mv=modelViewMatrix*vec4(p,1.);
 gl_Position=projectionMatrix*mv;
 float px=screen/max(2.,-mv.z);
 float hot=exp(-u*12.);
 gl_PointSize=max(1.,(1.65+2.9*hot+ember*1.45)*px);
 if(beacon>.5)gl_PointSize=max(14.,px*48.);
 tint=mix(vec3(1.,.26,.036),vec3(1.,.76,.37),hot*.78);
 if(lane==1.)tint=mix(vec3(.63,.71,.92),vec3(1.),hot);
 strength=(.18+.81*hot+ember*noise*.4)*birth*field.y;
 if(beacon>.5)strength=birth*field.y;
}
`;
export const trainFragment = `
varying vec3 tint;
varying float strength,beacon;
void main(){
 vec2 q=gl_PointCoord-.5;
 float d=length(q);
 float light=1.-smoothstep(.04,.5,d);
 if(beacon>.5){
 light=exp(-d*9.)+1.5*exp(-d*d*620.)+.37*exp(-abs(q.y)*85.-abs(q.x)*8.);
 }
 gl_FragColor=vec4(tint,min(1.,light*strength));
}
`;
