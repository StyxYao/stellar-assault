"""One 30-degree exterior transfer bridge, in FBX metres. The camera faces +Y."""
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
def radial(r,y,t):
    a=radians(t)
    return Vector((r*cos(a),y,r*sin(a)))
def plate(r,y,t,w,d,h,k):
    a=radians(t)
    u=Vector((cos(a),0,sin(a)));v=Vector((0,1,0))
    z=u.cross(v)
    p=radial(r,y,t)
    shell(p-z*h/2,p+z*h/2,u*w/2,v*d/2,
          [(-1,-.7),(-.85,-1),(.85,-1),(1,-.7),(1,.7),(.85,1),(-.85,1),(-1,.7)],k)
# Four longitudinal rails and two crossed pressure lines. Shared end plane on each sector.
for i in range(12):
    a,b=-15+i*2.5,-12.5+i*2.5
    for r in (30.08,31.75):
        for y in (-2.47,.23):strut(radial(r,y,a),radial(r,y,b),.112,6)
        strut(radial(r,-2.47,a),radial(r,.23,b),.053,3)
    for y in (-2.47,.23):
        strut(radial(30.08,y,a),radial(31.75,y,a),.09,0)
        strut(radial(30.08,y,a if i%2 else b),radial(31.75,y,b if i%2 else a),.074,1)
    strut(radial(30.1,-.15,a),radial(30.1,-2.55,a),.11,6)
    for j in range(2):
        r=30.56+j*.62
        strut(radial(r,-1.24,a),radial(r,-1.24,b),.203,2 if j else 6,12)
        strut(radial(r,-1.24,a+.1),radial(r,-1.24,a+.39),.245,3,12)
    plate(31.84,-2.47,a+.18,.47,.5,.26,2)
    if i%3!=1:
        plate(31.69,-2.68,a+1.25,.48,.22,1.29,0)
        plate(31.72,-2.809,a+1.25,.11,.054,.97,4)
    else:
        plate(31.73,-2.63,a+1.25,.29,.31,.61,1)
# Twin heat exchangers on each sector, outward-facing vanes, cable saddles.
for side in (-1,1):
    t=side*10.1
    for u in (-1,1):
        strut(radial(25.35,.4,side*7.45),radial(30.36,.08,t+u*2.1),.14,6)
        strut(radial(27.63,-.22,side*4.5),radial(30.25,-2.4,t+u*2.1),.118,2)
    plate(28.94,-.98,t,1.91,2.6,2.66,0)
    for n in range(11):
        plate(29.14,-2.13,t-2.1+.42*n,1.63,1.41,.093,6 if n%2 else 2)
    plate(28.16,-2.68,t,.41,.5,2.72,1)
    plate(28.16,-2.95,t,.19,.1,1.84,5)
    for n in range(3):
        y=.65+n*.34
        p=radial(24.8,y,side*7.88)
        for j in range(1,10):
            f=j/9
            q=radial(24.8+4.15*f,y+sin(f*pi)*.9,side*(7.88+f*2.4))
            strut(p,q,.132,3 if n!=1 else 2);p=q
    # Protected steps, white grapples and corner pipes in the cabin close-up.
    for n in range(13):
        x=21.08+n*.34
        strut((x,-4.08,3.32*side),(x,-4.08,3.87*side),.029,1)
    for z in (3.34,3.85):
        strut((20.98,-4.08,z*side),(25.24,-4.08,z*side),.044,2)
    for n in range(4):
        x=21.15+n*1.29
        strut((x,-3.69,3.52*side),(x,-4.13,3.52*side),.065,6)
    for n in range(8):
        t=side*(1.18+n*.82)
        plate(25.76,-3.35,t,.29,.29,.18,1 if n%2 else 3)
plate(31.18,-2.82,0,1.99,1.01,1.92,3)
plate(31.12,-3.39,0,1.8,.27,1.66,1)
plate(31.09,-3.59,0,1.17,.27,1.28,0)
for n in (-1,0,1):
    plate(31.09,-3.748,.61*n,.81,.08,.162,5)
mesh=bpy.data.meshes.new('Relay23')
mesh.from_pydata(vertices,[],faces);mesh.update()
for label in ['V18_Indigo','V18_Pearl','V18_Heat','V18_Basalt','V18_Ion','V18_Beacon','V18_Steel']:
    mesh.materials.append(bpy.data.materials.new(label))
for f,k in zip(mesh.polygons,inks):f.material_index=k
# Web spectators see a 30-degree segment without the film bevel tessellation.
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
(root/'art/relay23.bin').write_bytes(data)
print('GAME RELAY',len(mesh.loop_triangles))
bm=bmesh.new();bm.from_mesh(mesh)
assert all(e.is_manifold for e in bm.edges)
bmesh.ops.bevel(bm,geom=[e for e in bm.edges if e.calc_face_angle(0)>.9 and e.calc_length()>.31],offset=.016,segments=2,affect='EDGES')
bm.to_mesh(mesh);bm.free();mesh.update()
assert not mesh.validate()
uv=mesh.uv_layers.new(name='Carbon')
for p in mesh.polygons:
    du=max(range(3),key=lambda i:abs(p.normal[i]))
    for j in p.loop_indices:
        v=mesh.vertices[mesh.loops[j].vertex_index].co
        uv.data[j].uv=v[(du+1)%3]*.57,v[(du+2)%3]*.57
mesh.calc_loop_triangles()
ob=bpy.data.objects.new('Relay23',mesh);bpy.context.scene.collection.objects.link(ob)
bpy.context.view_layer.objects.active=ob;ob.select_set(True)
print('RELAY',len(mesh.loop_triangles),'triangles',ob.dimensions[:])
bpy.ops.wm.save_as_mainfile(filepath=str(root/'forge/Relay23.blend'),compress=True)
bpy.ops.export_scene.fbx(filepath=str(root/'unreal/DockAssets/Relay23.fbx'),use_selection=True,object_types={'MESH'},axis_forward='-Y',axis_up='Z',bake_anim=False)
