"""Cold FBX roundtrip for each exported mesh. Run via Blender."""
import bpy, json
from pathlib import Path
from mathutils import Vector
src=Path(__file__).resolve().parents[1]/'unreal/SourceAssets'
stats=json.loads((src/'inventory.json').read_text())
def check(name,kind):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if kind=='fbx':bpy.ops.import_scene.fbx(filepath=str(src/(name+'.fbx')))
    else:bpy.ops.import_scene.gltf(filepath=str(src/(name+'.glb')))
    bpy.context.view_layer.update()
    parts=[o for o in bpy.context.scene.objects if o.type=='MESH']
    bounds=[o.matrix_world@Vector(v) for o in parts for v in o.bound_box]
    size=[round(max(p[k] for p in bounds)-min(p[k] for p in bounds),2) for k in range(3)]
    faces=sum(len(o.data.polygons) for o in parts)
    print('CHECK',name,kind,faces,size,flush=True)
    assert all(o.data.materials for o in parts)
    assert faces==stats[name]['triangles']
    assert all(abs(a-b)<.1 for a,b in zip(size,stats[name]['size_m']))
for name in stats:check(name,'fbx')
check('Station17','glb')
