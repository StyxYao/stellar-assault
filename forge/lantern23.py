"""Run blender -b forge/Meridian22.blend -P forge/lantern23.py from project root.
One indexed habitat rack, replicated on twelve trunnions. UE is Z up, Web is Y up.
"""
from pathlib import Path
from math import cos,sin,pi,radians
import bpy,bmesh,struct
from mathutils import Matrix,Vector
root=Path.cwd()
(root/'unreal/DockAssets').mkdir(parents=True,exist_ok=True)
scene=bpy.context.scene
scene.frame_set(1)
verts=[];faces=[];inks=[]
def face(indices,k):
    faces.append(indices); inks.append(k)
def span(x,y,z,w,h,d,k,cut=.12,dx=0,dy=0):
    w/=2;h/=2;d/=2
    cut=min(cut,w*.84,h*.84)
    outline=[(-w+cut,h),(w-cut,h),(w,h-cut),(w,-h+cut),(w-cut,-h),(-w+cut,-h),(-w,-h+cut),(-w,h-cut)] if cut else [(-w,h),(w,h),(w,-h),(-w,-h)]
    b=len(verts); n=len(outline)
    for i in [-1,1]:
        for X,Y in outline:verts.append((X+x+dx*i,Y+y+dy*i,z+i*d))
    face(list(range(b,b+n)),k); face(list(range(b+n,b+2*n))[::-1],k)
    for j in range(n):
        a=b+j;c=b+(j+1)%n;face([a,a+n,c+n,c],k)
# Load path and split docking forks
span(18.9,0,-.28,5,2.1,3.3,3,.52)
span(19.5,0,1.44,5.3,1.02,.37,2)
for s in [-1,1]:
    span(19.6,s*1.75,-.27,4.9,.66,3.75,6,.15,.37,s*.58)
    span(20.1,s*2.38,1.64,4.12,.28,.22,4,.09)
    span(20.2,s*1.4,1.55,3.7,.42,.53,0)
    for i in range(4): span(18.77+i*.79,s*1.4,1.85,.49,.38,.13,1,.03)
span(22.6,0,0,5.75,7.8,5.5,0,.98)
span(23.1,0,2.74,6.3,7,.7,1,.91)
span(23.15,0,3.07,5.75,5.87,.41,2,.69)
span(23.13,0,3.24,5.47,5.48,.42,3,.47)
for s in [-1,1]:
    span(22.98,3.6*s,.28,3.86,1.34,7.42,6,.44,.84)
    span(23.83,3.6*s,4,3.35,1,.21,1)
    span(23.78,3.6*s,4.16,2.69,.39,.17,3,.07)
    span(23.77,3.6*s,4.27,2.13,.14,.06,5,.03)
    for i in range(5):
        span(22.53+i*.65,4.22*s,1.17,.27,.3,3.64,2,.06,.41)
    span(27.62,s*1.43,-1.2,5.4,1.2,1.03,6,.37)
    for i in range(6):span(25.99+i*.79,s*1.43,-.45,.33,1.64,1.25,0,.09,.3)
    span(27.84,s*1.43,.2,4.7,.18,.12,4,.05)
span(26.9,0,.61,2.22,1.1,4,2,.35,-1)
span(26.2,0,2.74,1.1,1.5,.45,5,.14)
# 10 x 10 pressure ports, with two access aisles. Small faces deliberately
# don't cast an extra set of lightmapped shadows.
for j in range(10):
    y=(j-4.5)*.455+(.095 if j>4 else -.095)
    span(23.13,y,3.474,4.79,.37,.089,6,.06)
    for i in range(10):
        x=23.13+(i-4.5)*.452+(.13 if i>4 else -.13)
        a=len(verts)
        # A recessed port behind a chamfered seal and angled metal lip.
        for w,h,z in [(.204,.18,3.566),(.159,.129,3.613),(.133,.097,3.555)]:
            verts.extend([(x+w*u,y+h*v,z) for u,v in [(-.71,-1),(.71,-1),(1,-.57),(1,.57),(.71,1),(-.71,1),(-1,.57),(-1,-.57)]])
        for j0 in range(8):
            b=a+j0;c=a+(j0+1)%8
            face([b,c,c+8,b+8],2 if j0==4 else 6)
            face([b+8,c+8,c+16,b+16],3)
        face(list(range(a+16,a+24)),7)
for s in [-1,1]:
    span(23.13+2.58*s,0,3.45,.16,4.39,.27,6,.05)
    for j in range(9):
        span(23.13+2.58*s,(j-4)*.48,3.619,.089,.23,.077,4 if j==4 else 2,.02)
    for j in range(9):
        span(23.13+(j-4)*.45,2.58*s,3.53,.25,.07,.08,1,.01)
span(23.13,0,3.54,.116,4.83,.21,2,.03)
span(23.13,0,3.66,4.91,.091,.06,0,.02)
m=bpy.data.meshes.new('Lantern23');m.from_pydata(verts,[],faces);m.update()
for mat in bpy.data.meshes['Outer bearing'].materials:m.materials.append(mat)
light=bpy.data.materials.new('Cabin');light.diffuse_color=(1,.64,.28,1);m.materials.append(light)
for p,k in zip(m.polygons,inks):p.material_index=k
bm=bmesh.new();bm.from_mesh(m)
bmesh.ops.bevel(bm,geom=[edge for edge in bm.edges if edge.is_manifold and edge.calc_face_angle(0)>.62 and edge.calc_length()>.72],offset=.039,segments=1,affect='EDGES')
bm.to_mesh(m);bm.free();m.update()
assert not m.validate()
m.calc_loop_triangles()
assert sum(t.material_index==7 for t in m.loop_triangles)==600
data=bytearray(b'SA23')+struct.pack('<I',len(m.loop_triangles))
for f in m.loop_triangles:
    for i in f.vertices:
        data+=struct.pack('<3h3bB',*[round(v*1000) for v in m.vertices[i].co],*[round(v*127) for v in f.normal],f.material_index)
(root/'art/lantern23.bin').write_bytes(data)
print('LANTERN TRIS',len(m.loop_triangles))
for i in range(12):
    obj=bpy.data.objects.new('Lantern %02d'%i,m);scene.collection.objects.link(obj)
    obj.rotation_euler.z=i*pi/6
    for n,r in [(1,0),(72,0),(106,2.2),(144,0)]:
        obj.location=(0,0,-r);obj.keyframe_insert(data_path='location',frame=n)
scene.frame_set(1)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'forge/Lantern23.blend'),compress=True)
# Bake the axis convention into each FBX. Keep pivots at the ring centre.
slots=['V18_Indigo','V18_Pearl','V18_Heat','V18_Basalt','V18_Ion','V18_Beacon','V18_Steel','Arc_ffeb96']
for name,key in [('Outer bearing','Race23'),('Sliding vanes','Leaf23'),('Lantern23','Lantern23')]:
    mesh=bpy.data.meshes[name].copy()
    mesh.transform(Matrix.Rotation(pi/2,4,'X')); mesh.update()
    uv=mesh.uv_layers.new(name='Carbon')
    for poly in mesh.polygons:
        axis=max(range(3),key=lambda k:abs(poly.normal[k]))
        for i in poly.loop_indices:
            v=mesh.vertices[mesh.loops[i].vertex_index].co
            uv.data[i].uv=(v[(axis+1)%3]*.53,v[(axis+2)%3]*.53)
    for i in reversed(range(len(mesh.materials))):
        if not any(p.material_index==i for p in mesh.polygons):mesh.materials.pop(index=i)
        else:mesh.materials[i]=bpy.data.materials.get(slots[i]) or bpy.data.materials.new(slots[i])
    bpy.ops.object.select_all(action='DESELECT')
    obj=bpy.data.objects.new(key,mesh);scene.collection.objects.link(obj);obj.select_set(True)
    bpy.context.view_layer.objects.active=obj
    bpy.ops.export_scene.fbx(filepath=str(root/'unreal/DockAssets'/(key+'.fbx')),use_selection=True,object_types={'MESH'},axis_forward='-Y',axis_up='Z',bake_anim=False)
