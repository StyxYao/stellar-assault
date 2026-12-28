"""Méridien / rescue aperture. One twelfth of a bearing plus a sliding leaf.
Run from the root using blender -b -t 4 -P forge/meridian22.py.
The web build instantiates the same bevelled geometry as the Blender assembly.
"""
import math, struct, bpy, bmesh
from math import cos,sin,radians as rad, pi
from pathlib import Path
bpy.ops.wm.read_factory_settings(use_empty=True)
mats=[]
for i,(name,c) in enumerate([('Manganese',0x273049),('Ice ceramic',0xb8c6d0),('Burnished brass',0xc18746),('Graphite',0x131929),('Plasma',0x91f5ff),('Safety',0xff5b30),('Nickel',0x58688a)]):
 m=bpy.data.materials.new(name)
 rgb=tuple(((c>>n&255)/255)**2.2 for n in (16,8,0))
 m.diffuse_color=(*rgb,1)
 m.use_nodes=True
 bs=m.node_tree.nodes['Principled BSDF']
 bs.inputs['Base Color'].default_value=m.diffuse_color
 bs.inputs['Metallic'].default_value=.84 if i!=1 else .53
 bs.inputs['Roughness'].default_value=.27 if i!=3 else .5
 if i in (4,5):
  bs.inputs['Emission Color'].default_value=m.diffuse_color
  bs.inputs['Emission Strength'].default_value=4
 mats.append(m)
def seg(r,w,z,d,a,b,k,n=1,skew=0):
 # Tangentially sheared annular sections around the optical axis. Front toward +Z.
 v=len(verts)
 for j in range(n+1):
  angle=rad(a+(b-a)*j/n)
  for side,q in [(0,-1),(1,-1),(1,1),(0,1)]:
   t=angle+rad(skew*side)
   verts.append(((r+w*side)*cos(t),(r+w*side)*sin(t),z+d*q*.5))
 faces.append((v,v+1,v+2,v+3));colors.append(k)
 for j in range(n):
  x=v+j*4
  for e in range(4):
   l=x+e;h=x+(e+1)%4
   faces.append((l,l+4,h+4,h));colors.append(k)
 x=v+n*4
 faces.append((x+3,x+2,x+1,x));colors.append(k)
data=bytearray(b'SA22')
for name in ('Outer bearing','Sliding vanes'):
 verts=[];faces=[];colors=[]
 if name=='Outer bearing':
  seg(13.45,2.25,0,1.4,-14.9,14.9,0,8)
  for r,w,d,k in [(13.1,.28,1.67,2),(13.4,.15,1.63,4),(15.6,.49,1.93,3),(16.22,.22,1.56,2),(16.7,.31,.84,6)]:
   seg(r,w,0,d,-15,15,k,6)
  for j in range(5):
   a=-14.9+6*j
   seg(13.89,1.5,.75,.27,a,a+5.66,1 if j in (0,3) else 6,2,1.3)
   seg(14.01,.12,.915,.055,a+.48,a+4.96,2 if j!=2 else 4,2)
   for u in range(4):
    seg(14.57,.56,.94,.16,a+1.3+u*.8,a+1.82+u*.8,3,1,.35)
   seg(16.18,.75,0,.9,a,a+2.1,1,1,1)
  seg(13.38,4.57,0,2.88,-2.4,2.4,3,3,-1.3)
  seg(13.72,4.44,0,3.13,-1.92,1.92,2,2,-1.3)
  seg(15.8,2.42,0,3.45,-1.62,1.46,1,2,-.65)
  seg(13.08,3.88,0,3.52,-.47,.47,4,1,-1.02)
  for j in range(15):
   a=-14.8+2*j
   seg(12.95-.19*(j%5==0),.42,1.02,.14,a,a+.31,4 if j%5==0 else 1)
  for s in [-1,1]:
   seg(12.73,1.03,0,2.6,s*9-.64,s*9+.64,2)
   seg(12.84,.45,0,2.78,s*9-.34,s*9+.34,5)
 else:
  seg(10.48,2.36,0,.86,-13,11,3,4,5)
  seg(10.38,2.26,0,1.1,-12,10,1,4,5)
  seg(10.34,.29,0,1.35,-12,10,2,5)
  seg(10.22,.12,0,1.13,-12,10,4,4)
  seg(10.89,1.22,0,1.19,-10,7,0,4,3)
  for i in range(6):
   seg(11,1.03,0,1.22,-8+i*2.3,-7+i*2.3,6,1,2)
  for j in range(3):
   seg(10.82,1.47,0,1.48,7+j,7.5+j,5,1,3)
 mesh=bpy.data.meshes.new(name)
 mesh.from_pydata(verts,[],faces)
 for m in mats:mesh.materials.append(m)
 for p,k in zip(mesh.polygons,colors):p.material_index=k
 bm=bmesh.new();bm.from_mesh(mesh)
 bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
 bmesh.ops.bevel(bm,geom=[e for e in bm.edges if e.calc_face_angle(0)>.45],offset=.032,segments=2,affect='EDGES',profile=.5)
 bm.to_mesh(mesh);bm.free();mesh.update()
 mesh.calc_loop_triangles()
 data+=struct.pack('<I',len(mesh.loop_triangles))
 for f in mesh.loop_triangles:
  for index in f.vertices:
   xyz=mesh.vertices[index].co
   data+=struct.pack('<3h3bB',*[round(q*1600) for q in xyz],*[round(q*127) for q in f.normal],f.material_index)
 for i in range(12):
  o=bpy.data.objects.new(name+' %02d'%i,mesh);bpy.context.collection.objects.link(o)
  o.rotation_euler.z=pi*i/6
  if name=='Sliding vanes':
   for frame,r in [(1,0),(72,0),(106,2.3),(144,0)]:
    o.location=(r*cos(pi*i/6),r*sin(pi*i/6),.85+r*.57)
    o.keyframe_insert(data_path='location',frame=frame)
 print('MERIDIAN',name,len(mesh.loop_triangles),'triangles')
bpy.context.scene.frame_end=144
bpy.context.scene.frame_set(1)
Path('art/meridian22.bin').write_bytes(data)
bpy.ops.wm.save_as_mainfile(filepath=str(Path('forge/Meridian22.blend').resolve()),compress=True)
