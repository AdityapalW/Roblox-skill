// Kit side of the look test: the roblox-shorts runtime, untouched, playing look-test/kit_shots.js.
// The parent page drives it through window.render(t) once window.READY is set.
import { boot } from '@kit/runtime.js';
import build from '../look-test/kit_shots.js';
boot(build, { base: new URL('/look-test/', location.href), mood: 'day' }).catch(e => { window.ERROR = String(e?.stack || e); document.body.textContent = window.ERROR; document.body.style.color = '#f66'; });
