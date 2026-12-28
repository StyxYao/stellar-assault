"""Silent manifest ship. Blender metres, +Y forward, 24m between cap and tail."""
import bpy,bmesh,math,struct
from math import sin,cos,pi
from mathutils import Vector
from pathlib import Path
root=Path.cwd()
bpy.ops.wm.read_factory_settings(use_empty=True)
vs=[]; faces=[]; inks=[]
# Extrude successive elliptical stations. A consistent winding preserves smooth
# silhouette on the game mesh and gives the bevel solver closed edge loops.
def shell(rows,k,n=8,tilt=0):
    base=len(vs)
    for y,x,z,w,h in rows:
        for i in range(n):
            a=2*pi*(i+.5)/n+tilt
            vs.append((x+w*cos(a),y,z+h*sin(a)))
    faces.append(tuple(range(base,base+n)))
    for start in range(base,base+n*(len(rows)-1),n):
        for i in range(n):
            a=start+i;b=start+(i+1)%n
            faces.append((a,a+n,b+n,b))
    faces.append(tuple(reversed(range(len(vs)-n,len(vs)))))
    inks.extend([k]*(2+n*(len(rows)-1)))
def rib(x,z,a,b,w,h,k,n=8):
    shell([(a,x,z,w,h),(b,x,z,w,h)],k,n)
def box(x,z,y,w,h,l,k):
    rib(x,z,y-l/2,y+l/2,w*.707107,h*.707107,k,4)
def capsule(x,z,a,b,w,h,k):
    d=min(.31,(b-a)*.23)
    shell([(a,x,z,.77*w,.77*h),(a+d,x,z,w,h),(b-d,x,z,w,h),(b,x,z,.69*w,.69*h)],k)
# Tapered undercarriage, armoured brow and tall stepped navigation bridge
shell([(-10.9,0,0,2.6,2.7),(-8,0,0,3.5,3.2),(6,0,0,3.35,3.2),
       (9,0,.24,3.4,3.13),(11.8,0,-.55,1.6,1.63),(12,0,-.6,1.1,.96)],0,12)
shell([(5.85,0,.28,3.78,3.66),(8.4,0,.33,3.75,3.59),(11.31,0,-.35,2.36,2.5)],1,12)
for y,r,k in [(6.07,3.86,2),(6.47,3.86,5),(6.76,3.86,2),(8.35,3.79,6)]:
    rib(0,.32,y,y+.16,r,r*.98,k,12)
capsule(0,3.66,3.76,8.3,2.4,.95,3)
capsule(0,4.05,4.75,8.38,2.32,.31,4)
capsule(0,4.53,4.51,8.24,2.58,.42,1)
for x in (-1.59,-.92,0,.92,1.59):box(x,4.11,8.38,.12,.74,.15,3)
for j in range(7):
    y=-7.72+j*2.04
    capsule(0,-.2,y-.94,y+.94,3.98,3.82,6 if j%3 else 1)
    for s in (-1,1):
        # Seven pairs of independent pressurised evacuation cabins
        capsule(3.36*s,.42,y-.84,y+.84,1.21,1.82,1 if j not in (1,5) else 2)
        box(4.48*s,.62,y,.21,.58,1.34,3)
        for v in (-1,0,1):box(4.6*s,.64,y+.4*v,.065,.21,.23,7)
        box(1.55*s,3.44,y,1.32,.24,1.59,0)
        box(1.55*s,3.59,y,.98,.07,.25,4 if j==6 else 6)
        box(3.78*s,-1.32,y,.41,.17,1.53,6)
    box(0,3.63,y,1.31,.26,1.88,3)
for s in (-1,1):
    for x in (.44,2.48):
        rib(s*x,3.47 if x<1 else 2.94,-9.6,5.81,.14,.16,2)
    # Swept booms, docking runners and engine cowls
    shell([(-7,s*4.51,-.35,3.78,.38),(-5.4,s*4.87,-.08,4.1,.76),
           (-.65,s*4.47,0,4.41,.89),(4.93,s*3.04,.2,1.7,.83)],0)
    x=s*8.2
    shell([(-7,x,0,1.59,1.56),(-4,x,0,1.94,1.89),(3.25,x,0,1.68,1.84),
           (6.4,x,-.51,.91,1.13),(7.64,x,-.6,.49,.64)],1,12)
    for y,r,k in [(-7.8,1.42,4),(-7.55,1.66,3),(-7.23,1.7,6),(-6.6,1.76,3),(-5.4,1.91,2),(-4.97,1.93,5),(-4.7,1.94,2),(2.8,1.83,0)]:
        rib(x,0,y,y+.26,r,r,k,12)
    rib(x,0,-7.9,-7.61,.85,.85,3,12)
    rib(x,0,-7.95,-7.71,.58,.58,4,12)
    for j in range(6):
        box(x,1.877,-3.8+j*.72,1.16,.13,.46,6)
        box(x+s*1.805,.16,-3.6+j*.81,.1,.28,.51,0)
    capsule(x,1.78,.44,3.3,.65,.31,3)
    box(x,2.07,1.91,.25,.084,2.08,4)
    box(x,-.43,7.64,.45,.28,.12,4)
    for j in range(4):
        box(s*(5.1+j*.45),.766,-2.-.55*j,.17,.078,3.35,2 if j<3 else 7)
for y,r,k in [(-9.22,3.34,6),(-9.85,3.15,2),(-10.3,3.14,3),(-10.74,3.1,6),(-11.06,2.97,3),(-11.52,2.68,4),(-11.76,1.93,3),(-11.9,.93,4)]:
    rib(0,0,y,y+.46,r,r,k,16)
for j in range(12):
    a=pi*j/6
    rib(2.95*cos(a),2.95*sin(a),-11.32,-8.72,.21,.21,6,6)
mesh=bpy.data.meshes.new('Ark26')
mesh.from_pydata(vs,[],faces);mesh.update()
for label in ['V18_Indigo','V18_Pearl','V18_Heat','V18_Basalt','V18_Ion','V18_Beacon','V18_Steel','Arc_ffeb96']:
    mesh.materials.append(bpy.data.materials.new(label))
for f,k in zip(mesh.polygons,inks):f.material_index=k
# Web spectators see the rescue ship without the film bevel tessellation.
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
(root/'art/ark26.bin').write_bytes(data)
print('GAME ARK',len(mesh.loop_triangles))
bm=bmesh.new();bm.from_mesh(mesh)
assert all(e.is_manifold for e in bm.edges)
bmesh.ops.bevel(bm,geom=[e for e in bm.edges if e.calc_face_angle(0)>.9 and e.calc_length()>.31],offset=.023,segments=2,affect='EDGES')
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
ob=bpy.data.objects.new('Ark26',mesh);bpy.context.scene.collection.objects.link(ob)
bpy.context.view_layer.objects.active=ob;ob.select_set(True)
print('ARK',len(mesh.loop_triangles),'triangles',ob.dimensions[:])
bpy.ops.wm.save_as_mainfile(filepath=str(root/'forge/Ark26.blend'),compress=True)
bpy.ops.export_scene.fbx(filepath=str(root/'unreal/DockAssets/Ark26.fbx'),use_selection=True,object_types={'MESH'},axis_forward='-Y',axis_up='Z',mesh_smooth_type='FACE',bake_anim=False)
