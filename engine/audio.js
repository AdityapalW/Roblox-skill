// Sound for the preview: the music bed and the sound effects of an episode, played with Web Audio in step with the
// picture. Drafts are silent of voice; the final mix (render step) levels music and effects against the voice.
// Episode file:
//   "sound":  { "music": "background_loop" | null, "under": 12, "voice": "/episodes/<id>/voice/voice.wav" }     music file in public/audio/music, dB under the voice
//   music bed (2026-12-14, ep7; when present it replaces music/under):
//   "sound": { "beds": [{ "file": "/episodes/<id>/music/x.mp3" | "<name in public/audio/music>", "at": 0, "offset": 0, "db": -18,
//              "fadeIn": 1, "fadeOut": 2, "end": <film seconds; default the end>, "loop": true }, ...more clips] }   ("bed": {...} = one clip)
//   at: where in the film it starts; offset: how far into the file it starts; db: its level (the voice plays at about -3).
//   "sounds": [{ "at": <time>, "sfx": "pop", "db": -6 }]             effect files in public/audio/sfx (tools/make_sfx.py)
export const SFX = [
  'ep7-fire-roar', 'ep7-fire-swallow', 'ep7-star-dies', 'ep7-bells', 'ep7-armour-steps', 'ep7-crowd-roar', 'ep7-crowd-laugh', 'ep7-wind', 'ep7-cloth', 'ep7-broom', 'ep7-low-drone', // Star Square · Episode 7
  'boom', 'clink', 'plop', 'pop', 'whoosh', 'thud', 'ding', 'squeak', 'splash', 'heartbeat', 'knock', 'lampoff', 'chain', 'scrape', 'tink', 'tink2', 'tinkrev',   // tink*: tools/make_tink.py
  'thunder', 'starfall', 'blast', 'wind', 'rustle', 'rattle', 'crickets', 'creak', 'eerie', 'whistle1', 'whistle2', 'whistle3', 'steps',   // tools/make_sfx_echoes.py
  'penscratch', 'stamp', 'jointclick', 'paperpeel', 'cardoor',   // tools/make_sfx_ep3.py
  'matchstrike', 'flamepuff', 'bark', 'lowhit',   // tools/make_sfx_ep4.py
  'hosespray', 'busaway',   // tools/make_sfx_ep5.py
  'stonechip', 'stonegrind', 'giantstep', 'drone', 'cough1', 'cough2', 'cough3', 'coughweak', 'humtune', 'humlow', 'lockclick', 'sparkfizz', 'murmur', 'clapping', 'splinter', 'clatter', 'lullaby', 'lullabylow', 'lullabybox', 'treecreak', 'rooftear'];   // tools/make_sfx_ep6.py
export const MUSIC = ['background_loop'];
const gain = db => 10 ** (db / 20);
export const musicUrl = f => f.startsWith('/') ? f : `/audio/music/${f}.mp3`;
// the episode's audio clips (music beds and any other audio): "beds": [...], or one "bed", or the old music + under turned into one
export function musicBeds(ep, duration) {
  const s = ep.sound || {}, old = s.music === undefined ? MUSIC[0] : s.music;
  const list = s.beds ?? (s.bed ? [s.bed] : old ? [{ file: old, db: -6 - (s.under ?? 12), loop: true }] : []);
  return list.filter(b => b && b.file).map(b => ({ at: 0, offset: 0, db: -18, fadeIn: 0, fadeOut: 0, loop: true, ...b, end: b.end ?? duration }));
}
export const musicBed = (ep, duration) => musicBeds(ep, duration)[0] ?? null;

export function createAudio() {
  let ctx, playing = [];
  const buffers = new Map();
  const buffer = url => { if (!buffers.has(url)) buffers.set(url, fetch(url).then(r => { if (!r.ok) throw new Error('missing sound ' + url); return r.arrayBuffer(); }).then(b => ctx.decodeAudioData(b))); return buffers.get(url); };
  const start = (buf, when, offset, level, loop = false) => { const s = ctx.createBufferSource(), g = ctx.createGain(); s.buffer = buf; s.loop = loop; g.gain.value = level; s.connect(g).connect(ctx.destination); s.start(when, offset); playing.push(s); return s; };
  const audio = {
    scheduled: 0,
    stop() { for (const s of playing) try { s.stop(); } catch {} playing = []; audio.scheduled = 0; },
    // play the episode's sound from time t (seconds). Call from a click or key press: browsers only start audio on one.
    async play(engine, t) {
      ctx ??= new AudioContext(); await ctx.resume(); audio.stop();
      const ep = engine.episode, beds = musicBeds(ep, engine.duration), token = (audio.token = {});
      const voice = ep.sound?.voice ? await buffer(ep.sound.voice) : null;   // the final narration (tools/voice.py), when the episode has one
      const bedBufs = await Promise.all(beds.map(b => buffer(musicUrl(b.file)).catch(() => null))), fx = await Promise.all(engine.sounds.map(s => buffer(`/audio/sfx/${s.sfx}.wav`)));
      if (audio.token !== token) return;   // stopped or restarted while loading
      const now = ctx.currentTime + 0.03;
      // preview levels: no voice to measure against, so the bed sits at a fixed quiet level and effects at their own dB
      beds.forEach((bed, bi) => { const bedBuf = bedBufs[bi];
      if (bedBuf && t < bed.end) {   // each clip: from `at` (film) and `offset` (file), looped or once, with its fades, stopping at `end`
        const D = bedBuf.duration, off = Math.min(bed.offset, D - 0.01), into = Math.max(0, t - bed.at), span = D - off;
        if (bed.loop || into < span) {
          const src = ctx.createBufferSource(), g = ctx.createGain(); src.buffer = bedBuf; src.loop = !!bed.loop; src.loopStart = off; src.loopEnd = D;
          const when = now + Math.max(0, bed.at - t), pos = off + (bed.loop ? into % span : into), level = gain(bed.db);
          const env = ft => Math.max(0, Math.min(1, bed.fadeIn > 0 ? (ft - bed.at) / bed.fadeIn : 1, bed.fadeOut > 0 ? (bed.end - ft) / bed.fadeOut : 1));
          const ctxAt = ft => now + (ft - t), from = Math.max(t, bed.at);
          g.gain.setValueAtTime(level * env(from), ctxAt(from));
          if (bed.fadeIn > 0 && from < bed.at + bed.fadeIn) g.gain.linearRampToValueAtTime(level, ctxAt(bed.at + bed.fadeIn));
          if (bed.fadeOut > 0) { const f0 = Math.max(from, bed.end - bed.fadeOut); g.gain.setValueAtTime(level * env(f0), ctxAt(f0)); g.gain.linearRampToValueAtTime(0, ctxAt(bed.end)); }
          src.connect(g).connect(ctx.destination); src.start(when, pos); src.stop(ctxAt(bed.end)); playing.push(src);
        }
      } });
      const vAt = ep.sound?.voiceAt ?? 0;   // voiceAt (ep9-recut hook, opt-in): the narration starts that many seconds into the film
      if (voice && t < vAt + voice.duration) start(voice, now + Math.max(0, vAt - t), Math.max(0, t - vAt), gain(-3));
      engine.sounds.forEach((s, i) => { if (s.t + fx[i].duration > t) start(fx[i], now + Math.max(0, s.t - t), Math.max(0, t - s.t), gain(s.db ?? -6)); });
      audio.scheduled = playing.length;
    },
    async preview(name) { ctx ??= new AudioContext(); await ctx.resume(); start(await buffer(`/audio/sfx/${name}.wav`), ctx.currentTime, 0, gain(-6)); },
  };
  return audio;
}
