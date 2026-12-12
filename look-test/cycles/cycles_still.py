# Look test: one Cycles still of a set GLB, lit by a real sun through the window ("day") or one bulb ("night").
# Blender --background --factory-startup --python-exit-code 1 --python cycles_still.py -- <set.glb> <out.png> day|night [--probe] [--exposure N]
import sys, math, bpy
from mathutils import Vector

a = sys.argv[sys.argv.index('--') + 1:]
glb, out, mode = a[0], a[1], a[2]
probe = '--probe' in a
STRENGTH = float(a[a.index('--lamp') + 1]) if '--lamp' in a else 25
exposure = float(a[a.index('--exposure') + 1]) if '--exposure' in a else 0.0

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=glb)
S = bpy.context.scene
# the set's materials glow on their own (emission .16-.43) to fake fill light; real light needs that off
for m in bpy.data.materials:
    for n in (m.node_tree.nodes if m.use_nodes else []):
        if n.type == 'BSDF_PRINCIPLED': n.inputs['Emission Strength'].default_value = 0

g = bpy.data.materials.get('Clear window glass')  # plain glass must not block the sun
if g:
    for n in g.node_tree.nodes:
        if n.type == 'BSDF_PRINCIPLED': n.inputs['Alpha'].default_value = 0

def b(p):  # three.js (x, y, z) Y-up -> Blender (x, -z, y) Z-up
    return Vector((p[0], -p[2], p[1]))

def aim(o, target):
    o.rotation_euler = (target - o.location).to_track_quat('-Z', 'Y').to_euler()

# camera: the set's "Window and bed" view
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam'))
S.collection.objects.link(cam); S.camera = cam
cam.location = b((-1.93, 1.78, 2.22)); aim(cam, b((0.46, 1.25, -0.9)))
cam.data.sensor_fit = 'VERTICAL'; cam.data.sensor_height = 35; cam.data.lens = 30

# sky
W = bpy.data.worlds.new('w'); S.world = W; W.use_nodes = True
bg = W.node_tree.nodes['Background']
day = mode == 'day'
bg.inputs[0].default_value = (0.45, 0.65, 1.0, 1) if day else (0.01, 0.02, 0.06, 1)
bg.inputs[1].default_value = 1.5 if day else 0.3

if day:  # sun through the -Z window, landing on the floor by the bed
    sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN'))
    S.collection.objects.link(sun)
    sun.data.energy = 9; sun.data.angle = math.radians(1.0); sun.data.color = (1, 0.95, 0.86)
    sun.location = b((2.5, 1.5, -2.4)); aim(sun, Vector((0, 0, 0)))
else:  # the bedside lampshade itself glows, like a real shade around a bulb: a light with a size, so shadows soften
    n = bpy.data.materials['Ochre lampshade'].node_tree.nodes
    p = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    p.inputs['Emission Color'].default_value = (1, 0.62, 0.3, 1); p.inputs['Emission Strength'].default_value = STRENGTH

S.render.engine = 'CYCLES'
S.cycles.samples = 16 if probe else 128
S.cycles.use_denoising = True
k = 0.25 if probe else 1
S.render.resolution_x = int(540 * k); S.render.resolution_y = int(960 * k); S.render.resolution_percentage = 100
S.view_settings.exposure = exposure
S.render.filepath = out
bpy.ops.render.render(write_still=True)

img = bpy.data.images.load(out)
px = img.pixels[:]
n = len(px) // 4
mean = sum(px[i * 4] * .2126 + px[i * 4 + 1] * .7152 + px[i * 4 + 2] * .0722 for i in range(n)) / n
lamps = [o.name for o in bpy.data.objects if any(w in o.name.lower() for w in ('lamp', 'bulb', 'light'))]
print(f'RESULT mode={mode} objects={len(bpy.data.objects)} mean_luma={mean:.3f} view={S.view_settings.view_transform} lamp_objects={lamps[:6]} out={out}')
