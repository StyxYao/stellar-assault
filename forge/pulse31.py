"""bob eval --scene forge/Pulse31.pipe --out forge/Pulse31.glb
Then run Blender with -b --python-exit-code 1 --python forge/pulse31.py.
Original 8 sector optical gyroscope. Blender Z becomes flight-local Y.
"""
from pathlib import Path
import bpy,bmesh,struct,math
from mathutils import Vector, Euler
from math import sin,cos,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(Path('forge/Pulse31.glb').resolve()))
P=[];F=[];K=[]
names=dict(Block=0,Shadow=3,Fixed=6,Etch=4,Arm=0,Index=7,Inner=2,Gate=1,Coil=5,Guide=7)
assert set(o.name for o in bpy.context.scene.objects if o.type=='MESH')==set(names)
for part in bpy.context.scene.objects:
    if part.type!='MESH':continue
    offset=len(P)
    for v in part.data.vertices:P.append(tuple(part.matrix_world@v.co))
    for f in part.data.polygons:
        F.append(tuple(offset+i for i in f.vertices));K.append(names[part.name])
# A hexagonal pupil with a polished bevel and a buried root.
for radius,z in ((.85,-.94),(.85,.31),(.62,.57),(.29,.71)):
    for i in range(12):
        a=2*pi*i/12
        P.append((radius*cos(a),radius*sin(a),z))
start=len(P)-48
for k in range(3):
    for i in range(12):
        a=start+k*12+i
        b=start+k*12+(i+1)%12
        F.append((a,b,b+12,a+12));K.append(4)
F.append(tuple(start+i for i in range(12)));K.append(3)
F.append(tuple(start+36+i for i in range(12)));K.append(4)
assert set(K)==set(range(8))
bpy.ops.wm.read_factory_settings(use_empty=True)
mesh=bpy.data.meshes.new('Pulse31')
mesh.from_pydata(P,[],F)
for name,color in zip(['Frame','Steel','Bronze','Dielectric','Ignition','RotatingLight','Rim','Beacon'],[(.04,.07,.18),(.66,.8,1),(.63,.33,.12),(.01,.016,.023),(.16,.89,1),(.09,.02,.28),(.26,.15,.59),(1,.56,.13)]):
    mat=bpy.data.materials.new(name);mat.diffuse_color=(*color,1)
    mat.metallic=.77 if len(mesh.materials)<3 else .1
    mat.roughness=.22
    mesh.materials.append(mat)
for f,k in zip(mesh.polygons,K):f.material_index=k
bm=bmesh.new();bm.from_mesh(mesh)
bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00001)
bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
bm.to_mesh(mesh);mesh.update()
assert not mesh.validate()
mesh.calc_loop_triangles()
def pack(v,s):return (round(v[0]*s),round(v[2]*s),round(-v[1]*s))
buf=bytearray(b'SA23')+struct.pack('<I',len(mesh.loop_triangles))
for f in mesh.loop_triangles:
    for i in f.vertices:
        buf+=struct.pack('<3h3bB',*pack(mesh.vertices[i].co,1000),*pack(f.normal,127),f.material_index)
Path('art/pulse31.bin').write_bytes(buf)
print('LOD',len(mesh.loop_triangles))
bmesh.ops.bevel(bm,geom=[e for e in bm.edges if e.calc_face_angle(0)>.51 and e.calc_length()>.19],offset=.038,segments=3,clamp_overlap=True,affect='EDGES')
bmesh.ops.dissolve_degenerate(bm,dist=.0001,edges=list(bm.edges))
bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
bm.to_mesh(mesh);bm.free();mesh.update()
mesh.calc_loop_triangles()
assert not mesh.validate()
print('MASTER',len(mesh.loop_triangles))
uv=mesh.uv_layers.new(name='Gyro')
for f in mesh.polygons:
    a=max(range(3),key=lambda i:abs(f.normal[i]))
    for i in f.loop_indices:
        v=mesh.vertices[mesh.loops[i].vertex_index].co
        uv.data[i].uv=v[(a+1)%3]*.21,v[(a+2)%3]*.21
obj=bpy.data.objects.new('Pulse31',mesh)
bpy.context.scene.collection.objects.link(obj)
bpy.context.view_layer.objects.active=obj;obj.select_set(True)
bpy.ops.wm.save_as_mainfile(filepath=str(Path('forge/Pulse31.blend').resolve()),compress=True)
bpy.ops.export_scene.fbx(filepath=str(Path('unreal/DockAssets/Pulse31.fbx').resolve()),use_selection=True,object_types={'MESH'},axis_forward='-Y',axis_up='Z',mesh_smooth_type='FACE',bake_anim=False)
