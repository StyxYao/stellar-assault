"""Stellar Assault IV. A suspended cathedral with tapered ivory vanes, windward
glass and recessed amber windows. Blender Z up. One 60m repeat section in flight."""
import bpy,bmesh,struct
from pathlib import Path
from math import pi,cos,sin
bpy.ops.wm.read_factory_settings(use_empty=True)
P=[];F=[];K=[]
def stack(rows,k,n=10,angle=0):
    start=len(P)
    for row in rows:
        z,r,*rest=row
        cx,cy,q=rest if rest else (0,0,r)
        for j in range(n):
            a=(j+.5)*2*pi/n
            x,y=cx+r*cos(a),cy+q*sin(a)
            P.append((cos(angle)*x-sin(angle)*y,sin(angle)*x+cos(angle)*y,z))
    F.append(tuple(reversed(range(start,start+n))))
    for i in range(len(rows)-1):
        j0=start+i*n
        for j in range(n):
            a=j0+j;b=j0+(j+1)%n
            F.append((a,b,b+n,a+n))
    F.append(tuple(range(len(P)-n,len(P))))
    K.extend([k]*(n*(len(rows)-1)+2))
def wing(a,rows,k):
    stack([(z,w,r,0,h) for z,r,w,h in rows],k,4,a)
stack([(-28,.06),(-16,1.28),(-13,2.68),(-11,2.9),(-8,2.04),(3,1.64),(10,1.42),(13,1.12),(17,.25)],3,12)
stack([(-14,1.96),(-12.85,3.46),(-12,3.5),(-11.78,3.29)],2,12)
stack([(-12,3.29),(-11.34,3.41),(-10.9,3.4)],0,12)
stack([(-10.9,3.55),(-10.64,3.39),(-9.85,2.55)],6,12)
stack([(-10,2.61),(-9.84,2.56)],7,12)
for z,r in [(-16,1.46),(-8,2.26),(6,1.84),(10,1.63),(12.7,1.52)]:
    stack([(z-.19,r-.14),(z,r),(z+.23,r)],2,12)
for j in range(6):
    a=j*pi/3
    high=16.2 if j%2 else 10.8
    wing(a,[(-18,1.44,.08,.15),(-11,2.72,.49,1.23),(-5,2.1,.42,1.38),(4,1.85,.46,.91),(high,1.17,.06,.12)],1)
    wing(a,[(-9,2.54,.08,.23),(-4,2.39,.14,.54),(3.2,2.24,.125,.27),(high-2,1.59,.05,.086)],6)
    wing(a,[(-8,2.69,.08,.068),(-4,2.57,.083,.08),(4.7,2.33,.056,.056)],2)
    a+=pi/6
    wing(a,[(-8,2.2,.22,.43),(4.2,1.83,.25,.41),(9,1.72,.12,.15)],0)
    for m in range(6):
        z=m*1.7-6.64;r=2.23-m*.05
        wing(a,[(z,r,.31,.17),(z+.76,r-.02,.26,.18)],7 if (j+m)%4 else 6)
    # Detached choir petals open out above and beneath the ribs.
    if j%2==0:
        wing(a,[(-13,2.6,.35,.68),(-10.7,4,.64,1.31),(-8.8,4.38,.49,1.11),(-4.6,4.84,.07,.09)],1)
        wing(a,[(-12,3.8,.2,.13),(-10.1,4.71,.16,.18),(-6.7,4.98,.057,.06)],2)
        wing(a,[(2.6,1.62,.25,.3),(9.9,2.73,.46,1.03),(13,3.43,.49,.95),(23.8,4.31,.035,.1)],1)
        wing(a,[(8.8,2.97,.18,.21),(13,3.84,.23,.42),(18.6,4.18,.062,.091)],2)
    else:
        wing(a,[(-24,1.93,.05,.16),(-15,2.75,.36,.75),(-12,2.67,.41,.86)],6)
stack([(12.9,1.22),(16.52,.99),(23,.43),(29,.054)],1,8)
stack([(15.51,1.15),(16.1,1.17)],2,8)
stack([(16.1,1.08),(16.29,1.04)],4,8)
mesh=bpy.data.meshes.new('Spire26')
mesh.from_pydata(P,[],F);mesh.update()
for label,rgb in zip(['Obsidian','Pearl','Bronze','Undercroft','Sky','Beacon','Slate','Nave'],[(.02,.09,.18),(.73,.81,.87),(.71,.36,.07),(.008,.019,.05),(.39,.81,1),(.95,.2,.05),(.18,.23,.29),(1,.72,.28)]):
    mat=bpy.data.materials.new(label);mat.diffuse_color=(*rgb,1)
    mat.metallic=.67;mat.roughness=.33
    mesh.materials.append(mat)
for poly,k in zip(mesh.polygons,K):poly.material_index=k
mesh.calc_loop_triangles()
def pack(v,s):return (round(v[0]*s),round(v[2]*s),round(-v[1]*s))
buf=bytearray(b'SA23')+struct.pack('<I',len(mesh.loop_triangles))
for t in mesh.loop_triangles:
    for i in t.vertices:buf+=struct.pack('<3h3bB',*pack(mesh.vertices[i].co,1000),*pack(t.normal,127),t.material_index)
Path('art/spire26.bin').write_bytes(buf)
print('LOD',len(mesh.loop_triangles))
bm=bmesh.new();bm.from_mesh(mesh)
assert all(e.is_manifold for e in bm.edges)
bmesh.ops.bevel(bm,geom=[e for e in bm.edges if e.calc_face_angle(0)>.62 and e.calc_length()>.25],offset=.031,segments=3,clamp_overlap=True,affect='EDGES')
bmesh.ops.dissolve_degenerate(bm,dist=.0001,edges=list(bm.edges))
bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
bm.to_mesh(mesh);bm.free();mesh.update()
assert not mesh.validate()
mesh.calc_loop_triangles()
uv=mesh.uv_layers.new(name='Spire26')
for f in mesh.polygons:
    a=max(range(3),key=lambda i:abs(f.normal[i]))
    for j in f.loop_indices:
        v=mesh.vertices[mesh.loops[j].vertex_index].co
        uv.data[j].uv=v[(a+1)%3]*.28,v[(a+2)%3]*.28
ob=bpy.data.objects.new('Spire26',mesh)
bpy.context.scene.collection.objects.link(ob)
bpy.context.view_layer.objects.active=ob;ob.select_set(True)
print('MASTER',len(mesh.loop_triangles))
bpy.ops.wm.save_as_mainfile(filepath=str(Path('forge/Spire26.blend').resolve()),compress=True)
