// Look test, kit side: the same script and shot list as studio_episode.json, on the kit's code-built v2 town.
export default async function build(K) {
  const { W } = K;
  const map = await K.map({ map: 'suburb2' });
  const [mx, mz] = map.marks.MAIN_STREET;
  const t = { me: W("then there's me"), wave: W('i wave at'), mia: W('mia says'), today: W('today') };

  const hero = K.lead({ name: 'hero', at: [mx - 2.2, mz], ry: 0, face: 'happy' });
  const mia = K.actor({ name: 'mia', body: 'female', at: [mx + 2.2, mz], ry: 0, shirt: '#d9548a', pants: '#31456b', outfit: 'hoodie',
    acc: ['hair'], hairStyle: 'red', face: 'smile' });

  hero.key(t.me, { pose: 'wave', face: 'grin' });
  hero.key(t.mia, { pose: 'idle', face: 'happy' });
  hero.key(t.today, { face: 'shock' });
  mia.key(t.me, { ry: -0.9, face: 'suspicious' });
  mia.key(t.mia, { ry: 0, face: 'confused' });
  mia.key(t.today, { ry: 0, pose: 'wave', face: 'happy' });

  K.shot(0,       { on: hero, off: [2.2, -2.2, 0], dist: 30, yaw: 0.25, pitch: 0.08, move: 'push' });
  K.shot(t.me,    { on: hero, off: [0, -1.6, 0], dist: 15, yaw: -0.2, pitch: 0.04, move: 'push' });
  K.shot(t.wave,  { on: hero, dist: 7, yaw: 0.15, move: 'push' });
  K.shot(t.mia,   { on: mia, dist: 4.6, yaw: -0.15, move: 'push' });
  K.shot(t.today, { on: mia, off: [-2.2, -1.6, 0], dist: 20, yaw: 0.45, pitch: 0.04, move: 'push' });
}
