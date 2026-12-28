"""Run in Blender background after node forge/extract17.mjs."""
import bpy, json, sys
from pathlib import Path
from functools import lru_cache
from mathutils import Vector
root = Path(__file__).resolve().parents[1]
dest = root / "unreal/SourceAssets"
dest.mkdir(parents=True,exist_ok=True)
palette = [0x0c1322,0x192938,0x35455c,0x5d7387,0x889caf,0xb3c2d2,0xe1eaf1,
           0x502033,0x932c2a,0xde4c2b,0x915e2e,0xe1af62,0x523996,0x307fc5,0x117a85]
lamps = [0xff290c,0xff9933,0xffeb96,0x3affda,0x38bfff,0xd8ffff,0xbd4eff,0xff408c]
def rgb(c):return tuple((c>>i)&255 for i in (16,8,0))
@lru_cache(None)
def match(c,lit):
    return min(lamps if lit else palette,key=lambda v:sum((a-b)**2 for a,b in zip(rgb(v),rgb(c))))
def material(c,lit):
    key=('Arc_' if lit else 'Alloy_')+format(c,'06x')
    if key in bpy.data.materials:return bpy.data.materials[key]
    m=bpy.data.materials.new(key)
    m.diffuse_color=tuple((i/255)**2.2 for i in rgb(c))+(1,)
    m.use_nodes=True
    bs=m.node_tree.nodes.get('Principled BSDF').inputs
    bs['Base Color'].default_value=m.diffuse_color
    bs['Metallic'].default_value=0 if lit else .56
    bs['Roughness'].default_value=.36
    if lit:
        bs['Emission Color'].default_value=m.diffuse_color
        bs['Emission Strength'].default_value=3.5
    return m
stats={}
for src in sorted((root/'build/meshes17').glob('*.json')):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene=bpy.context.scene
    scene.unit_settings.system='METRIC'
    name=src.stem
    total=0
    for j,batch in enumerate(json.loads(src.read_text())):
        pts,idx,cols,lit=(batch[k] for k in ('points','idx','colors','glow'))
        # Compact indexed submeshes before FBX to avoid stray unreferenced bounds.
        remap={}
        faces=[tuple(remap.setdefault(i,len(remap)) for i in f) for f in idx]
        if not faces:continue
        mesh=bpy.data.meshes.new(f'{name}_J{batch["joint"]}_{j:02}')
        mesh.from_pydata([pts[i] for i in remap],[],faces)
        chosen=[match(cols[f[0]],lit) for f in idx]
        slots=sorted(set(chosen))
        for col in slots: mesh.materials.append(material(col,lit))
        mesh.polygons.foreach_set('material_index',[slots.index(c) for c in chosen])
        mesh.validate()
        mesh.update()
        total+=len(mesh.polygons)
        scene.collection.objects.link(bpy.data.objects.new(mesh.name,mesh))
    path=dest/name
    stats[name]={'triangles':total,'pieces':len(scene.objects),'size_m':[round(max(o.bound_box[i][k] for o in scene.objects for i in range(8))-min(o.bound_box[i][k] for o in scene.objects for i in range(8)),2) for k in range(3)]}
    print('EXPORT',name,stats[name],flush=True)
    assert 'FINISHED' in bpy.ops.export_scene.fbx(filepath=str(path)+'.fbx',object_types={'MESH'},apply_unit_scale=True,axis_forward='-Y',axis_up='Z',add_leaf_bones=False,bake_anim=False)
    if name=='Station17':
        for area in bpy.context.screen.areas:
            if area.type=='VIEW_3D':
                area.spaces.active.clip_end=40000
                area.spaces.active.region_3d.view_distance=2350
                area.spaces.active.shading.color_type='MATERIAL'
        bpy.ops.wm.save_as_mainfile(filepath=str(root/'build/Station17-Full.blend'),compress=True)
        assert 'FINISHED' in bpy.ops.export_scene.gltf(filepath=str(path)+'.glb',export_format='GLB')
assert len(stats)==15
(dest/'inventory.json').write_text(json.dumps(stats,indent=2))
