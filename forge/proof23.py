"""Inspect the UE shot design in Blender using the FBX assets and centimetre path."""
import sys,bpy,math,os
from mathutils import Matrix,Vector
from pathlib import Path
root=Path.cwd()
sys.path.insert(0,str(root/'unreal/Content/Python'))
import choreo23 as ch
bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene
scene.render.engine='CYCLES'
if os.environ.get('LANTERN_GPU'):
    prefs=bpy.context.preferences.addons['cycles'].preferences
    prefs.compute_device_type='METAL';prefs.get_devices()
    assert any(d.type=='METAL' for d in prefs.devices)
    for d in prefs.devices:d.use=d.type=='METAL'
    scene.cycles.device='GPU'
scene.render.use_persistent_data=True
scene.cycles.use_adaptive_sampling=True
scene.cycles.adaptive_threshold=.078
scene.cycles.samples=int(os.environ.get('LANTERN_SPP',10))
scene.cycles.use_denoising=True
scene.cycles.max_bounces=4
scene.cycles.sample_clamp_indirect=3
scene.render.resolution_percentage=100
scene.render.resolution_x=int(os.environ.get('LANTERN_WIDTH',960))
scene.render.resolution_y=int(scene.render.resolution_x*9/16)
scene.render.image_settings.file_format='PNG'
scene.view_settings.view_transform='AgX'
scene.view_settings.look='AgX - Medium High Contrast'
folder=root/'unreal/DockAssets'
def image(name,data=False):
    im=bpy.data.images.load(str(folder/name),check_existing=True)
    if data:im.colorspace_settings.name='Non-Color'
    return im
world=scene.world=bpy.data.worlds.new('Dawn')
world.use_nodes=True
tree=world.node_tree
texture=tree.nodes.new('ShaderNodeTexEnvironment')
texture.image=image('Orbital.hdr')
tree.links.new(texture.outputs[0],tree.nodes['Background'].inputs[0])
tree.nodes['Background'].inputs[1].default_value=.47
# Use the same planetary matte as UE only for primary rays. Keep HDR for reflections.
rays=tree.nodes.new('ShaderNodeLightPath')
mix=tree.nodes.new('ShaderNodeMixShader')
bg=tree.nodes.new('ShaderNodeBackground')
bg.inputs[1].default_value=.56
sky=tree.nodes.new('ShaderNodeTexImage');sky.image=image('HighOrbit.png')
coord=tree.nodes.new('ShaderNodeTexCoord')
pan=tree.nodes.new('ShaderNodeMapping')
pan.inputs['Scale'].default_value=(.82,.82,1)
tree.links.new(coord.outputs['Window'],pan.inputs[0]);tree.links.new(pan.outputs[0],sky.inputs[0])
tree.links.new(sky.outputs[0],bg.inputs[0])
tree.links.new(rays.outputs[0],mix.inputs[0]);tree.links.new(tree.nodes['Background'].outputs[0],mix.inputs[1]);tree.links.new(bg.outputs[0],mix.inputs[2])
tree.links.new(mix.outputs[0],tree.nodes['World Output'].inputs[0])
ct=bpy.data.node_groups.new('Orbital glass','CompositorNodeTree')
scene.compositing_node_group=ct
ct.interface.new_socket(name='Image',in_out='OUTPUT',socket_type='NodeSocketColor')
out=ct.nodes.new('NodeGroupOutput')
source=ct.nodes.new('CompositorNodeRLayers')
gl=ct.nodes.new('CompositorNodeGlare')
gl.inputs['Type'].default_value='Fog Glow'
gl.inputs['Threshold'].default_value=1.24;gl.inputs['Strength'].default_value=.58;gl.inputs['Size'].default_value=.37
ct.links.new(source.outputs[0],gl.inputs[0]);ct.links.new(gl.outputs[0],out.inputs[0])
palette={'Titanium':(0xb3c4d0,.78,.33),'Basalt':(0x101925,.51,.46),'Pearl':(0xe4edf2,.31,.32),
'Cobalt':(0x0d5bcd,.53,.27),'Steel':(0x455668,.72,.38),'Signal':(0xff5918,.44,.34),
'Indigo':(0x11294e,.59,.35),'Heat':(0x915530,.76,.37),'Glass':(0x0d324d,.64,.13),
'Ion':(0x16caff,0,.18),'White':(0xceffff,0,.19),'Beacon':(0xff6817,0,.17),'ffeb96':(0xffb767,0,.22)}
def paint(k,station):
    tint=k.split('_')[1].split('.')[0]
    m=bpy.data.materials.new('Preview_'+tint);m.use_nodes=True
    tree=m.node_tree;b=tree.nodes['Principled BSDF']
    c,metal,rough=palette[tint]
    rgb=tuple(((c>>s&255)/255)**2.2 for s in (16,8,0))+(1.,)
    drive=5.
    if station:
        slot=k.split('.')[0]
        _,metal,rough,drive=ch.SURFACES[slot]
        rgb=(*ch.rgb(slot),1.)
    b.inputs['Base Color'].default_value=rgb
    b.inputs['Metallic'].default_value=metal
    b.inputs['Roughness'].default_value=rough
    if not metal:
        b.inputs['Emission Color'].default_value=rgb
        b.inputs['Emission Strength'].default_value=drive
    else:
        n=tree.nodes.new('ShaderNodeTexImage')
        n.image=image('Armor_N.png',True)
        # UE's tangent-space texture has the opposite green channel convention.
        sep=tree.nodes.new('ShaderNodeSeparateColor')
        inv=tree.nodes.new('ShaderNodeMath');inv.operation='SUBTRACT';inv.inputs[0].default_value=1.
        merge=tree.nodes.new('ShaderNodeCombineColor')
        tree.links.new(n.outputs[0],sep.inputs[0])
        tree.links.new(sep.outputs[1],inv.inputs[1])
        for i in range(3):tree.links.new(inv.outputs[0] if i==1 else sep.outputs[i],merge.inputs[i])
        mask=tree.nodes.new('ShaderNodeTexImage');mask.image=image('Armor_Masks.png',True)
        split=tree.nodes.new('ShaderNodeSeparateColor');tree.links.new(mask.outputs[0],split.inputs[0])
        for ix,socket,val in [(1,'Roughness',rough),(2,'Metallic',metal)]:
            mlt=tree.nodes.new('ShaderNodeMath');mlt.operation='MULTIPLY';mlt.inputs[1].default_value=val
            tree.links.new(split.outputs[ix],mlt.inputs[0]);tree.links.new(mlt.outputs[0],b.inputs[socket])
        normal=tree.nodes.new('ShaderNodeNormalMap')
        tree.links.new(merge.outputs[0],normal.inputs['Color']);normal.inputs['Strength'].default_value=.42
        tree.links.new(normal.outputs[0],b.inputs['Normal'])
    return m
def load(tag):
    bpy.ops.object.select_all(action='DESELECT')
    bpy.ops.import_scene.fbx(filepath=str(folder/(tag+'.fbx')),use_anim=False)
    o=next(o for o in bpy.context.selected_objects if o.type=='MESH')
    for slot in o.material_slots:
        if slot.material.name.split('_')[1].split('.')[0] in palette:slot.material=paint(slot.material.name,tag in ch.PARTS)
    return o
def clone(o):
    v=o.copy();scene.collection.objects.link(v);return v
groups=[]
for tag in ch.PARTS:
    master=load(tag)
    for j in range(12):
        a=master if not j else clone(master)
        lamp=None
        if tag=='Lantern23':
            port=a.material_slots[-1]
            bulb=port.material.copy();port.link='OBJECT';port.material=bulb
            lamp=bulb.node_tree.nodes['Principled BSDF'].inputs['Emission Strength']
        groups.append((tag,j,a,lamp))
hero=load('Vector18')
fleet=[load('Aegis2'),load('Phantom2')]
bpy.ops.object.camera_add()
cam=scene.camera=bpy.context.object
cam.data.clip_end=5000.
cam.data.sensor_fit='HORIZONTAL'
def pos(p):return Vector((p[0]*.01,-p[1]*.01,p[2]*.01))
def sun(a,rgb,w):
    bpy.ops.object.light_add(type='SUN',rotation=tuple(math.radians(t) for t in a))
    d=bpy.context.object.data;d.energy=w;d.color=rgb;d.angle=.07;return d
key=sun((55,25,29),(.83,.92,1.),5.2)
sun((98,24,198),(1.,.48,.2),8.7)
sun((72,-38,-56),(.14,.45,1.),2.5)
def point(p,c):
    bpy.ops.object.light_add(type='POINT',location=pos(p))
    d=bpy.context.object.data;d.color=c;d.shadow_soft_size=2.6;return d
blue=point((-5400,500,2200),(.11,.65,1.))
amber=point((8100,420,1200),(1.,.35,.07))
racks=[point((0,0,0),(1.,.41,.125)) for j in range(12)]
afterglow=point((0,0,0),(.075,.48,1.))
jets=[]
for sign in (-1,1):
    for j in (0,1):
        bpy.ops.mesh.primitive_cone_add(vertices=32,radius1=.72-.28*j,radius2=.01,depth=1)
        a=bpy.context.object
        a.parent=hero;a.rotation_euler.x=math.pi/2
        m=bpy.data.materials.new('Jet');m.use_nodes=True
        nt=m.node_tree;emit=nt.nodes.new('ShaderNodeEmission')
        emit.inputs[0].default_value=(.03,.41,1,1) if not j else (.38,.85,1.,1)
        emit.inputs[1].default_value=13
        grad=nt.nodes.new('ShaderNodeTexCoord');xyz=nt.nodes.new('ShaderNodeSeparateXYZ')
        nt.links.new(grad.outputs['Generated'],xyz.inputs[0])
        clear=nt.nodes.new('ShaderNodeBsdfTransparent');blend=nt.nodes.new('ShaderNodeMixShader')
        nt.links.new(xyz.outputs[2],blend.inputs[0])
        nt.links.new(emit.outputs[0],blend.inputs[1]);nt.links.new(clear.outputs[0],blend.inputs[2])
        nt.links.new(blend.outputs[0],nt.nodes['Material Output'].inputs[0])
        a.data.materials.append(m);jets.append((a,sign,j))
objs={o.data:o for o in scene.objects if o.type=='LIGHT'}
rack_objs=[objs[d] for d in racks];tail=objs[afterglow]
frames=list(map(int,sys.argv[sys.argv.index('--')+1:])) if '--' in sys.argv else ch.PROOFS
for frame in frames:
    shot=ch.position(frame);t=shot['t']
    pan.inputs['Location'].default_value=(.07+.036*math.cos(t*.7),.09+.032*math.sin(t*.9),0)
    for a,sign,j in jets:
        length=(8.-4*j)*(shot['drive']+.036*math.sin(t*22+sign))
        a.location=(3.25*sign,-8.58-length*.5,0);a.scale.z=length
    for tag,j,a,lamp in groups:
        q,angle=ch.pose(tag,j,shot)
        a.location=pos(q);a.rotation_euler=(0,-math.radians(angle),0);a.scale=(ch.SCALE,)*3
        if lamp:lamp.default_value=4.3*shot['lights'][j]
    for j,lamp in enumerate(racks):
        loc,intensity=ch.spill(shot,j)
        lamp.energy=4200*intensity;lamp.shadow_soft_size=4.
        rack_objs[j].location=pos(loc)
    hero.location=pos(shot['ship'])
    tail.location=hero.location+Vector((0,-11.,0.))
    afterglow.energy=1600*shot['drive']**2
    hero.rotation_euler=(0,.28*math.cos(t*2.1),.045*math.cos(t*1.6))
    for j,a in enumerate(fleet):
        a.location=hero.location+pos(((-1)**j*2650,-5300-820*j,850*math.sin(t*2+j)))
        a.rotation_euler.y=.17*math.cos(t+j)
    cam.location=pos(shot['eye'])
    cam.rotation_mode='QUATERNION'
    cam.rotation_quaternion=(pos(shot['focus'])-cam.location).to_track_quat('-Z','Y') @ Matrix.Rotation(math.radians(shot['roll']),3,'Z').to_quaternion()
    cam.data.angle=math.radians(shot['fov'])
    key.energy=5.2-2.5*shot['cross'];blue.energy=42000+400000*shot['cross'];amber.energy=76000+140000*shot['door']
    scene.render.filepath=str(root/'build'/(os.environ.get('LANTERN_PREFIX','blender23-')+'%03d.png'%frame))
    bpy.ops.render.render(write_still=True)
