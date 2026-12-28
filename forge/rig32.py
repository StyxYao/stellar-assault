"""Build and render the keyed optical assembly with Blender in background mode."""
from pathlib import Path
import bpy, bmesh, math
from mathutils import Vector
# Reuse the verified FBX round trip and studio instead of duplicating the base mesh.
import sys
sys.path.insert(0,str(Path('forge').resolve()))
from proof31 import studio
s,obj=studio()
s.frame_start,s.frame_end,s.render.fps=1,96,60
s.render.resolution_x=1280
s.render.resolution_y=720
s.cycles.samples=12
s.render.use_persistent_data=True
s.render.image_settings.file_format='JPEG'
s.render.image_settings.quality=96
s.camera.data.lens=39
# Keep reflections visible at the unlit edge of the rotor.
s.view_settings.look='AgX - Medium High Contrast'
deck=bpy.data.materials['Deck']
deck.use_nodes=True
alloy=deck.node_tree.nodes.get('Principled BSDF')
alloy.inputs['Base Color'].default_value=(.006,.013,.033,1)
alloy.inputs['Metallic'].default_value=.76
alloy.inputs['Roughness'].default_value=.28
for key in s.objects:
    if key.type=='LIGHT':
        key.data.energy*=.44 if key.location.y>1 else .21
        key.data.shape='RECTANGLE'
        key.data.size_y=.48
for mat in obj.data.materials:
    shader=mat.node_tree.nodes.get('Principled BSDF')
    shader.inputs['Emission Strength'].default_value*=.38
    noise=mat.node_tree.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value=340
    noise.inputs['Detail'].default_value=2
    noise.location=(-660,-360)
    bump=mat.node_tree.nodes.new('ShaderNodeBump')
    bump.location=(-410,-360)
    bump.inputs['Strength'].default_value=.21
    bump.inputs['Distance'].default_value=.007
    mat.node_tree.links.new(noise.outputs['Fac'],bump.inputs['Height'])
    mat.node_tree.links.new(bump.outputs['Normal'],shader.inputs['Normal'])

s.world.node_tree.nodes.get('Background').inputs[1].default_value=.4
# Separate the same rotating palette slots as the real-time vertex shader.
rotor=obj.copy()
rotor.data=obj.data.copy()
rotor.name='Optical32_Rotor'
s.collection.objects.link(rotor)
for part in (rotor,obj):
    bm=bmesh.new()
    bm.from_mesh(part.data)
    slots={i for i,m in enumerate(part.data.materials) if m.name in ('RotatingLight','Steel')}
    drop=[f for f in bm.faces if (f.material_index in slots)!=(part==rotor)]
    bmesh.ops.delete(bm,geom=drop,context='FACES')
    bm.to_mesh(part.data)
    bm.free()
    part.data.update()
    part.data.calc_loop_triangles()
    assert len(part.data.loop_triangles)>0
assert sum(len(part.data.loop_triangles) for part in (rotor,obj))==8988
# A camera-only additive optical plane uses the same atlas as the UE kit.
# Only the physical emitter and the animated point light illuminate the housing.
bpy.ops.object.light_add(type='POINT',location=(0,0,1.10))
lamp=bpy.context.object
lamp.name='Pulse32 spill'
lamp.data.shadow_soft_size=.33
lamp.data.color=(.34,.65,1)
bpy.ops.mesh.primitive_plane_add()
plate=bpy.context.object
plate.name='Sensor32'
plate.rotation_euler=s.camera.rotation_euler
plate.visible_diffuse=False
plate.visible_glossy=False
plate.visible_shadow=False
plate.visible_transmission=False
plate.visible_volume_scatter=False
source=Vector((0,0,.71))
plate.location=source.lerp(s.camera.location,.5)
plate.scale=(3.12,1.56,1)
mat=bpy.data.materials.new('Pulse32 diffusion')
mat.use_nodes=True
plate.data.materials.append(mat)
nt=mat.node_tree
nt.nodes.clear()
def new(kind,x,y):
    n=nt.nodes.new(kind)
    n.location=(x,y)
    return n
def wire(a,b,out=0,i=0):nt.links.new(a.outputs[out],b.inputs[i])
uv=new('ShaderNodeTexCoord',-950,0)
mul=new('ShaderNodeVectorMath',-730,0)
mul.operation='SCALE'
mul.inputs['Scale'].default_value=.125
wire(uv,mul,'UV')
shift=new('ShaderNodeVectorMath',-510,0)
shift.operation='ADD'
wire(mul,shift)
tex=new('ShaderNodeTexImage',-290,0)
tex.image=bpy.data.images.load(str(Path('unreal/DockAssets/T_Optical32.png').resolve()))
tex.image.pack()
tex.extension='CLIP'
wire(shift,tex)
emit=new('ShaderNodeEmission',20,0)
wire(tex,emit)
add=new('ShaderNodeAddShader',240,0)
wire(emit,add)
wire(new('ShaderNodeBsdfTransparent',20,180),add,0,1)
wire(add,new('ShaderNodeOutputMaterial',455,0))
ign=next(m for m in obj.data.materials if m.name=='Ignition')
bs=ign.node_tree.nodes.get('Principled BSDF')
for frame in range(1,97):
    # Hold, 21 frames of warning, then the first 0.52 seconds of the roll.
    i=frame-13
    tile=31 if i<0 else i if i<21 else min(63,i-21+32)
    shift.inputs[1].default_value=((tile%8)/8,(7-tile//8)/8,0)
    shift.inputs[1].keyframe_insert('default_value',frame=frame)
    tail=max(0,1-(i-21)/31.2) if i>=21 else 0
    power=0 if i<0 else .31+.51*math.exp(-i/6) if i<15 else .68 if i<21 else tail**2
    rotor.rotation_euler[2]=frame*.007-4*math.pi*tail**2
    rotor.keyframe_insert('rotation_euler',index=2,frame=frame)
    emit.inputs[1].default_value=0 if tile in (31,63) else 5.4
    emit.inputs[1].keyframe_insert('default_value',frame=frame)
    bs.inputs['Emission Strength'].default_value=.28+power*6
    bs.inputs['Emission Strength'].keyframe_insert('default_value',frame=frame)
    lamp.data.energy=power*41
    lamp.data.keyframe_insert('energy',frame=frame)
for name,t in [('Warning',13),('Gate',28),('Perfect',34),('Settle',66)]:
    s.timeline_markers.new(name,frame=t)
s.render.filepath='//Optical32-'
s.frame_set(16)
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(Path('forge/Optical32.blend').resolve()),compress=True)
for frame in (1,16,34,54):
    s.frame_set(frame)
    s.render.filepath=str(Path('docs/qa32/Emitter-%02d.jpg'%frame).resolve())
    bpy.ops.render.render(write_still=True)
print('PASS 8988 tris, packed lens animation, 96 frames, four Cycles proofs')
