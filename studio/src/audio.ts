import { clamp, type Clip, type Project } from './project';
const rate=48000;
const builtin=new Map<string,AudioBuffer>();
const decoded=new Map<string,Promise<AudioBuffer>>();
const rng=(i:number)=>{const f=Math.sin(i*12.9898+78.233)*43758.5453;return (f-Math.floor(f))*2-1;};
function synth(id:string){
  if(builtin.has(id))return builtin.get(id)!;
  const duration=id==='balloon-pop'?.23:id==='thunder'?3.8:id==='metal-step'?.55:id==='storm-wind'?18:id==='city-rain'?18:id==='whip'?.73:id==='reveal'?1.6:id==='ambience'?15:id==='steps'?3.2:3;
  const buffer=new AudioBuffer({length:Math.round(duration*rate),sampleRate:rate,numberOfChannels:1});
  const data=buffer.getChannelData(0);
  let wind=0;
  for(let i=0;i<data.length;i++){
    const t=i/rate;
    if(id==='balloon-pop'){
      const env=Math.exp(-t*42);data[i]=(rng(i)*.52+Math.sin((210*t-170*t*t)*Math.PI*2)*.28)*env*Math.min(1,t*1800);
    }else if(id==='thunder'){
      wind=wind*.975+rng(i)*.025;data[i]=wind*.95*Math.min(1,t*30)*Math.exp(-t*.8)+rng(i)*.12*Math.exp(-t*11);
    }else if(id==='metal-step'){
      const env=Math.exp(-t*13);data[i]=env*(Math.sin(t*2*Math.PI*190)*.13+Math.sin(t*2*Math.PI*734)*.085+Math.sin(t*2*Math.PI*1197)*.035+rng(i)*.2*Math.exp(-t*50));
    }else if(id==='storm-wind'){
      wind=wind*.985+rng(i)*.015;data[i]=wind*(.7+.28*Math.sin(t*.83))+(rng(i)*.025);
    }else if(id==='city-rain'){
      const noise=rng(i);
      wind=wind*.991+noise*.009;
      const drizzle=(noise-wind)*.040;
      const engine=Math.sin(t*2*Math.PI*53+Math.sin(t*.83)*1.7)*.031*(.52+.45*Math.cos(t*.87));
      data[i]=drizzle+wind*.45+engine;
    }else if(id==='whip'){
      const arc=Math.pow(Math.max(0,Math.sin(t/duration*Math.PI)),2.5);
      wind=wind*.79+rng(i)*.21;
      data[i]=arc*(wind*.47+Math.sin((91*t+32*t*t)*Math.PI)*.053);
    }else if(id==='reveal'){
      const env=Math.min(1,t*145)*Math.exp(-t*4.4);
      data[i]=env*(Math.sin((63*t+9*(1-Math.exp(-t*7)))*Math.PI*2)*.38+rng(i)*.05);
    }else if(id==='ambience'){
      wind=wind*.993+rng(i)*.007;
      const bird=Math.pow(Math.max(0,Math.cos(t*2.52)),60)*Math.pow(Math.max(0,Math.sin(t*24.8)),4)*Math.sin(2*Math.PI*(t*1420+Math.sin(t*20)*8));
      data[i]=wind*1.8+.021*bird+.012*Math.sin(t*158)*Math.sin(t*1.62);
    }else if(id==='steps'){
      const hit=(t+.045)%.203;
      const env=Math.exp(-hit*46)*Math.min(1,hit*400);
      data[i]=(Math.sin(2*Math.PI*(58*hit+1.5*Math.sin(hit*45)))*.19+rng(i)*.26)*env;
    }else if(id==='bus'){
      const env=clamp(t*2,0,1)*(1-clamp((t-2.1)*.8,0,.9));
      const tone=2*Math.PI*(t*48+t*(1-Math.exp(-t*2))*20);
      const horn=t-1.79;
      const honk=horn>=0&&horn<.41?Math.sin(horn*Math.PI/.41)**.6*(Math.sin(horn*2225)+.33*Math.sin(horn*2742))*.18:0;
      data[i]=(Math.sin(tone)*.22+Math.sin(tone*2.002)*.1+Math.sin(tone*3.02)*.048)*env+honk;
    }
  }
  builtin.set(id,buffer);
  return buffer;
}
export class Sound {
  context?:AudioContext;
  private sources:AudioBufferSourceNode[]=[];
  private buffers=new Map<string,AudioBuffer>();
  private waveCache=new WeakMap<AudioBuffer,number[]>();
  error:(message:string)=>void=()=>{};
  async load(project:Project,strict=false){
    for(const clip of project.clips.filter(c=>c.track==='audio')){
      const source=clip.source;
      if(!source)continue;
      try{
        if(source.startsWith('builtin:')){
          if(!['ambience','steps','bus','city-rain','whip','reveal','balloon-pop','thunder','metal-step','storm-wind'].includes(source.slice(8)))throw new Error('Unknown built-in sound');
          this.buffers.set(source,synth(source.slice(8)));continue;
        }
        const asset=project.assets[source];if(!asset||asset.type!=='audio')throw new Error('Missing audio. Import its source again.');
        if(!decoded.has(asset.data)){
          const promise=(async()=>{const context=new OfflineAudioContext(2,1,rate);return context.decodeAudioData(await (await fetch(asset.data)).arrayBuffer());})();
          decoded.set(asset.data,promise);promise.catch(()=>decoded.delete(asset.data));
        }
        this.buffers.set(source,await decoded.get(asset.data)!);
      }catch(err){
        const msg=`${clip.name}: ${(err as Error).message}`;
        if(strict)throw new Error(msg);this.error(msg);
      }
    }
  }
  async unlock(){
    this.context??=new AudioContext();
    if(this.context.state==='suspended')await this.context.resume();
  }
  stop(){
    for(const node of this.sources){try{node.stop();}catch{} node.disconnect();}
    this.sources=[];
  }
  play(project:Project,time:number,until=project.duration){
    this.stop();
    const context=this.context;if(!context||context.state!=='running')return;
    const base=context.currentTime;
    for(const clip of project.clips){
      if(clip.track!=='audio'||clip.mute||clip.end<=time||clip.start>=until||!clip.source)continue;
      const buffer=this.buffers.get(clip.source);if(!buffer)continue;
      const from=Math.max(time,clip.start),offset=(clip.offset||0)+from-clip.start,end=Math.min(clip.end,until,from+buffer.duration-offset);
      if(end<=from)continue;
      const node=context.createBufferSource(),gain=context.createGain(),start=base+from-time;
      node.buffer=buffer;node.connect(gain);gain.connect(context.destination);
      const markers=[from,clip.start+(clip.fadeIn||0),clip.end-(clip.fadeOut||0),end].filter(t=>t>=from&&t<=end).sort((a,b)=>a-b);
      gain.gain.setValueAtTime(level(clip,from),start);
      for(const t of markers)gain.gain.linearRampToValueAtTime(level(clip,t),base+t-time);
      node.start(start,offset,end-from);node.onended=()=>{gain.disconnect();node.disconnect();};this.sources.push(node);
    }
    return base;
  }
  waveform(source?:string){
    const buffer=source?this.buffers.get(source):undefined;if(!buffer)return [];
    const existing=this.waveCache.get(buffer);if(existing)return existing;
    const d=buffer.getChannelData(0),peaks:number[]=[];
    for(let i=0;i<120;i++){
      const start=Math.floor(i*d.length/120),end=Math.floor((i+1)*d.length/120);
      let peak=0;
      for(let j=start;j<end;j+=Math.max(1,Math.floor((end-start)/300)))peak=Math.max(peak,Math.abs(d[j]));
      peaks.push(peak);
    }
    const max=Math.max(.04,...peaks);
    const packed=peaks.map(p=>p/max);this.waveCache.set(buffer,packed);return packed;
  }
  speech(project:Project,time:number){
    for(const c of project.clips){
      if(c.track!=='audio'||!c.name.toLowerCase().includes('dialogue')||c.mute||time<c.start||time>=c.end||!c.source)continue;
      const b=this.buffers.get(c.source);if(!b)continue;
      const i=Math.round((time-c.start+(c.offset||0))*b.sampleRate),data=b.getChannelData(0);
      let amp=0;
      for(let k=Math.max(0,i-480);k<Math.min(data.length,i+480);k+=16)amp=Math.max(amp,Math.abs(data[k]));
      if(amp*level(c,time)>.058)return true;
    }return false;
  }
  mix(project:Project,first:number,frames:number,fps=30){
    const length=Math.round(frames/fps*rate),start=first/fps;
    const output=new AudioBuffer({length,sampleRate:rate,numberOfChannels:2});
    const out=[output.getChannelData(0),output.getChannelData(1)];
    for(const clip of project.clips){
      if(clip.track!=='audio'||clip.mute||!clip.source)continue;
      const source=this.buffers.get(clip.source);if(!source)continue;
      const src=[source.getChannelData(0),source.getChannelData(Math.min(1,source.numberOfChannels-1))];
      const begin=Math.max(0,Math.ceil((clip.start-start)*rate));
      const end=Math.min(length,Math.ceil((clip.end-start)*rate));
      const ratio=source.sampleRate/rate;
      for(let i=begin;i<end;i++){
        const time=start+i/rate,x=((start-clip.start+(clip.offset||0))*rate+i)*ratio,j=Math.floor(x),fraction=x-j;
        if(j<0||j>=source.length)continue;
        const gain=level(clip,time);
        for(let ch=0;ch<2;ch++)out[ch][i]+=gain*(src[ch][j]*(1-fraction)+(src[ch][j+1]||0)*fraction);
      }
    }
    for(const channel of out)for(let i=0;i<channel.length;i++)channel[i]=clamp(channel[i],-1,1);
    return output;
  }
}
function level(c:Clip,t:number){
  const x=c.fadeIn?clamp((t-c.start)/c.fadeIn,0,1):1,y=c.fadeOut?clamp((c.end-t)/c.fadeOut,0,1):1;
  return (c.volume??1)*Math.min(x,y);
}
