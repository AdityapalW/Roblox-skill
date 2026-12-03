import { BufferTarget,CanvasSource,EncodedAudioPacketSource,EncodedPacket,Mp4OutputFormat,Output,StreamTarget,WebMOutputFormat,canEncodeAudio,canEncodeVideo } from 'mediabunny';
import { Sound } from './audio';
import { ratioNumber, type Project } from './project';
import { dimensions } from './film-format';
import { Stage } from './stage';

export type ExportOptions={start:number;end:number;resolution:720|1080;captions:boolean;format:'Auto'|'MP4'|'WebM';writable?:FileSystemWritableFileStream};
export function paintCaption(context:CanvasRenderingContext2D,caption:string,width:number,height:number,style:Project['captionStyle']='Classic',centre?:number){
  if(!caption)return;
  if(style==='Bold Mixed'){paintBoldMixed(context,caption,width,height,centre);return;}
  const size=Math.round(width*.044);
  context.font=`700 ${size}px Poppins, sans-serif`;context.textAlign='center';context.textBaseline='middle';
  const lines:string[]=[];let line='';
  for(const word of caption.split(' ')){const candidate=(line+' '+word).trim();if(line&&context.measureText(candidate).width>width*.86){lines.push(line);line=word;}else line=candidate;}if(line)lines.push(line);
  context.lineJoin='round';context.strokeStyle='#080d15';context.lineWidth=size*.16;context.shadowColor='#000a';context.shadowBlur=size*.13;context.shadowOffsetY=2;
  lines.forEach((text,i)=>{const y=height*(centre??.663)+(i-(lines.length-1)/2)*size*1.17;context.strokeText(text,width/2,y);context.fillStyle='#fffdf4';context.fillText(text,width/2,y);const words=text.split(' ');let x=(width-context.measureText(text).width)/2;for(const word of words){const clean=word.replace(/[^A-Z0-9]/g,'');if(/^(MISSING|REMEMBER|CLOCK|CLOCKS|MEMORIES|MUSIC|BOX|TWELVE)$/.test(clean)||/^(GONE|NEVER|DISAPPEARED|FORGOTTEN|SISTER)$/.test(clean)){context.textAlign='left';context.fillStyle=/^(GONE|NEVER|DISAPPEARED|FORGOTTEN|SISTER)$/.test(clean)?'#f04c4b':'#f6df44';context.fillText(word,x,y);context.textAlign='center';}x+=context.measureText(word+' ').width;}});
  context.shadowBlur=0;context.shadowOffsetY=0;
}
// Large mixed-case word captions (one to three words), white fill, heavy black outline and soft drop shadow.
function paintBoldMixed(context:CanvasRenderingContext2D,caption:string,width:number,height:number,centre?:number){
  const size=Math.round(width*.0915);context.save();
  context.font=`700 ${size}px Poppins, sans-serif`;context.textAlign='center';context.textBaseline='middle';context.lineJoin='round';
  const y=height*(centre??.672),x=width/2;
  context.shadowColor='#000c';context.shadowBlur=size*.12;context.shadowOffsetY=size*.05;
  context.strokeStyle='#000';context.lineWidth=size*.2;context.strokeText(caption,x,y);
  context.shadowColor='transparent';context.fillStyle='#ffffff';context.fillText(caption,x,y);
  context.restore();
}
class FilmAudio {
  source:EncodedAudioPacketSource;
  private encoder:AudioEncoder;
  private pending:Promise<void>=Promise.resolve();
  private failure?:Error;
  constructor(codec:'aac'|'opus',private length:number,bitrate:number){
    this.source=new EncodedAudioPacketSource(codec);
    this.encoder=new AudioEncoder({
      output:(chunk,meta)=>{
        const packet=EncodedPacket.fromEncodedChunk(chunk);
        const start=packet.timestamp;
        const duration=Math.min(packet.duration,this.length-start);
        if(duration<=0)return;
        if(codec==='aac'&&meta?.decoderConfig&&(!meta.decoderConfig.description||meta.decoderConfig.description.byteLength<2)){
          // AudioSpecificConfig for AAC-LC, 48 kHz, stereo.
          meta.decoderConfig.description=new Uint8Array([0x11,0x90]);
        }
        this.pending=this.pending.then(()=>this.source.add(packet.clone({duration}),meta)).catch(error=>{this.failure??=error;});
      },
      error:error=>{this.failure??=error;},
    });
    this.encoder.configure({codec:codec==='aac'?'mp4a.40.2':'opus',sampleRate:48000,numberOfChannels:2,bitrate});
  }
  async add(buffer:AudioBuffer,time:number){
    await this.pending;
    if(this.failure)throw this.failure;
    while(this.encoder.encodeQueueSize>2){
      await new Promise<void>(resolve=>this.encoder.addEventListener('dequeue',()=>resolve(),{once:true}));
      if(this.failure)throw this.failure;
    }
    const data=new Float32Array(buffer.length*2);
    buffer.copyFromChannel(data.subarray(0,buffer.length),0);
    buffer.copyFromChannel(data.subarray(buffer.length),1);
    const sample=new AudioData({format:'f32-planar',sampleRate:buffer.sampleRate,numberOfFrames:buffer.length,numberOfChannels:2,timestamp:Math.round(time*1e6),data});
    try{this.encoder.encode(sample);}finally{sample.close();}
  }
  async finalize(){
    await this.encoder.flush();await this.pending;
    if(this.failure)throw this.failure;
    this.encoder.close();this.source.close();
  }
  close(){if(this.encoder.state!=='closed')this.encoder.close();}
}
export async function renderMovie(liveStage:Stage,liveSound:Sound,liveProject:Project,options:ExportOptions,signal:AbortSignal,progress:(n:number,total:number,stage:string)=>void){
  const project=structuredClone(liveProject),sound=new Sound();
  const fps=30,first=Math.round(options.start*fps),end=Math.round(options.end*fps),frames=end-first;
  if(frames<1||first<0||options.end>project.duration+.00001)throw new Error('Choose a range of at least one frame inside the project.');
  const [width,height]=dimensions(project,options.resolution);
  const bitrate=options.resolution===1080?9_000_000:5_000_000;
  if(!options.writable&&frames/fps*bitrate/8>230_000_000)throw new Error('For this range, enable writing to a file, lower the resolution, or choose a shorter range.');
  progress(0,frames,'Checking encoders');
  if(!('VideoEncoder' in window)||!('AudioEncoder' in window))throw new Error('This browser has no WebCodecs encoders. Open the studio in desktop Chrome or Edge on HTTPS or localhost.');
  const audioConfig={sampleRate:48000,numberOfChannels:2,bitrate:160000};
  const videoConfig={width,height,bitrate};
  const mp4=options.format!=='WebM'&&await canEncodeVideo('avc',videoConfig)&&await canEncodeAudio('aac',audioConfig);
  if(options.format==='MP4'&&!mp4)throw new Error('H.264 and AAC are unavailable. Choose WebM or use an MP4-capable browser.');
  const webm=!mp4&&await canEncodeVideo('vp9',videoConfig)&&await canEncodeAudio('opus',audioConfig);
  const vp8=!mp4&&!webm&&await canEncodeVideo('vp8',videoConfig)&&await canEncodeAudio('opus',audioConfig);
  if(!mp4&&!webm&&!vp8)throw new Error('No compatible video and audio encoder pair. Try desktop Chrome, 720p, or another browser.');
  const stage=new Stage(document.createElement('div'),project);
  await document.fonts.ready;await stage.ready();await sound.load(project,true);signal.throwIfAborted();
  const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
  const context=canvas.getContext('2d',{alpha:false})!;
  const target=options.writable?new StreamTarget(new WritableStream({
    async write(chunk){await options.writable!.write({type:'write',position:chunk.position,data:chunk.data});},
    close:()=>options.writable!.close(),abort:reason=>options.writable!.abort(reason),
  }),{chunked:true}):new BufferTarget();
  const output=new Output({format:mp4?new Mp4OutputFormat({fastStart:options.writable?'fragmented':'in-memory'}):new WebMOutputFormat(),target});
  const video=new CanvasSource(canvas,{codec:mp4?'avc':webm?'vp9':'vp8',bitrate,keyFrameInterval:2});
  const audio=new FilmAudio(mp4?'aac':'opus',frames/fps,audioConfig.bitrate);
  output.addVideoTrack(video,{frameRate:fps});output.addAudioTrack(audio.source);
  const renderer=Stage.exportRenderer();
  renderer.setSize(width,height,false);
  try {
    stage.quality(project.quality,true);
    await output.start();
    const chunk=fps;
    // Per-stage timing (ms), read by scripts/render.mjs through window.__perf for the render log.
    const gl=renderer.getContext(),dbg=gl.getExtension('WEBGL_debug_renderer_info');
    const perf={gpu:String(dbg?gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER)),frames:0,evaluate:0,draw:0,copy:0,encode:0,audio:0,wall:0};
    (window as any).__perf=perf;const t0=performance.now();let m=0;
    for(let i=0;i<frames;i++){
      if(i%chunk===0){
        signal.throwIfAborted();
        m=performance.now();await audio.add(sound.mix(project,first+i,Math.min(chunk,frames-i),fps),i/fps);perf.audio+=performance.now()-m;
      }
      const time=(first+i)/fps;
      m=performance.now();stage.evaluate(time,false);perf.evaluate+=performance.now()-m;
      m=performance.now();stage.drawFilm(renderer,time,ratioNumber(project.ratio));if((window as any).__syncProbe)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,new Uint8Array(4));perf.draw+=performance.now()-m;
      m=performance.now();context.drawImage(renderer.domElement,0,0,width,height);
      const caption=stage.evaluation.caption(time);
      if(caption&&options.captions)paintCaption(context,caption,width,height,project.captionStyle,project.captionY);
      perf.copy+=performance.now()-m;
      m=performance.now();await video.add(i/fps,1/fps,{keyFrame:i%(fps*2)===0});perf.encode+=performance.now()-m;
      perf.frames=i+1;perf.wall=performance.now()-t0;if(i===0||i===frames-1)(perf as any)[i?'heapEnd':'heapStart']=(performance as any).memory?.usedJSHeapSize;
      if(i%3===0||i===frames-1){
        progress(i+1,frames,'Rendering frames');
        await new Promise(r=>setTimeout(r,0));signal.throwIfAborted();
      }
    }
    video.close();await audio.finalize();signal.throwIfAborted();
    progress(frames,frames,'Finalizing container');await output.finalize();
    return {extension:mp4?'mp4':'webm',blob:target instanceof BufferTarget?new Blob([target.buffer!],{type:mp4?'video/mp4':'video/webm'}):undefined};
  } catch(error){
    audio.close();await output.cancel().catch(()=>{});
    throw error;
  } finally {stage.release(renderer);renderer.dispose();renderer.forceContextLoss();stage.quality(project.quality);stage.dispose();}
}
