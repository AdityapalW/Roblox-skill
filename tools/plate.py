"""One Blender (Cycles) background plate for a studio shot: the still set seen from that frame's camera, lit by a real sun and sky.
  Blender --background --factory-startup --python-exit-code 1 --python tools/plate.py -- <set.glb> <shot.json> <out.png>
      [--samples 96] [--scale 1] [--exposure .4] [--sun 1.3] [--sky 1.6] [--lamps 1] [--glow 5] [--flat]   (gains over the palette)
shot.json comes from /plate.html (window.camera + exportSet's lamps). three.js (x, y, z) is Blender (x, -z, y)."""
import bpy, json, math, re, sys, time
from mathutils import Quaternion, Vector

args = sys.argv[sys.argv.index('--') + 1:]
glb, shot_file, out = args[:3]
opt = lambda name, default: float(args[args.index(name) + 1]) if name in args else default
shot = json.load(open(shot_file))
B = lambda v: Vector((v[0], -v[2], v[1]))
srgb = lambda h: tuple((lambda c: c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4)(int(h[i:i + 2], 16) / 255) for i in (1, 3, 5))

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
scene = bpy.context.scene
for o in list(scene.objects):
    if o.type in ('LIGHT', 'CAMERA'): bpy.data.objects.remove(o)

cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); scene.collection.objects.link(cam); scene.camera = cam
x, y, z, w = shot['quaternion']
cam.rotation_mode = 'QUATERNION'
cam.rotation_quaternion = Quaternion((1, 0, 0), math.pi / 2) @ Quaternion((w, x, y, z))
cam.location = B(shot['position'])
cam.data.sensor_fit = 'VERTICAL'; cam.data.angle_y = math.radians(shot['fov']); cam.data.clip_start = .05; cam.data.clip_end = 2000

flat = '--flat' in args
cam.data.clip_end = shot.get('viewDistance', 240)   # the engine's far plane: everything (all sets) is in the GLB, it never draws past this
# The engine's sky dome is a shader (not exported); these are painted window backdrops in the apartment set. Drop them.
for o in list(scene.objects):
    if o.type == 'MESH' and any(sl.material and re.match(r'(sky|moon|moonHalo|star)(\.\d+)?$', sl.material.name) for sl in o.material_slots): bpy.data.objects.remove(o)
world = bpy.data.worlds.new('w'); scene.world = world; world.use_nodes = True
nt = world.node_tree; bg = nt.nodes['Background']
sun_dir = B(shot['sun']).normalized()
if flat: bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1
else:
    # Lights from the shot's palette at three.js parity (irradiance 1 = 1): sun = key, rim = edge, and the hemisphere fill
    # (fill above, ground below, x ambient) as a world of radiance ambient/pi. Camera rays see a horizon -> top gradient.
    def N(kind, **kw):
        n = nt.nodes.new(kind)
        for k, v in kw.items(): setattr(n, k, v)
        return n
    sock = lambda socks, name, kind='RGBA': next(x for x in socks if x.name == name and x.type == kind)
    L = nt.links.new
    tc = N('ShaderNodeTexCoord'); sep = N('ShaderNodeSeparateXYZ'); L(tc.outputs['Generated'], sep.inputs[0])
    hemi = N('ShaderNodeMix', data_type='RGBA'); sock(hemi.inputs, 'A').default_value = (*srgb(shot['ground']), 1); sock(hemi.inputs, 'B').default_value = (*srgb(shot['fill']), 1)
    f = N('ShaderNodeMapRange'); f.inputs['From Min'].default_value = -1; L(sep.outputs['Z'], f.inputs['Value']); L(f.outputs[0], sock(hemi.inputs, 'Factor', 'VALUE'))
    ramp = N('ShaderNodeValToRGB'); L(sep.outputs['Z'], ramp.inputs[0]); e = ramp.color_ramp.elements
    e[0].position, e[1].position = 0, .5; e[0].color = (*srgb(shot['horizon']), 1); e[1].color = (*srgb(shot['top']), 1); e.new(.15).color = (*srgb(shot.get('mid', shot['top'])), 1)
    lp = N('ShaderNodeLightPath'); amb = opt('--sky', 1.6) * shot['ambient'] / math.pi   # x1.6: Cycles occludes the sky the engine's hemisphere light never does (fitted on s03/s51 sunset)
    b1 = N('ShaderNodeBackground'); L(sock(hemi.outputs, 'Result'), b1.inputs[0]); b1.inputs[1].default_value = amb
    b2 = N('ShaderNodeBackground'); L(ramp.outputs[0], b2.inputs[0]); b2.inputs[1].default_value = 1
    mix = N('ShaderNodeMixShader'); L(lp.outputs['Is Camera Ray'], mix.inputs[0]); L(b1.outputs[0], mix.inputs[1]); L(b2.outputs[0], mix.inputs[2])
    L(mix.outputs[0], nt.nodes['World Output'].inputs[0])
    def sun_light(name, d, energy, color, angle):
        o = bpy.data.objects.new(name, bpy.data.lights.new(name, 'SUN')); scene.collection.objects.link(o)
        o.data.energy = energy; o.data.angle = math.radians(angle); o.data.color = srgb(color)
        o.rotation_mode = 'QUATERNION'; o.rotation_quaternion = d.to_track_quat('Z', 'Y')
    sun_light('sun', sun_dir, opt('--sun', 1.3) * shot['key'], shot['sunColor'], 1.5)
    sun_light('rim', B((7, 7, -16)).normalized(), shot.get('edge', 0), shot.get('rim', '#ffb27a'), 3)
    k = opt('--lamps', 1)   # three.js point light of I candela-equivalents = Blender point of 4*pi*I W at the same scale
    for l in shot.get('lamps', []) if k else []:
        lamp = bpy.data.objects.new('lamp', bpy.data.lights.new('lamp', 'POINT')); scene.collection.objects.link(lamp)
        lamp.location = B(l['p']); lamp.data.color = srgb(l['color']); lamp.data.energy = 4 * math.pi * l['intensity'] * k; lamp.data.shadow_soft_size = .08
    g = opt('--glow', 5)   # practicals (lamp heads, diffusers) read as light sources: emission at least g, and they don't shadow their own bulb
    lit = set()
    for m in bpy.data.materials:
        n = m.node_tree and next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
        if n and re.search('lamp|diffuser', m.name, re.I) and n.inputs['Emission Strength'].default_value > 0:
            n.inputs['Emission Strength'].default_value = max(g, n.inputs['Emission Strength'].default_value); lit.add(m.name)
    for o in scene.objects:
        if o.type == 'MESH' and any(sl.material and sl.material.name in lit for sl in o.material_slots): o.visible_shadow = False

glow = {}
for m in bpy.data.materials:
    n = m.node_tree and next((n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'), None)
    if n and n.inputs['Emission Strength'].default_value > 0: glow[m.name] = round(n.inputs['Emission Strength'].default_value, 2)
print('GLOW', len(glow), 'of', len(bpy.data.materials), sorted(glow.items(), key=lambda kv: -kv[1])[:12])

scene.render.engine = 'CYCLES'; c = scene.cycles
c.samples = 1 if flat else int(opt('--samples', 96)); c.use_denoising = not flat; c.sample_clamp_indirect = 6; c.max_bounces = 1 if flat else 6
try:
    prefs = bpy.context.preferences.addons['cycles'].preferences; prefs.compute_device_type = 'METAL'; prefs.get_devices()
    for d in prefs.devices: d.use = True
    c.device = 'GPU'
except Exception as e: print('gpu', e)
s = opt('--scale', 1)
scene.render.resolution_x = int(shot['width'] * s); scene.render.resolution_y = int(shot['height'] * s); scene.render.resolution_percentage = 100
scene.view_settings.view_transform = 'Standard' if flat else 'Khronos PBR Neutral'   # the engine's NeutralToneMapping
scene.view_settings.exposure = math.log2(shot.get('exposure', 1)) + opt('--exposure', .4)
scene.render.image_settings.file_format = 'PNG'; scene.render.filepath = out
t0 = time.time(); bpy.ops.render.render(write_still=True)
img = bpy.data.images.load(out); px = list(img.pixels)
luma = sum(.2126 * px[i] + .7152 * px[i + 1] + .0722 * px[i + 2] for i in range(0, len(px), 4 * 97)) / (len(px) / (4 * 97))
print(f'RESULT seconds={time.time() - t0:.1f} mean_luma={luma * 255:.1f} objects={len(scene.objects)}')
