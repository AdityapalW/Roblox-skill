import * as T from 'three'
import {S} from './body.js'
const noise=`
float hash(vec2 p){vec3 q=fract(p.xyx*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float n(vec2 p){
 vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
 return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+1.),f.x),f.y);}
float fb(vec2 p){
 float h=0.,a=.51;
 for(int i=0;i<7;i++){h+=a*n(p);p=mat2(1.67,1.21,-1.21,1.67)*p+3.5;a*=.49;}return h;}
`
export function horizons(scene){
 const u={phase:{value:0}}
 function layer(g,code){
 const m=new T.Mesh(g,new T.ShaderMaterial({uniforms:u,transparent:true,depthWrite:false,
 vertexShader:'varying vec3 p;void main(){p=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
 fragmentShader:`varying vec3 p;uniform float phase;${noise}
 void main(){${code}
 #include <colorspace_fragment>
 }`}))
 m.renderOrder=200;scene.add(m);return m
 }
 const deck=layer(new T.PlaneGeometry(220,220),`
 vec2 q=p.xy/12.;float r=length(q),a=atan(q.y,q.x);
 float radius=phase*(1.01+.018*sin(a*7.)+.014*cos(a*11.));
 float front=r-radius;
 float squeeze=exp(-max(0.,front)*2.5);
 vec2 uv=q*3.-normalize(q)*radius*2.26*squeeze;
 float h=fb(uv),l=fb(uv+vec2(-.048,.077));
 float d=front+(h-.5)*.59*phase+.25*(1.-smoothstep(0.,.17,phase));
 float burst=sin(3.14159*phase);
 float streak=fb(vec2(58.*a,4.*r-phase*10.));
 float light=clamp(.38+(h-l)*4.+(h-.5)*1.5,0.,1.);
 vec3 cloud=mix(vec3(.028,.046,.11),vec3(1.,.88,.69),light);
 cloud+=vec3(1.,.76,.54)*exp(-abs(d)*10.)*(.5+light);
 cloud+=vec3(1.,.81,.48)*burst*(exp(-abs(front-.23)*48.)+streak*streak*exp(-abs(front)*3.));
 float veil=fb(vec2(a*28.,r*3.));
 gl_FragColor=vec4(cloud,smoothstep(-.07,.08,d)+max(0.,veil-.36)*smoothstep(-.57,0.,d)+burst*.35*streak*smoothstep(-.74,-.06,d));`)
 deck.rotation.x=-Math.PI/2;deck.position.set(0,19,40)
 const planet=layer(new T.SphereGeometry(12,96,64),`
 vec3 v=normalize(p);
 vec2 q=vec2(atan(v.x,v.z),asin(v.y));
 float land=fb(q*6.+5.);
 vec3 c=mix(vec3(.003,.03,.32),vec3(.01,.42,.91),smoothstep(.29,.59,land));
 c=mix(c,mix(vec3(.022,.13,.076),vec3(.39,.27,.14),fb(q*26.)),smoothstep(.61,.625,land));
 vec2 b=q-vec2(-.29,.33);
 float along=b.x+.19*b.y;
 float crosswind=b.y-.26*b.x+.19*b.x*b.x;
 // Travel along the great arc first. The wake then throws the banks sideways.
 float travel=phase*1.3;
 float age=travel-max(0.,along);
 float width=(.035+max(0.,along)*.29)*smoothstep(0.,.57,age);
 float edge=abs(crosswind)-width;
 float d=max(edge,max(-along,-age));
 float push=width*exp(-max(0.,edge)*5.)*smoothstep(-.06,.02,along);
 vec2 uv=q-vec2(-.2,1.)*sign(crosswind)*push*.94;
 float f=fb(uv*17.+fb(uv*7.)*2.3)+.48*(fb(uv*129.)-.5);
 d+=(f-.5)*.079+.12*(1.-smoothstep(0.,.1,phase));
 float clouds=smoothstep(.24,.61,f)*smoothstep(-.018,.015,d);
 c=mix(c,vec3(.58,.74,.97)*(.38+f),clouds);
 c+=vec3(.96,.99,1.)*exp(-abs(d)*43.)*(.58+f);
 float blast=sin(phase*3.14159);
 c+=vec3(1.,.83,.52)*blast*(3.*exp(-length(vec2(age,crosswind))*21.)+exp(-abs(d-.053)*87.));
 float sun=clamp(dot(v,normalize(vec3(-.47,.61,.73))),.02,1.);
 c=mix(c,vec3(.001,.12,.96),.8*(1.-smoothstep(-.04,0.,d)));
 c*=.21+1.16*sun;
 c+=vec3(.14,.52,1.)*pow(1.-max(0.,dot(v,normalize(vec3(0,0,22)-p))),3.);
 gl_FragColor=vec4(pow(c,vec3(1.55)),1.);`)
 planet.position.set(0,130,0)
 const space=new T.Mesh(new T.SphereGeometry(39,24,16),new T.MeshBasicMaterial({color:0x020519,side:T.BackSide,fog:false}))
 space.position.copy(planet.position);scene.add(space)
 const stars=[]
 for(let i=1;i<=480;i++)stars.push(31*Math.sin(i*138.76),31*Math.cos(i*2.81),-11)
 const dust=new T.BufferGeometry()
 dust.setAttribute('position',new T.Float32BufferAttribute(stars,3))
 space.add(new T.Points(dust,new T.PointsMaterial({size:.045,color:0xaebeff,transparent:true,opacity:.68,fog:false})))
 return (t,C,i)=>{
 deck.visible=i===52;space.visible=planet.visible=i===57||i===56&&t>C(56)+.48
 u.phase.value=deck.visible?S(C(52)+.16,C(53)-.22,t):S(C(56)+.65,C(58)-.18,t)
 planet.rotation.y=.11-.13*u.phase.value
 }
}
