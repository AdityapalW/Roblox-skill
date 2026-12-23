// Both directors use the existing cinematic engine lifecycle.
export {direct as beatEdit} from './beat-edit/perform.js'
export {direct as animeFight} from './anime-fight/direct.js'
export {walk,arm,solve} from './anime-fight/body.js'
export {mantle} from './anime-fight/mantle.js'
export {horizons} from './anime-fight/horizons.js'

// Supply measured beat times in seconds to retime a motif cycle for another track.
export function beatShots(template, times=template.shots.map(s=>s.at)){
 if(!times.length || times[0]!==0 || times.some((t,i)=>!Number.isFinite(t)||(i>0&&t<=times[i-1])))
   throw new RangeError('Start at zero and use increasing cut times in seconds')
 return times.map((at,i)=>({...structuredClone(template.shots[i%template.shots.length]),at}))
}
