"""Blender previsualisation of Strata. No UE editor required.
From repo root: blender -b -t 4 --python-exit-code 1 --python forge/proof30.py
"""
import bpy, sys, ast, math, os, json
from pathlib import Path
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree
here=Path('unreal/Content/Python').resolve()
sys.path.insert(0,str(here))
import strike30 as rig
src=ast.parse((here/'strata30.py').read_text())
palette=next(ast.literal_eval(n.value) for n in src.body if isinstance(n,ast.Assign) and getattr(n.targets[0],'id','')=='palette')
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.render.engine='CYCLES'
sc.cycles.samples=int(os.environ.get('SA_SPP','5'))
sc.cycles.max_bounces=5
sc.cycles.use_denoising=True
sc.cycles.sample_clamp_indirect=3
sc.render.resolution_percentage=100
sc.render.resolution_x=int(os.environ.get('SA_RES','768'))
sc.render.resolution_y=sc.render.resolution_x*9//16
sc.render.image_settings.file_format='PNG'
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
assets=Path('unreal/DockAssets').resolve()
out=Path('build/strata-proof-c').resolve()
out.mkdir(exist_ok=True,parents=True)
world=sc.world=bpy.data.worlds.new('Orbital')
world.use_nodes=True
tree=world.node_tree
env=tree.nodes.new('ShaderNodeTexEnvironment')
env.image=bpy.data.images.load(str(assets/'Orbital.hdr'))
tree.links.new(env.outputs[0],tree.nodes['Background'].inputs[0])
tree.nodes['Background'].inputs[1].default_value=.5
# Use the horizon for primary rays only. Reflections keep the original HDR.
plate=tree.nodes.new('ShaderNodeTexImage')
plate.image=bpy.data.images.load(str(assets/'ArrivalSky1.jpg'))
coords=tree.nodes.new('ShaderNodeTexCoord')
tree.links.new(coords.outputs['Window'],plate.inputs[0])
mix=tree.nodes.new('ShaderNodeMixShader')
ray=tree.nodes.new('ShaderNodeLightPath')
sky=tree.nodes.new('ShaderNodeBackground')
sky.inputs[1].default_value=.48
tree.links.new(plate.outputs[0],sky.inputs[0])
tree.links.new(ray.outputs['Is Camera Ray'],mix.inputs[0])
tree.links.new(tree.nodes['Background'].outputs[0],mix.inputs[1])
tree.links.new(sky.outputs[0],mix.inputs[2])
tree.links.new(mix.outputs[0],tree.nodes['World Output'].inputs[0])
bpy.ops.import_scene.fbx(filepath=str(assets/'Strata30.fbx'),use_anim=False)
base,=[o for o in sc.objects if o.type=='MESH']
base.data.transform(base.matrix_world)
base.matrix_world=Matrix.Identity(4)
base.data.calc_loop_triangles()
assert len(base.data.loop_triangles)==9770
assert base.data.uv_layers.active
assert set(m.name for m in base.data.materials)==set(palette)
height=max(v.co.z for v in base.data.vertices)-min(v.co.z for v in base.data.vertices)
D=20
def pos(p):return Vector((p[0],-p[1],p[2]))*D
def add(name,data):
    o=bpy.data.objects.new(name,data)
    sc.collection.objects.link(o)
    return o
def rot(a,b,c):return Matrix.Rotation(math.radians(c),4,'Z')@Matrix.Rotation(math.radians(b),4,'Y')@Matrix.Rotation(math.radians(a),4,'X')
for j,(rgb,energy,axis) in enumerate([((.51,.74,1),1.2,(34,23,20)),((.66,.4,1),2.73,(55,-45,88)),((.23,.52,1),1.6,(-15,112,17))]):
    s=add('Sun',bpy.data.lights.new('Rim','SUN'))
    s.data.color=rgb;s.data.energy=energy;s.data.angle=.12
    s.matrix_world=rot(*axis)
def image(name,data):
    tex=bpy.data.images.load(str(assets/name),check_existing=True)
    if data:tex.colorspace_settings.name='Non-Color'
    return tex
def surface(tree,b,rough,metal):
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

parents=[]
trees=[]
for j,(v,side,size) in enumerate(rig.towers()):
    o=add('Column',base.data)
    o.matrix_world=Matrix.Translation(pos(v))@rot(7*side,-6*side,-34*j)@Matrix.Scale(D*size/height,4)
    trees.append(BVHTree.FromPolygons([o.matrix_world@v.co for v in o.data.vertices],[f.vertices[:] for f in o.data.polygons]))
    drives={}
    for slot in o.material_slots:
        key=slot.material.name
        _,rgb,alloy,rough,drive=palette[key]
        m=bpy.data.materials.new(key+'_proof')
        m.use_nodes=True
        slot.link='OBJECT';slot.material=m
        shader=m.node_tree.nodes.get('Principled BSDF')
        for inp,value in [('Base Color',(*rgb,1)),('Metallic',alloy),('Roughness',rough),('Emission Color',(*rgb,1)),('Emission Strength',drive)]:
            shader.inputs[inp].default_value=value
        if alloy:
            surface(m.node_tree,shader,rough,alloy)
        if key in ['Prism','Fracture']:
            shader.inputs['Transmission Weight'].default_value=.52
            shader.inputs['IOR'].default_value=1.51
            shader.inputs['Coat Weight'].default_value=.38
        if key in ['Ignition','Prism','Fracture']:drives[key]=shader.inputs['Emission Strength']
    parents.append(drives)
bpy.data.objects.remove(base,do_unlink=True)
cam=sc.camera=add('camera',bpy.data.cameras.new('Strata30'))
cam.data.sensor_fit='HORIZONTAL'
# Close light follows each discharge, at world-space scale.
sparks=[]
for j in range(3):
    lamp=add('Arc bounce',bpy.data.lights.new('arc','POINT'))
    lamp.data.color=(.22,.45,1.)
    lamp.data.shadow_soft_size=1.35
    sparks.append(lamp)
arcs=[]
m=bpy.data.materials.new('strike')
m.use_nodes=True
shader=m.node_tree.nodes.get('Principled BSDF')
shader.inputs['Emission Color'].default_value=(.34,.62,1,1)
shader.inputs['Emission Strength'].default_value=18
for row in range(3):
    curve=bpy.data.curves.new('arc','CURVE')
    curve.dimensions='3D';curve.bevel_resolution=2
    poly=curve.splines.new('POLY');poly.points.add(32)
    o=add('arc',curve)
    curve.materials.append(m)
    arcs.append(o)
twigs=[]
for row in range(3):
    for twig in range(6):
        curve=bpy.data.curves.new('leader','CURVE')
        curve.dimensions='3D';curve.bevel_resolution=1
        poly=curve.splines.new('POLY');poly.points.add(7)
        curve.materials.append(m)
        twigs.append(add('leader',curve))
# Check the actual transported geometry, not just distances to tower origins.
samples=[]
for n in range(96):
    eye,aim,roll,fov=rig.course(n)
    p=pos(eye);direction=(pos(aim)-p).normalized()
    near=min(t.find_nearest(p)[3] for t in trees)
    hit=min((d for t in trees if (d:=t.ray_cast(p,direction)[3]) is not None),default=None)
    samples.append(dict(frame=n,clearance=round(near,4),axis=hit))
    assert near>cam.data.clip_start*2,(n,near)
(out/'clearance.json').write_text(json.dumps(samples,indent=1))
print('CLEARANCE',min(e['clearance'] for e in samples),flush=True)
for n in map(int,os.environ.get('SA_FRAMES','0,12,22,27,34,37,38,43,56,66,74,95').strip().rstrip(',').split(',')):
    eye,aim,roll,fov=rig.course(n)
    cam.location=pos(eye)
    cam.rotation_mode='QUATERNION'
    cam.rotation_quaternion=(pos(aim)-cam.location).to_track_quat('-Z','Y')@Quaternion((0,0,1),math.radians(-roll))
    cam.data.angle=math.radians(fov)
    for j,drives in enumerate(parents):
        power=rig.charge(n,j//2)
        for k,gain in zip(('Ignition','Prism','Fracture'),(4.5,.6,1.2)):
            drives[k].default_value=palette[k][-1]+power*gain
    for row,o in enumerate(arcs):
        power=rig.charge(n,row)
        sparks[row].location=pos(rig.lightning(n,row,16))
        sparks[row].data.energy=16000*power*power
        o.hide_render=power<.04
        o.data.bevel_depth=D*.0025*power
        for k,p in enumerate(o.data.splines[0].points):p.co=(*pos(rig.lightning(n,row,k)),1)
    for j,o in enumerate(twigs):
        row,twig=divmod(j,6)
        power=rig.voltage(n,row,twig)
        o.hide_render=power<.085
        o.data.bevel_depth=D*.0012*power
        for k,p in enumerate(o.data.splines[0].points):
            p.co=(*pos(rig.leader(n,row,twig,k)),1)
            p.radius=1-k/8
    sc.render.filepath=str(out/f'frame{n:02}.png')
    bpy.ops.render.render(write_still=True)
