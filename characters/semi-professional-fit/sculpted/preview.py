import bpy as b, os, math
from mathutils import Vector,Matrix
b.ops.wm.read_factory_settings(use_empty=True)
s=b.context.scene
s.render.engine='CYCLES'
s.cycles.samples=4
s.cycles.use_denoising=True
s.render.resolution_x=1280
s.render.resolution_y=550
s.world=b.data.worlds.new('Studio')
s.world.color=(.46,.51,.63)
s.view_settings.view_transform='AgX'
close='--faces' in __import__('sys').argv
poses=[{},dict(blink=1),dict(open=1,wide=1),dict(worry=1,sad=1)]
for i,a in enumerate([0]*4 if close else [0,-.82,2.67]):
 b.ops.import_scene.gltf(filepath=os.path.abspath('semi-professional-fit.glb'))
 arm=next(x for x in b.context.selected_objects if x.type=='ARMATURE')
 arm.location.x=(i-1)*4.25
 arm.rotation_mode='XYZ';arm.rotation_euler.z=a
 if close:
  arm.location.x=(i-1.5)*1.95
  for obj in b.context.selected_objects:
   if obj.type=='MESH' and obj.data.shape_keys:
    for key in obj.data.shape_keys.key_blocks:
     key.value=poses[i].get(key.name,0)
 elif i==1:
  for name,ang in [('LeftArm',-.54),('RightArm',.54),('LeftLeg',.17),('RightLeg',-.17)]:
   p=arm.pose.bones[name]
   p.matrix_basis=p.bone.matrix_local.inverted().to_3x3().to_4x4()@Matrix.Rotation(ang,4,'X')@p.bone.matrix_local.to_3x3().to_4x4()
b.ops.object.camera_add(location=(0,-20,4))
s.camera=b.context.object
s.camera.data.type='ORTHO'
s.camera.data.ortho_scale=13.5
def aim(o):o.rotation_euler=(Vector((0,0,2.55))-o.location).to_track_quat('-Z','Y').to_euler()
aim(s.camera)
for xyz,power in [((-6,-4,8),435),((5,3,7),480)]:
 b.ops.object.light_add(type='AREA',location=xyz)
 o=b.context.object
 o.data.energy=power
 o.data.size=4
 aim(o)
b.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.045))
m=b.data.materials.new('Floor')
m.diffuse_color=(.13,.17,.23,1)
b.context.object.data.materials.append(m)
if close:
 b.ops.object.light_add(type="AREA",location=(2,-5,5))
 b.context.object.data.energy=300
 b.context.object.data.size=5
 aim(b.context.object)
 s.camera.location=(0,-20,4.23)
 s.camera.rotation_euler=(math.pi/2,0,0)
 s.camera.data.ortho_scale=7.8
 s.render.resolution_y=300
 s.cycles.samples=10
s.render.filepath=os.path.abspath('faces.png' if close else 'review.png')
b.ops.render.render(write_still=True)
