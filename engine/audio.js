// Sound for the preview: the music bed and the sound effects of an episode, played with Web Audio in step with the
// picture. Drafts are silent of voice; the final mix (render step) levels music and effects against the voice.
// Episode file:
//   "sound":  { "music": "background_loop" | null, "under": 12, "voice": "/episodes/<id>/voice/voice.wav" }     music file in public/audio/music, dB under the voice
//   "sounds": [{ "at": <time>, "sfx": "pop", "db": -6 }]             effect files in public/audio/sfx (tools/make_sfx.py)
export const SFX = ['boom', 'clink', 'plop', 'pop', 'whoosh', 'thud', 'ding', 'squeak', 'splash', 'heartbeat', 'knock', 'lampoff', 'chain', 'scrape', 'tink', 'tink2', 'tinkrev',   // tink*: tools/make_tink.py
  'thunder', 'starfall', 'blast', 'wind', 'rustle', 'rattle', 'crickets', 'creak', 'eerie', 'whistle1', 'whistle2', 'whistle3', 'steps',   // tools/make_sfx_echoes.py
  'penscratch', 'stamp', 'jointclick', 'paperpeel', 'cardoor'];   // tools/make_sfx_ep3.py
export const MUSIC = ['background_loop'];
const gain = db => 10 ** (db / 20);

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
      const ep = engine.episode, music = ep.sound?.music === undefined ? MUSIC[0] : ep.sound.music, token = (audio.token = {});
      const voice = ep.sound?.voice ? await buffer(ep.sound.voice) : null;   // the final narration (tools/voice.py), when the episode has one
      const [bed, ...fx] = await Promise.all([music ? buffer(`/audio/music/${music}.mp3`) : null, ...engine.sounds.map(s => buffer(`/audio/sfx/${s.sfx}.wav`))]);
      if (audio.token !== token) return;   // stopped or restarted while loading
      const now = ctx.currentTime + 0.03;
      // preview levels: no voice to measure against, so the bed sits at a fixed quiet level and effects at their own dB
      if (bed) start(bed, now, t % bed.duration, gain(-6 - (ep.sound?.under ?? 12)), true);
      if (voice && t < voice.duration) start(voice, now, t, gain(-3));
      engine.sounds.forEach((s, i) => { if (s.t + fx[i].duration > t) start(fx[i], now + Math.max(0, s.t - t), Math.max(0, t - s.t), gain(s.db ?? -6)); });
      audio.scheduled = playing.length;
    },
    async preview(name) { ctx ??= new AudioContext(); await ctx.resume(); start(await buffer(`/audio/sfx/${name}.wav`), ctx.currentTime, 0, gain(-6)); },
  };
  return audio;
}
