"""Bob insulator, six quartz growths and a stepped terminal. Run from repo root."""
from pathlib import Path
import bpy,bmesh,struct,math
from mathutils import Vector, Euler
from math import sin,cos,pi
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(Path('forge/Strata30.glb').resolve()))
P=[];F=[];K=[]
names=dict(Socket=0,Liner=4,Crown=1,Clamp=2,Tooth=3,Rail=4,Index=7)
for part in bpy.context.scene.objects:
    if part.type!='MESH':continue
    offset=len(P)
    for v in part.data.vertices:P.append(tuple(part.matrix_world@v.co))
    for f in part.data.polygons:
        F.append(tuple(offset+i for i in f.vertices));K.append(names[part.name])
assert max(p[2] for p in P)<1.8 and max(p[0] for p in P)>3.8
bpy.ops.wm.read_factory_settings(use_empty=True)

def crystal(base,angle,r,h,off):
    rot=Euler(angle).to_matrix()
    start=len(P)
    for layer,(z,rad) in enumerate([(-.92,.035),(-.66,.952),(-.58,1),(.59,.955),(.68,.92),(.967,.18),(1,.045)]):
        for j in range(6):
            a=pi*j/3
            dx=.08*max(z,0)*cos(off)
            dy=.11*max(z,0)*sin(off)
            p=Vector((r*(rad*cos(a)+dx),r*(rad*sin(a)+dy),h*(z+.079*rad*sin(a+off))))
            P.append(tuple(Vector(base)+rot@p))
    for k in range(6):
        for i in range(6):
            a=start+k*6+i;b=start+k*6+(i+1)%6
            F.append((a,b,b+6,a+6));K.append(5 if k in [0,2,4] else 6)
    for end in [0,36]:
        F.append(tuple(start+end+i for i in range(6)));K.append(6)
crystal((0,0,0),(0,0,0),2.64,14.3,1.4)
for i in range(6):
    a=i*pi/3+.34;r=2.7+.45*sin(i)
    sign=(-1)**i
    crystal((r*cos(a),r*sin(a),5.5*sign),(0,.23*sign,a),.66+.29*sin(i*4.1),4.8+2.25*cos(i*2),i+1)
mesh=bpy.data.meshes.new('Strata30')
mesh.from_pydata(P,[],F)
for name,color in zip(['Frame','Steel','Bronze','Dielectric','Ignition','Prism','Fracture','Beacon'],[(.04,.07,.18),(.66,.8,1),(.63,.33,.12),(.01,.016,.023),(.16,.89,1),(.09,.02,.28),(.26,.15,.59),(1,.56,.13)]):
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
Path('art/strata30.bin').write_bytes(buf)
print('LOD',len(mesh.loop_triangles))
bmesh.ops.bevel(bm,geom=[e for e in bm.edges if e.calc_face_angle(0)>.51 and e.calc_length()>.19],offset=.038,segments=3,clamp_overlap=True,affect='EDGES')
bmesh.ops.dissolve_degenerate(bm,dist=.0001,edges=list(bm.edges))
bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
bm.to_mesh(mesh);bm.free();mesh.update()
mesh.calc_loop_triangles()
assert not mesh.validate()
print('MASTER',len(mesh.loop_triangles))
uv=mesh.uv_layers.new(name='Conductor')
for f in mesh.polygons:
    a=max(range(3),key=lambda i:abs(f.normal[i]))
    for i in f.loop_indices:
        v=mesh.vertices[mesh.loops[i].vertex_index].co
        uv.data[i].uv=v[(a+1)%3]*.21,v[(a+2)%3]*.21
obj=bpy.data.objects.new('Strata30',mesh)
bpy.context.scene.collection.objects.link(obj)
bpy.context.view_layer.objects.active=obj;obj.select_set(True)
bpy.ops.wm.save_as_mainfile(filepath=str(Path('forge/Strata30.blend').resolve()),compress=True)
bpy.ops.export_scene.fbx(filepath=str(Path('unreal/DockAssets/Strata30.fbx').resolve()),use_selection=True,object_types={'MESH'},axis_forward='-Y',axis_up='Z',mesh_smooth_type='FACE',bake_anim=False)
