"""Argent dart. One profile for the tactical mesh and the flight film."""
import bpy, math, struct
from pathlib import Path
from math import pi, sin, cos
from mathutils import Vector
root=Path.cwd()
bpy.ops.wm.read_factory_settings(use_empty=True)
colors={'Pearl':0xe9f4ff,'Basalt':0x1c283a,'Steel':0x687c99,'Signal':0xf2460a,'Ion':0x49faff,'Glass':0x0a3a62,'White':0xfaffff}
mats={}
for key,value in colors.items():
    m=bpy.data.materials.new('V18_'+key)
    c=tuple(((value>>s&255)/255)**2.2 for s in (16,8,0))+(1.,)
    m.diffuse_color=c
    m.use_nodes=True
    p=m.node_tree.nodes.get('Principled BSDF')
    p.inputs['Base Color'].default_value=c
    p.inputs['Metallic'].default_value=.73 if key in ['Steel','Basalt'] else .27
    p.inputs['Roughness'].default_value=.18 if key in ['Steel','Glass'] else .35
    if key=='Ion':
        p.inputs['Emission Color'].default_value=c
        p.inputs['Emission Strength'].default_value=3.
    mats[key]=m
def mesh(n,hero):
    vs=[];faces=[];ids=[]
    def point(x,y,z):
        vs.append((x,y,z))
        return len(vs)-1
    def face(mat,*v):
        faces.append(v);ids.append(list(colors).index(mat))
    def ring(z,r):
        if r==0:return [point(0,0,z)]*n
        return [point(r*cos(2*pi*i/n),r*sin(2*pi*i/n),z) for i in range(n)]
    a=ring(-.58,0)
    profile=[(-.595,.058,'Ion'),(-.69,.074,'Signal'),(-.69,.088,'Steel'),(-.57,.107,'Basalt'),(-.532,.108,'Signal'),(-.31,.103,'Steel'),(-.27,.103,'Signal'),(.202,.102,'Pearl'),(.255,.103,'Signal'),(.413,.095,'White'),(.48,.087,'Basalt'),(.55,.085,'Ion'),(.66,.059,'Glass'),(.72,.028,'Ion'),(.729,0,'White')]
    if hero:
        profile[3:4]=[(-.673,.088,'Steel'),(-.67,.081,'Basalt'),(-.607,.095,'Steel'),(-.60,.091,'Basalt'),(-.575,.091,'Basalt'),(-.57,.107,'Steel')]
        profile[11:12]=[(-.201,.103,'Pearl'),(-.198,.099,'Steel'),(-.194,.103,'Steel'),(.079,.103,'Pearl'),(.085,.101,'Basalt'),(.088,.102,'Steel'),(.202,.102,'Pearl')]
    for z,r,mat in profile:
        b=ring(z,r)
        for j in range(n):
            k=(j+1)%n
            c='Basalt' if hero and mat=='Steel' and z==-.31 and j%4==0 else mat
            if a[j]!=a[k]:face(c,a[j],a[k],b[k])
            if b[j]!=b[k]:face(c,a[j],b[k],b[j])
        a=b
    def fin(angle,plan,width,mat):
        def vert(r,z,h):return point(r*cos(angle)-h*sin(angle),r*sin(angle)+h*cos(angle),z)
        a,b=[[vert(r,z,h) for r,z in plan] for h in (-width,width)]
        face(mat,*a);face(mat,*reversed(b))
        for i in range(len(a)):face('Signal' if i==2 else 'Steel',a[i],a[i-1],b[i-1],b[i])
    for i in range(4):
        a=i*pi/2+pi/4
        fin(a,[(.084,-.60),(.24,-.66),(.235,-.53),(.10,-.155)],.011,'Pearl')
        fin(a,[(.085,.28),(.166,.212),(.10,.404)],.008,'Basalt')
        if hero:
            fin(a,[(.092,-.48),(.129,-.45),(.12,.064),(.094,.12)],.019,'Steel')
            for j in range(5):
                z=.14-j*.018
                fin(a+pi/4,[(.10,z),(.104,z),(.104,z+.009),(.10,z+.009)],.025,'Basalt')
    m=bpy.data.meshes.new('Dart20')
    m.from_pydata(vs,[],faces)
    m.update()
    assert not m.validate()
    for mat in mats.values():m.materials.append(mat)
    for p,id in zip(m.polygons,ids):p.material_index=id
    m.calc_loop_triangles()
    print('DART',n,len(m.loop_triangles))
    return m
lod=mesh(10,False)
with (root/'art/dart20.bin').open('wb') as f:
    for t in lod.loop_triangles:
        rgb=list(colors.values())[t.material_index]
        for i in t.vertices:f.write(struct.pack('<hhhHBBBB',*(round(v*30000) for v in lod.vertices[i].co),0,rgb>>16,rgb>>8&255,rgb&255,255))
m=mesh(64,True)
for v in m.vertices:v.co*=5
obj=bpy.data.objects.new('Dart20',m)
sc=bpy.context.scene
sc.collection.objects.link(obj)
bpy.context.view_layer.objects.active=obj
obj.select_set(True)
bpy.ops.object.mode_set(mode='EDIT')
bpy.ops.mesh.select_all(action='SELECT')
bpy.ops.mesh.normals_make_consistent(inside=False)
bpy.ops.uv.smart_project(island_margin=.004)
bpy.ops.object.mode_set(mode='OBJECT')
bevel=obj.modifiers.new('Edge highlights','BEVEL');bevel.width=.006;bevel.segments=3
bpy.ops.object.modifier_apply(modifier=bevel.name)
m.calc_loop_triangles()
print('DART MASTER',len(m.loop_triangles))
assert 'FINISHED' in bpy.ops.export_scene.fbx(filepath=str(root/'unreal/DockAssets/Dart20.fbx'),object_types={'MESH'},apply_unit_scale=True,axis_forward='-Y',axis_up='Z',add_leaf_bones=False,bake_anim=False)
sc.world=bpy.data.worlds.new('Dark')
sc.world.color=(.008,.014,.026)
def look(o):o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
for loc,col,power in [((5,-4,4),(1,.86,.71),920),((-2,3,1),(.28,.62,1.),1350),((-3,-4,-3),(.32,.5,.9),600)]:
    bpy.ops.object.light_add(type='AREA',location=loc)
    o=bpy.context.object;o.data.energy=power;o.data.color=col;o.data.shape='RECTANGLE';o.data.size=2.;o.data.size_y=6;look(o)
bpy.ops.object.camera_add(location=(7,-10,4))
sc.camera=bpy.context.object;look(sc.camera)
sc.camera.rotation_euler.rotate_axis('Z',1.14)
sc.camera.data.lens=54
sc.render.engine='CYCLES';sc.cycles.samples=12
sc.render.resolution_x=1280;sc.render.resolution_y=720
sc.render.filepath='//../build/Dart20.png'
bpy.ops.wm.save_as_mainfile(filepath=str(root/'forge/Dart20.blend'),compress=True)
bpy.ops.render.render(write_still=True)
