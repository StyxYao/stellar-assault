"""One watchmaker's spear, built in the XZ plane. Revolve about Y in UE or Z in the browser."""
from pathlib import Path
from math import sin,cos,pi
import bpy,bmesh,struct
bpy.ops.wm.read_factory_settings(use_empty=True)
verts=[];faces=[];slots=[]
def needle(x,z,rise,span,width,depth,angle,mat,lit=-1):
    # six long tapered planes terminating at a double-bevelled tip
    first=len(verts)
    for k,(t,w,h) in enumerate([(0,.05,.16),(.18,.92,.6),(.27,1.,1.),(.56,.72,.8),(.92,.17,.21),(1,.008,.03)]):
        for j in range(6):
            a=j*pi/3
            dx=t*span;dz=sin(a)*width*w
            verts.append((x+dx*cos(angle)-dz*sin(angle),rise+cos(a)*depth*h,z+dx*sin(angle)+dz*cos(angle)))
            if k:
                q=first+6*k+j;s=first+6*k+(j+1)%6
                faces.append((q-6,s-6,s,q));slots.append(lit if j==0 and lit>=0 and k in (2,4) else mat)
    for n in (0,30):faces.append(tuple(first+n+j for j in range(6)));slots.append(mat)
needle(1.45,0,0,7.43,.67,.78,0,0,4)
needle(2,0,.41,6.38,.28,.43,0,1,5)
needle(2.35,0,.69,5.6,.034,.17,0,5)
for side in (-1,1):
    needle(1.74,side*.1,.015,5.38,.26,.35,side*.166,2,5)
    needle(2.16,side*.16,.21,3.41,.183,.21,side*.28,3,4)
    needle(3.55,side*.57,.17,2.77,.144,.12,side*.315,1,5)
    for k in range(7):
        needle(2.65+.435*k,side*(.18+.049*k),.68-.046*k,1.21-.08*k,.089,.088,side*.49,3 if k%3 else 2,5)
    for k in range(5):
        needle(2.63+.22*k,side*(.31+.11*k),.05,1.48-.20*k,.08,.09,side*.62,1,4)
mesh=bpy.data.meshes.new('Parallax')
mesh.from_pydata(verts,[],faces)
for name,c in zip(['V18_Indigo','V18_Pearl','V18_Heat','V18_Steel','V18_Ion','V18_Beacon'],[(.03,.05,.14),(.48,.73,.95),(.87,.31,.05),(.14,.22,.36),(.025,.65,1.),(1.,.74,.23)]):
    mat=bpy.data.materials.new(name);mat.diffuse_color=(*c,1);mesh.materials.append(mat)
for p,m in zip(mesh.polygons,slots):p.material_index=m
bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
o=bpy.data.objects.new('Iris27',mesh)
bpy.context.collection.objects.link(o)
bpy.context.view_layer.objects.active=o;o.select_set(True)
mesh.calc_loop_triangles()
buf=bytearray()
for f in mesh.loop_triangles:
    for j in f.vertices:
        x,y,z=mesh.vertices[j].co
        buf.extend(struct.pack('<hhhh',round(x*3200),round(z*3200),round(y*3200),f.material_index))
Path('art/iris27.bin').write_bytes(buf)
print('Tri',len(buf)//24)
be=o.modifiers.new('Polished edges','BEVEL');be.width=.009;be.segments=3;be.limit_method='ANGLE'
bpy.ops.wm.save_as_mainfile(filepath=str(Path('forge/Iris27.blend').resolve()),compress=True)
bpy.ops.export_scene.fbx(filepath=str(Path('unreal/DockAssets/Iris27.fbx').resolve()),use_selection=True,object_types={'MESH'},axis_forward='-Y',axis_up='Z',mesh_smooth_type='FACE',bake_anim=False)
