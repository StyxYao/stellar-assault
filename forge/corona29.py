"""Convert Bob's metre-scale GLB into a shared browser/Unreal mesh in XZ."""
from pathlib import Path
import bpy,bmesh,struct
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(Path('forge/Corona29.glb').resolve()))
verts=[];faces=[];slots=[]
lookup=dict(Keel=0,Crown=2,Pin=4,Edge=1,Vein=5,Flute=2,Spur=3,Index=5)
for part in list(bpy.context.scene.objects):
    if part.type!='MESH':continue
    print(part.name,tuple(round(x,3) for x in part.dimensions))
    off=len(verts)
    for v in part.data.vertices:
        x,y,z=part.matrix_world@v.co
        verts.append((x,z-.29,y))
    for poly in part.data.polygons:
        faces.append(tuple(off+i for i in poly.vertices))
        slots.append(lookup[part.name])
assert max(x for x,y,z in verts)>8.9 and max(y for x,y,z in verts)<.52 and set(slots)==set(range(6))
bpy.ops.wm.read_factory_settings(use_empty=True)
mesh=bpy.data.meshes.new('Escapement')
mesh.from_pydata(verts,[],faces)
for name,c in zip(['V18_Indigo','V18_Pearl','V18_Heat','V18_Steel','V18_Ion','V18_Beacon'],[(.03,.05,.14),(.48,.73,.95),(.87,.31,.05),(.14,.22,.36),(.025,.65,1.),(1.,.74,.23)]):
    mat=bpy.data.materials.new(name);mat.diffuse_color=(*c,1);mesh.materials.append(mat)
for p,m in zip(mesh.polygons,slots):p.material_index=m
bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
o=bpy.data.objects.new('Corona29',mesh)
bpy.context.collection.objects.link(o)
bpy.context.view_layer.objects.active=o;o.select_set(True)
mesh.calc_loop_triangles()
buf=bytearray()
for f in mesh.loop_triangles:
    for j in f.vertices:
        x,y,z=mesh.vertices[j].co
        buf.extend(struct.pack('<hhhh',round(x*3200),round(z*3200),round(y*3200),f.material_index))
Path('art/corona29.bin').write_bytes(buf)
print('Tri',len(buf)//24)
be=o.modifiers.new('Polished edges','BEVEL');be.width=.009;be.segments=3;be.limit_method='ANGLE'
bpy.ops.wm.save_as_mainfile(filepath=str(Path('forge/Corona29.blend').resolve()),compress=True)
bpy.ops.export_scene.fbx(filepath=str(Path('unreal/DockAssets/Corona29.fbx').resolve()),use_selection=True,object_types={'MESH'},axis_forward='-Y',axis_up='Z',mesh_smooth_type='FACE',bake_anim=False)
