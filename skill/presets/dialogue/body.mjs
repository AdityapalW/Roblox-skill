// Emit ordinary engine keys through the episode's K(seconds, who, options).
// hit is the stressed word onset. Leave the settled pose in place until the next cue.
export function dialogue(K, who, hit, {
  move = 'explain', side = 'r', face, base = {}, strength = 1, locked = []
} = {}) {
  const right = side === 'r', sign = right ? 1 : -1, other = right ? 'l' : 'r'
  // head pitch, head tilt, chest pitch, chest turn, lead arm forward/out, opposite arm forward
  const poses = {
    explain: [.12, -.08, .09, .16, 1.05, .23, .12],
    question: [-.13, .21, .06, -.12, .72, .54, .46],
    insist: [.22, -.06, .18, .23, 1.44, .09, .06],
    notice: [-.08, .06, -.04, .12, 0, 0, 0],
    listen: [.13, .09, .04, .04, 0, 0, 0]
  }
  if (!Object.hasOwn(poses, move) || !['r','l'].includes(side) ||
      !Number.isFinite(hit) || hit < .22 || !(strength >= 0 && strength <= 1.25))
    throw new RangeError('Invalid dialogue cue')
  const [pitch, tilt, lean, turn, forward, out, support] = poses[move]
  function key(offset, blend, head, chest, arm) {
    const pose = { ...base }
    function add(channel, amount) {
      if (amount && !locked.includes(channel)) pose[channel] = (base[channel] ?? 0) + amount * strength
    }
    add('hX', pitch * head)
    add('hZ', sign * tilt * head)
    add('lean', lean * chest)
    add('tw', sign * turn * chest)
    add(side + 'Af', forward * arm)
    add(side + 'Ao', out * arm)
    add(other + 'Af', support * arm)
    K(hit + offset, who, { pose, blend })
  }
  if (move === 'notice') {
    key(-.22, .10, -3.5, -.6, 0)
  } else {
    key(-.22, .09, -.32, -.22, 0)
  }
  key(-.12, .08, 1, .52, .35)
  key(-.04, .08, .88, 1, 1)
  if (face) K(hit, who, { face })
  key(.14, .19, .42, .45, .56)
}
