from pathlib import Path
from mathutils import Vector
import bpy
for tag in ('Relay23','Lantern23','Leaf23','Race23','Vector18'):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=str(Path('unreal/DockAssets',tag+'.fbx').resolve()),use_anim=False)
    for o in bpy.context.scene.objects:
        if o.type!='MESH':continue
        mesh=o.data
        box=[o.matrix_world@Vector(v) for v in o.bound_box]
        print(tag, o.name,o.dimensions[:],box[0][:],box[6][:],[m.name for m in mesh.materials])

        if tag!='Vector18':
            assert mesh.uv_layers.active and not mesh.validate()
            assert len(mesh.materials)==(8 if tag=='Lantern23' else 7)
            for slot in mesh.materials:assert Path('unreal/Content/Orbital18/Paint/MI_'+slot.name+'.uasset').is_file()
            assert 8.5<min(v.x for v in box)<(21.2 if tag=="Relay23" else 20.5) and max(v.x for v in box)<33
            if tag=='Lantern23':
                mesh.calc_loop_triangles()
                assert sum(t.material_index==7 for t in mesh.loop_triangles)==600
print('PASS FBX dimensions, UVs, port and material slots')
