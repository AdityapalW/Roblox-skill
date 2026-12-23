import * as T from 'three'
// Open shell around each fighter. Moving crests follow the displaced surface.
export function mantle(root,red){
 const uniforms={time:{value:0},strength:{value:0},dusk:{value:red?1:0}}
 const m=new T.Mesh(new T.CylinderGeometry(1,1,1,112,52,true),new T.ShaderMaterial({
 uniforms,transparent:true,depthWrite:false,side:T.DoubleSide,
 vertexShader:`
 uniform float time,strength,dusk;
 varying vec3 coord;
 void main(){
 float h=uv.y,a=uv.x*6.283185;
 float r=mix(.62,.84,dusk)+.34*sin(h*2.7)+h*.24+.1*sin(a*7.-time*4.+h*8.)+.06*sin(a*17.+time*7.-h*16.);
 r*=.88+.13*strength;
 vec3 p=vec3(position.x*r,h*mix(3.45,4.5,dusk),position.z*r);
 vec3 eye=(modelViewMatrix*vec4(p,1.)).xyz;
 coord=vec3(a,h,dot(normalize(normalMatrix*normal),normalize(-eye)));
 gl_Position=projectionMatrix*vec4(eye,1.);
 }`,
 fragmentShader:`
 uniform float time,strength,dusk;
 varying vec3 coord;
 void main(){
 float a=coord.x,h=coord.y,v=coord.z;
 float k=a+sin(h*8.-time*5.+a*4.)*.056+.027*sin(h*24.-time*11.+a*9.);
 float wave=.5+.5*sin(17.*k+sin(k*5.+time*3.)+h*3.);
 float fine=.5+.5*cos(43.*k+sin(h*16.-time*9.));
 float tip=.39+.31*wave+.21*fine+.08*sin(k*8.+time*4.);
 float body=smoothstep(0.,.17,h)*(1.-smoothstep(tip-.19,tip,h));
 float edge=pow(1.-abs(v),2.);
 float heat=body*(.17+wave*wave*.48+fine*.22+edge*.75);
 float flame=smoothstep(.94,1.,wave)*body+.8*exp(-abs(h-tip)*96.)*wave;
 vec3 c=mix(vec3(1.,.32,.008),vec3(.92,.003,.025),dusk);
 c=mix(c,vec3(1.,.92,.53),clamp(flame*.87+edge*.24,0.,1.));
 float density=(heat+flame)*strength*(v>0.?.065+.91*edge:1.);
 gl_FragColor=vec4(c*1.55,min(.93,density));
 #include <colorspace_fragment>
 }`}))
 m.frustumCulled=false;m.name=red?'Scarlet pressure':'Solar pressure'
 root.add(m)
 return (t,k)=>{uniforms.time.value=t;uniforms.strength.value=k}
}
