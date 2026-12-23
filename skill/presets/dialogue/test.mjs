import { dialogue } from './body.mjs'
import { Track } from '../../../engine/kit/pose.js'
import assert from 'node:assert/strict'

for (const move of ['notice','listen','explain','insist','question']) {
  for (const side of ['r','l']) {
    const base = { sit: 1, rAf: .7 }
    const p = new Track(base), f = new Track('neutral', true)
    dialogue((t,w,k) => k.pose ? p.add(t,k.pose,k.blend) : f.add(t,k.face),
      'a', 1, { move, side, base, locked: ['rAf'], face: 'shock' })
    const samples = Array.from({length:121}, (_,i) => p.at(i/60))
    for (const s of samples) {
      assert.equal(s.sit,1)
      assert.equal(s.rAf,.7)
      assert(Object.values(s).every(Number.isFinite))
    }
    assert.equal(f.at(.99),'neutral')
    assert.equal(f.at(1),'shock')
    if (move === 'notice') assert(p.at(.88).hX > 0 && p.at(1).hX < 0)
    for (let i=120; i>=0; i--) assert.deepEqual(p.at(i/60), samples[i])
  }
}
console.log('10 tracks passed')
