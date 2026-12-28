"""Thermal separator for sector three. Distances in metres, local Z points up."""
from pathlib import Path
import math,bpy,bmesh
from mathutils import Vector
from math import sin,cos,radians,pi
root=Path.cwd()
bpy.ops.wm.read_factory_settings(use_empty=True)
vertices=[];faces=[];inks=[]
def face(idx,k):
    faces.append(idx);inks.append(k)
def shell(a,b,u,v,outline,k):
    i=len(vertices);n=len(outline)
    for p in a,b:
        vertices.extend(p+x*u+y*v for x,y in outline)
    face(tuple(range(i+n-1,i-1,-1)),k)
    face(tuple(range(i+n,i+2*n)),k)
    for j in range(n):
        l=i+j;r=i+(j+1)%n
        face((l,r,r+n,l+n),k)
def strut(a,b,r,k,edges=8):
    a,b=Vector(a),Vector(b)
    w=(b-a).normalized()
    u=w.orthogonal().normalized()*r;v=w.cross(u)
    shell(a,b,u,v,[(cos(2*pi*j/edges),sin(2*pi*j/edges)) for j in range(edges)],k)

# A flared pressure vessel with individual ceramic staves, concentric
# heat shields and a suspended central induction stack. The upper bore is open.
def cylinder(r,z,end,k,n=24):
    strut((0,0,z),(0,0,end),r,k,n)
def at(r,a,z):
    return Vector((cos(a)*r,sin(a)*r,z))
def strip(a,width,r0,r1,h0,h1,thick,k):
    base=len(vertices)
    for z,r in ((h0,r0),(h1,r1)):
        for radius,angle in ((r-thick,a-width),(r,a-width),(r,a+width),(r-thick,a+width)):
            vertices.append(at(radius,angle,z))
    face(tuple(base+i for i in (3,2,1,0)),k)
    face(tuple(base+i for i in (4,5,6,7)),k)
    for j in range(4):
        i=base+j;n=base+(j+1)%4
        face((i,n,n+4,i+4),k)
def band(r,z,h,k,n=24):
    for i in range(n):strip(2*pi*i/n,pi*.999/n,r,r,z,z+h,.24,k)
cylinder(2.22,-14,-6,3)
cylinder(1.82,-6.3,-2.9,2)
cylinder(1.56,-3.1,1.81,3)
cylinder(1.41,1.8,2.19,7)
for j in range(12):
    cylinder(1.92+sin(j*.61)*.12,-2.92+j*.39,-2.79+j*.39,6 if j%3 else 2)
for z,r,h,k in ((-10,3.36,.41,3),(-8,3.25,.28,2),(-6.33,2.88,.45,6),(-5.94,2.85,.21,5),
                (-3.18,2.65,.35,3),(-2.79,2.71,.29,1),(-2.47,2.67,.11,5),(.5,2.38,.18,6),
                (2.55,2.57,.34,2),(2.9,2.55,.17,7),(3.09,2.65,.33,3),(5.21,3.36,.29,6)):
    band(r,z,h,k)
for j in range(16):
    a=pi*j/8
    strip(a,.189,3.14,2.7,-9.9,-6.14,.31,0 if j%2 else 6)
    strip(a,.172,2.69,2.45,-5.8,-3.15,.19,3)
    strip(a,.137,2.72,2.5,-5.36,-3.65,.1,6 if j%4 else 1)
    strip(a,.049,2.71,2.57,-4.99,-3.86,.06,5)
    strip(a,.13,2.45,2.36,-2.44,.52,.22,3)
    strip(a,.094,2.48,2.37,-2.1,.44,.14,2)
    strip(a,.10,2.35,2.42,.62,2.56,.17,6)
    strip(a,.071,2.36,2.43,.81,2.48,.08,5)
    strip(a,.187,2.38,3.17,3.3,5.35,.21,0)
    strip(a,.156,2.54,3.34,3.51,5.16,.22,6)
    strip(a,.11,2.6,3.24,3.68,4.79,.11,3)
    strip(a,.134,3.37,3.78,5.48,6.82+.74*(j%2),.24,3 if j%2 else 1)
    strip(a,.09,3.19,3.51,5.57,6.44,.06,5)
    # Staggered risers, copper expansion loops and their insulated saddles.
    b=a+.176
    strut(at(2.49,b,-2.91),at(2.36,b,2.67),.112,6)
    if j%2: continue
    p=at(2.64,b,-9.68)
    for h,r in [(-6.66,3.45),(-5.68,3.7),(-3.52,3.67),(-2.81,3.26),(-2.08,3.26),(-1.59,2.45)]:
        q=at(r,b,h)
        strut(p,q,.21,2)
        strut(p,p.lerp(q,.16),.264,3)
        p=q
    strut(at(3.25,a,5.58),at(3.19,a,7.77),.066,6,6)
    strut(at(3.19,a,7.77),at(3.19,a,8.13),.105,4,6)
    for n in range(5):
        z=.76+n*.32
        strut(at(2.41,a-.11,z),at(2.41,a+.11,z),.035,3,5)
mesh=bpy.data.meshes.new('Kiln24')
mesh.from_pydata(vertices,[],faces);mesh.update()
for label in ['V18_Indigo','V18_Pearl','V18_Heat','V18_Basalt','V18_Ion','V18_Beacon','V18_Steel','Arc_ffeb96']:
    mesh.materials.append(bpy.data.materials.new(label))
for f,k in zip(mesh.polygons,inks):f.material_index=k
# Web spectators see one separator without the film bevel tessellation.
# Store radial, vertical and forward in mm using the game's SA23 layout.
import struct
mesh.calc_loop_triangles()
data=bytearray(b'SA23')+struct.pack('<I',len(mesh.loop_triangles))
def game(v,scale):
    return (round(v.x*scale),round(v.z*scale),round(-v.y*scale))
for f in mesh.loop_triangles:
    for i in f.vertices:
        data+=struct.pack('<3h3bB',*game(mesh.vertices[i].co,1000),*game(f.normal,127),f.material_index)
(root/'art').mkdir(exist_ok=True)
(root/'art/kiln24.bin').write_bytes(data)
print('GAME KILN',len(mesh.loop_triangles))
bm=bmesh.new();bm.from_mesh(mesh)
assert all(e.is_manifold for e in bm.edges)
bmesh.ops.bevel(bm,geom=[e for e in bm.edges if e.calc_face_angle(0)>.9 and e.calc_length()>.31],offset=.028,segments=2,affect='EDGES')
bmesh.ops.dissolve_degenerate(bm,dist=0.00025,edges=list(bm.edges))
bmesh.ops.triangulate(bm,faces=list(bm.faces))
print('MIN FACE', min(f.calc_area() for f in bm.faces))
bm.to_mesh(mesh);bm.free();mesh.update()
assert not mesh.validate()
uv=mesh.uv_layers.new(name='Carbon')
for p in mesh.polygons:
    du=max(range(3),key=lambda i:abs(p.normal[i]))
    for j in p.loop_indices:
        v=mesh.vertices[mesh.loops[j].vertex_index].co
        uv.data[j].uv=v[(du+1)%3]*.57,v[(du+2)%3]*.57
mesh.calc_loop_triangles()
ob=bpy.data.objects.new('Kiln24',mesh);bpy.context.scene.collection.objects.link(ob)
bpy.context.view_layer.objects.active=ob;ob.select_set(True)
print('KILN',len(mesh.loop_triangles),'triangles',ob.dimensions[:])
bpy.ops.wm.save_as_mainfile(filepath=str(root/'forge/Kiln24.blend'),compress=True)
bpy.ops.export_scene.fbx(filepath=str(root/'unreal/DockAssets/Kiln24.fbx'),use_selection=True,object_types={'MESH'},axis_forward='-Y',axis_up='Z',mesh_smooth_type='FACE',bake_anim=False)
