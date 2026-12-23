// Only Laura's named morph targets opt into this controller.
export function lauraFace(root) {
  const parts = [];
  root.traverse(o => {
    if (o.name.startsWith('Laura_') && o.morphTargetDictionary)
      parts.push([o.morphTargetInfluences, Object.entries(o.morphTargetDictionary), o.name.startsWith('Laura_L_')]);
  });
  if (!parts.length) return null;
  return (mood, blink) => {
    const closed = blink || ['happy','beaming','asleep','bracing','pain','sneeze','cry'].includes(mood);
    const weights = {
      wide: !closed && ['shock','gasp','panic','caught','o','smitten','greedy'].includes(mood),
      worry: ['worried','sad','cry','caught','sick','panic','pain','hungry'].includes(mood),
      stern: ['angry','determined','yell'].includes(mood),
      sad: ['worried','sad','cry','pain','sick','angry'].includes(mood),
      flat: ['neutral','asleep','determined','bracing'].includes(mood),
      open: ['talk','gasp','shock','o','panic','yell','grin','beaming','sneeze'].includes(mood)
    };
    for (const [values, targets, left] of parts) {
      weights.blink = closed || (left && (mood === 'tease' || mood === 'smug'));
      for (const [label, index] of targets) values[index] = Number(!!weights[label]);
    }
  };
}
