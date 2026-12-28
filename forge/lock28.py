"""Machine one curved ceramic jaw, export the closed assembly and a shared game sector."""
from math import sin,cos,pi
from pathlib import Path
import bpy,bmesh,struct

bpy.ops.wm.read_factory_settings(use_empty=True)
points,faces,slots=[],[],[]
def arc(start,end,inner,outer,z,depth,slot,steps=12,sweep=0):
    base=len(points)
    def face(f):
        faces.append(f)
        slots.append(slot)
    for k in range(steps+1):
        for radius,height in [(inner,z),(outer,z),(outer,z+depth),(inner,z+depth)]:
            a=start+(end-start)*k/steps+(sweep if radius==outer else 0)
            points.append((radius*cos(a),radius*sin(a),height))
        if k:
            for j in range(4):
                a=base+4*k+j
                b=base+4*k+(j+1)%4
                face((a-4,b-4,b,a))
    face(tuple(range(base,base+4)))
    face(tuple(reversed(range(base+steps*4,base+steps*4+4))))

# Six interlocking jaws with recessed light pipes and a calibrated outer scale.
arc(-.49,.49,.49,.93,.04,.22,0,18,.08)
arc(-.48,.48,.52,.88,.24,.12,1,16,.07)
arc(-.46,.46,.57,.735,.359,.056,0,12,.095)
arc(-.42,.42,.599,.663,.413,.028,3)
arc(-.45,.45,.47,.514,.223,.185,2)
arc(-.42,.24,.904,1.015,.105,.182,2,12,.11)
arc(-.35,.21,.929,.981,.286,.022,0)
arc(-.4,-.19,.78,.875,.352,.067,3,5,.05)
for i in range(8):
    a=.39-i*.068
    arc(a,a+.032,.775,.881 if i%3==0 else .836,.356,.06,2 if i%3 else 3,2,.043)
for i in range(4):
    a=-.45+.25*i
    arc(a,a+.2,.349,.495,.17,.115,1,5,.022)
arc(.27,.43,.87,1.12,.095,.21,1,5,.15)
arc(.33,.38,.94,1.09,.30,.03,3,3,.08)
mesh=bpy.data.meshes.new('Escapement')
mesh.from_pydata(points,[],faces)
for name,c in zip(['Graphite','Platinum','Gold','Plasma'],[(.02,.04,.081),(.6,.72,.84),(.95,.52,.139),(.075,.81,1.)]):
    mat=bpy.data.materials.new(name)
    mat.diffuse_color=(*c,1)
    mesh.materials.append(mat)
for p,m in zip(mesh.polygons,slots):p.material_index=m
bm=bmesh.new()
bm.from_mesh(mesh)
bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
bm.to_mesh(mesh)
bm.free()
mesh.calc_loop_triangles()
raw=bytearray()
for f in mesh.loop_triangles:
    for j in f.vertices:
        raw.extend(struct.pack('<hhhh',*(round(v*8192) for v in mesh.vertices[j].co),f.material_index))
Path('art/lock28.bin').write_bytes(raw)
print('Triangles per sector',len(raw)//24)
for i in range(6):
    obj=bpy.data.objects.new('Jaw.%02d'%i,mesh)
    bpy.context.collection.objects.link(obj)
    obj.rotation_euler.z=pi*i/3
    mod=obj.modifiers.new('Machine polish','BEVEL')
    mod.width=.006
    mod.segments=3
    mod.limit_method='ANGLE'
bpy.ops.wm.save_as_mainfile(filepath=str(Path('forge/Lock28.blend').resolve()),compress=True)
bpy.ops.export_scene.fbx(filepath=str(Path('unreal/DockAssets/Lock28.fbx').resolve()),object_types={'MESH'},axis_forward='-Y',axis_up='Z',mesh_smooth_type='FACE',bake_anim=False)
