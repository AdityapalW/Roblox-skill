// A cast member wears a library hair in place of the hair their GLB came with:  cast: { hero: { id, hair, hairColor } }
// Hair models are built in assets/src/hair/ in HEAD units (head cube width = 1) with grip.at = the head centre.
// The hair is parented to the head bone, so it follows every head move. Outfits are untouched.
import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { propLibrary } from './props.js';

const loader = new GLTFLoader(), NAME = 'wardrobe-head-hair';   // the studio wardrobe leaves `wardrobe-head-*` pieces alone
const HEAD = 1.2, CENTRE = [0, 0.50, 0];                        // the cast head in its bone's own units: width, and neck pivot → head centre (the face decal sits 0.1 lower)

// k (opt-in, cast `hairScale`, ep8 2026-12-14): head-bone units differ between rigs; jessica's head bone is 3.14x smaller than liam's, so
// library hair came out tiny and sunk into her neck. k scales the hair and its offset together; 1 (the default) changes nothing.
export async function wearHair(actor, id, color, k = 1) {
  const head = actor.rig.bones.get('head')?.bone; if (!head) return;
  const sig = `${id || ''}|${color || ''}|${k}`; if (head.userData.hairSig === sig) return;
  head.getObjectByName(NAME)?.removeFromParent();
  const own = []; const fitted = head.getObjectByName('wardrobe-head-fitted');
  const insideFitted = o => { for (let node=o;node;node=node.parent) if (node===fitted) return true; return false; };
  head.traverse(o => { if (o.isMesh && !insideFitted(o) && o.name !== 'face' && !o.material?.transparent && !/glass|lens|eye|mouth|brow/i.test(o.name + ' ' + (o.parent?.name || ''))) own.push(o); });
  for (const o of own) { o.userData.hairWasVisible ??= o.visible; o.visible = id ? false : o.userData.hairWasVisible; }
  head.userData.hairSig = sig; if (!id) return;
  const entry = (await propLibrary())[id]; if (!entry) throw new Error(`cast "${actor.name}": no hair "${id}" in the library`);
  const model = (await loader.loadAsync(entry.url)).scene, at = entry.grip?.at || [0, 0, 0], g = new T.Group(); g.name = NAME;
  model.traverse(m => { if (!m.isMesh) return; m.castShadow = true; m.receiveShadow = true; if (color) { const base = new T.Color(color); m.material = m.material.clone(); m.material.color.copy(/crease/.test(m.material.name) ? base.multiplyScalar(0.82) : base); } });
  g.add(model); g.scale.setScalar(HEAD * k); g.position.set((CENTRE[0] - at[0] * HEAD) * k, (CENTRE[1] - at[1] * HEAD) * k, (CENTRE[2] - at[2] * HEAD) * k);
  head.add(g);
}
