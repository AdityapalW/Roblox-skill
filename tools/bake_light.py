"""Bake a set's light in Blender Cycles into light textures the engine can show (look.fx.bake).

  Blender --background --factory-startup --python-exit-code 1 --python tools/bake_light.py -- assets/sets/<dir> [--size 2048] [--samples 64]

Reads  <dir>/set.json (first model) and <dir>/bake/rig.json (sun, sky, glowing materials per mode).
Writes <dir>/bake/set.glb (the same model plus a second UV set), <dir>/bake/<mode>.png (light, sRGB-encoded, divided
by `scale`) and <dir>/bake/bake.json. The set's own files are not touched. Re-run after the set or the rig changes.
"""
import sys, json, math, time, bpy
import numpy as np
from pathlib import Path
from mathutils import Vector

a = sys.argv[sys.argv.index('--') + 1:]
opt = lambda k, d: type(d)(a[a.index(k) + 1]) if k in a else d
folder = Path(a[0]).resolve(); out = folder / 'bake'
size, samples = opt('--size', 2048), opt('--samples', 64)
rig = json.loads((out / 'rig.json').read_text())
glb = folder / json.loads((folder / 'set.json').read_text())['models'][0]['file']
b = lambda p: Vector((p[0], -p[2], p[1]))   # three.js Y-up -> Blender Z-up

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(glb))
S = bpy.context.scene
meshes = [o for o in S.objects if o.type == 'MESH']
principled = lambda m: next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None) if m.use_nodes else None

# the set's materials glow on their own to fake fill light; real light replaces that
for m in bpy.data.materials:
    if p := principled(m): p.inputs['Emission Strength'].default_value = 0
glass = {}
for name in rig.get('glass', []):   # plain glass must not block the sun
    if (m := bpy.data.materials.get(name)) and (p := principled(m)): glass[m.name] = p.inputs['Alpha'].default_value; p.inputs['Alpha'].default_value = 0

# second UV set: every face gets its own place on one shared sheet
for o in meshes:
    if o.data.users > 1: o.data = o.data.copy()
    uv = o.data.uv_layers
    if not len(uv): uv.new(name='UVMap')
    uv.active = uv.new(name='lightmap'); uv[0].active_render = True
bpy.ops.object.select_all(action='DESELECT')
for o in meshes: o.select_set(True)
bpy.context.view_layer.objects.active = meshes[0]
bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.uv.smart_project(angle_limit=math.radians(66), island_margin=0.003, area_weight=0.0, correct_aspect=True, scale_to_bounds=False)
bpy.ops.uv.select_all(action='SELECT'); bpy.ops.uv.pack_islands(margin=0.002)   # smart_project fills the sheet once per object: pack them all onto one
bpy.ops.object.mode_set(mode='OBJECT')
cells = {}   # check: no two objects may share a place on the sheet
for i, o in enumerate(meshes):
    for u, v in {(int(d.uv[0] * 256), int(d.uv[1] * 256)) for d in o.data.uv_layers['lightmap'].data}: cells.setdefault((u, v), set()).add(i)
shared = sum(len(c) > 1 for c in cells.values()) / len(cells)
print(f'PACK shared_cells={shared:.3f}')
if shared > 0.25: sys.exit('light UVs of different objects overlap')
want = {o.name: np.array([d.uv[:] for d in o.data.uv_layers['lightmap'].data]).mean(0) for o in meshes}

img = bpy.data.images.new('light', size, size, float_buffer=True, alpha=False)
for m in bpy.data.materials:
    if m.use_nodes:
        n = m.node_tree.nodes.new('ShaderNodeTexImage'); n.image = img; n.name = 'bake-target'; m.node_tree.nodes.active = n

S.world = bpy.data.worlds.new('w'); S.world.use_nodes = True
sky = S.world.node_tree.nodes['Background']
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); S.collection.objects.link(sun)
S.render.engine = 'CYCLES'; S.cycles.samples = samples; S.cycles.sample_clamp_indirect = 4
try:   # the graphics chip is several times faster than the processor here; fall back quietly without it
    prefs = bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type = 'METAL'; prefs.get_devices()
    for d in prefs.devices: d.use = True
    S.cycles.device = 'GPU'
except Exception as e: print('CPU bake:', e)
S.render.bake.margin = 8

doc = {'source': glb.name, 'glass': list(glass), 'model': 'set.glb', 'maps': {}, 'lighting': rig.get('lighting', {}), 'default': rig['default']}
for mode, r in rig['modes'].items():
    t0 = time.time()
    sky.inputs[0].default_value = (*r['sky'], 1); sky.inputs[1].default_value = r['skyStrength']
    s = r.get('sun'); sun.hide_render = not s
    if s:
        sun.data.energy = s['energy']; sun.data.color = s['color']; sun.data.angle = math.radians(s['angle'])
        sun.location = b(s['from']); sun.rotation_euler = (-sun.location).to_track_quat('-Z', 'Y').to_euler()
    glow = r.get('glow', {})
    for m in bpy.data.materials:
        if p := principled(m):
            g = glow.get(m.name)
            p.inputs['Emission Strength'].default_value = g['strength'] if g else 0
            if g: p.inputs['Emission Color'].default_value = (*g['color'], 1)
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'DIRECT', 'INDIRECT'}, use_clear=True)
    px = np.empty(size * size * 4, dtype=np.float32); img.pixels.foreach_get(px)
    rgb = np.nan_to_num(px.reshape(size, size, 4)[:, :, :3]).clip(0)
    for _ in range(2):   # bakes are not denoised: average each texel with its lit neighbours (never with empty sheet)
        w = (rgb.max(2, keepdims=True) > 0).astype(np.float32); acc = np.zeros_like(rgb); n = np.zeros_like(w)
        for dy in (-1, 0, 1):
            for dx in (-1, 0, 1): acc += np.roll(rgb * w, (dy, dx), (0, 1)); n += np.roll(w, (dy, dx), (0, 1))
        rgb = np.where(w > 0, acc / np.maximum(n, 1), 0)
    rgb = rgb.reshape(-1, 3)
    scale = min(4.0, max(1.0, float(np.percentile(rgb.max(1), 99.9))))   # above 4 the picture is white anyway; a low ceiling keeps the dark steps fine
    v = (rgb / scale).clip(0, 1); enc = np.where(v <= 0.0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - 0.055)   # sRGB-encode: more steps in the dark
    png = bpy.data.images.new(mode, size, size, alpha=False)
    png.pixels.foreach_set(np.concatenate([enc, np.ones((len(enc), 1))], 1).astype(np.float32).ravel())
    png.filepath_raw = str(out / f'{mode}.png'); png.file_format = 'PNG'; png.save()
    doc['maps'][mode] = {'file': f'{mode}.png', 'scale': round(scale, 4), 'gain': r.get('gain', 1), 'agx': r.get('agx', 1), 'lights': r.get('lights', []), 'show': {k: g['show'] for k, g in glow.items() if 'show' in g}}
    print(f'BAKED {mode} seconds={time.time() - t0:.0f} scale={scale:.2f} mean={rgb.mean():.3f} covered={(rgb.max(1) > 0).mean():.2f}')

for m in bpy.data.materials:
    if m.use_nodes and (n := m.node_tree.nodes.get('bake-target')): m.node_tree.nodes.remove(n)
for name, alpha in glass.items(): principled(bpy.data.materials[name]).inputs['Alpha'].default_value = alpha
bpy.ops.object.select_all(action='DESELECT')
for o in meshes: o.select_set(True)
bpy.ops.export_scene.gltf(filepath=str(out / 'set.glb'), export_format='GLB', use_selection=True, export_cameras=False, export_lights=False)
(out / 'bake.json').write_text(json.dumps(doc, indent=1))

# check: the exported file must carry the light UVs as the second set on every mesh
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(out / 'set.glb'))
bad = []
for o in bpy.context.scene.objects:
    if o.type != 'MESH': continue
    uv = o.data.uv_layers; w = want.get(o.name)
    if len(uv) < 2 or w is None or np.abs(np.array([d.uv[:] for d in uv[1].data]).mean(0) - w).max() > 0.01: bad.append(o.name)
print(f'RESULT meshes={len(meshes)} bad_uv={bad} size={size} samples={samples} out={out}')
if bad: sys.exit(1)
