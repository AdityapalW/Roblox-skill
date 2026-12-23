import * as T from 'three'

// Rest-space weave stays attached to the garment throughout the stride.
export function leadFabric(root) {
  const pieces = []
  const pixels = new Uint8Array(128 * 128 * 4)
  for (let y=0;y<128;y++) for (let x=0;x<128;x++) {
    const strand = ((x>>2)+(y>>2))%2 ? x : y
    const tone = 224 + 21*Math.cos(strand*Math.PI/2) + 8*Math.sin((x+y)*Math.PI/16)
    pixels.set([tone,tone,tone,255],(y*128+x)*4)
  }
  const weave = new T.DataTexture(pixels,128,128)
  weave.wrapS=weave.wrapT=T.RepeatWrapping
  weave.generateMipmaps=true
  weave.minFilter=T.LinearMipmapLinearFilter
  weave.magFilter=T.LinearFilter
  weave.needsUpdate=true
  root.traverse(o=>{
    if(!o.isMesh || !/^(Pencil_skirt|[LR]_(Blouse|Placket|Collar|Sleeve|Cuff|Sleeve_band|Sock|Ribbing))$/.test(o.name))return
    const g=o.geometry=o.geometry.clone(), p=g.attributes.position
    const skirt=o.name==='Pencil_skirt', blouse=o.name.endsWith('_Blouse')
    const uv=[]
    for(let i=0;i<p.count;i++){
      const x=p.getX(i),y=p.getY(i),z=p.getZ(i)
      uv.push(skirt?(i%49)/48*6:(x+z*.48)*1.85,y*1.85)
    }
    g.setAttribute('uv',new T.Float32BufferAttribute(uv,2))
    o.material=o.material.clone()
    o.material.map=weave
    o.material.roughness=.94
    o.material.needsUpdate=true
    if(skirt||blouse||o.name.endsWith('_Sleeve'))pieces.push({g,p,base:p.array.slice(),skirt,blouse})
  })
  return (t,phase,amp,turn,seat=0,settle=0)=>{
    for(const {g,p,base,skirt,blouse} of pieces){
      for(let i=0;i<base.length;i+=3){
        const x=base[i],y=base[i+1],z=base[i+2]
        const hem=T.MathUtils.clamp((2.24-y)/.78,0,1)
        const ripple=Math.sin(12*x+5*y-5*t)
        const drive=Math.sin(phase-.55)*amp
        if(skirt){
          const flare=hem*(.026+.13*amp+.025*ripple*amp)
          p.array[i]=x*(1+.046*hem*amp)+hem*.043*drive
          p.array[i+1]=y+hem*(.028*drive*x+.014*ripple*amp)
          p.array[i+2]=z*(1+flare*1.7)+hem*(.036*drive+.012*Math.sin(t*3+x*5)+.08*turn*x)
          if(seat>0 || settle){
            const u=T.MathUtils.clamp((2.39-y)/.93,0,1)
            const front=T.MathUtils.smoothstep(z,-.29,.53)
            const a=seat*1.34
            const rise=(1-Math.cos(a))*(2.13-y)+Math.sin(a)*(.51-.08*u)
            const gather=Math.sin(26*y+3*x)*.026*seat
            const side=Math.sin(Math.PI*front)
            p.array[i]+=x*(.08*seat*u+.019*settle*u+gather*u)
            p.array[i+1]+=front*rise*Math.min(1,u*3)+u*.029*settle
            p.array[i+2]+=Math.sin(a)*(.38*u+.11*Math.sin(Math.PI*u))*front+side*.43*u*seat+gather+settle*.047*u
          }
        } else {
          const flex=blouse?Math.min(1,Math.abs(x)*2)*Math.max(0,1-Math.abs(y-2.64)):Math.min(1,Math.abs(x)-.7)
          p.array[i+2]=z*(1+flex*(.017+.015*Math.sin(21*y+x*4+drive+Math.sin(3*t)*.4)+.021*amp*ripple))
        }
      }
      p.needsUpdate=true
      g.computeVertexNormals()
    }
  }
}
