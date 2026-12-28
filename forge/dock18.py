"""Prepare single-mesh static hero assets with tiled, metric, tangent-safe UVs."""
from pathlib import Path
import bpy,json
root=Path(__file__).resolve().parents[1]
folder=root/'unreal/DockAssets'
folder.mkdir(exist_ok=True)
src=root/'unreal/SourceAssets'
inventory=json.loads((src/'inventory.json').read_text())
catalog={}
for name in ['Vector18',*inventory]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system='METRIC'
    assert 'FINISHED' in bpy.ops.import_scene.fbx(filepath=str(src/(name+'.fbx')),use_anim=False)
    objects=[o for o in bpy.context.scene.objects if o.type=='MESH']
    for o in objects:o.select_set(True)
    bpy.context.view_layer.objects.active=objects[0]
    if len(objects)>1:bpy.ops.object.join()
    bpy.ops.object.transform_apply(location=True,rotation=True,scale=True)
    ob=bpy.context.object
    ob.data.name=ob.name=name
    m=ob.data
    bpy.ops.object.material_slot_remove_unused()
    while len(m.uv_layers):m.uv_layers.remove(m.uv_layers[0])
    layer=m.uv_layers.new(name='Armor')
    dims=list(ob.dimensions)
    tile=5.4054 if max(dims)<45 else max(dims)/16
    for f in m.polygons:
        n=f.normal
        axis=max(range(3),key=lambda j:abs(n[j]))
        a,b=[(1,2),(2,0),(0,1)][axis]
        sign=1 if n[axis]>=0 else -1
        for li in f.loop_indices:
            p=m.vertices[m.loops[li].vertex_index].co
            layer.data[li].uv=(p[a]*sign/tile,p[b]/tile)
    m.update()
    m.calc_loop_triangles()
    if name in inventory:
        assert max(abs(x-y) for x,y in zip(dims,inventory[name]['size_m']))<.05,(dims,name)
    slots=[mat.name for mat in m.materials]
    assert len(slots)==len(set(slots))
    catalog[name]=dict(size_m=dims,slots=slots,triangles=len(m.loop_triangles),tile_m=tile)
    assert 'FINISHED' in bpy.ops.export_scene.fbx(filepath=str(folder/(name+'.fbx')),object_types={'MESH'},apply_unit_scale=True,axis_forward='-Y',axis_up='Z',bake_anim=False,mesh_smooth_type='FACE',use_triangles=True,add_leaf_bones=False)
    print('DOCK',name,len(m.loop_triangles),len(slots),flush=True)
(folder/'catalog.json').write_text(json.dumps(catalog,indent=2))
