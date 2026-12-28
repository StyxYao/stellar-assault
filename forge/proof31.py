"""Blender FBX roundtrip and close-up, run from the root of the source package."""
from pathlib import Path
import bpy,sys,math
from mathutils import Vector
sys.path.insert(0,str(Path('unreal').resolve()))
from check31 import palette31
palette=palette31()
def studio():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=str(Path('unreal/DockAssets/Pulse31.fbx').resolve()))
    s=bpy.context.scene
    [obj]=[o for o in s.objects if o.type=='MESH']
    m=obj.data
    m.calc_loop_triangles()
    print('FBX',len(m.loop_triangles),obj.dimensions[:],[p.name for p in m.materials])
    assert len(m.loop_triangles)==8988 and len(m.uv_layers)>0
    assert {m.materials[f.material_index].name for f in m.polygons}==set(palette)
    assert all(f.normal.length>.95 and math.isfinite(f.area) for f in m.polygons)
    for mat in m.materials:
        parent,rgb,alloy,rough,drive=palette[mat.name]
        mat.use_nodes=True
        shader=mat.node_tree.nodes.get('Principled BSDF')
        for key,v in [('Base Color',(*rgb,1)),('Metallic',alloy),('Roughness',rough),
                      ('Emission Color',(*rgb,1)),('Emission Strength',3*drive)]:
            shader.inputs[key].default_value=v
    s.world=bpy.data.worlds.new('Hangar')
    s.world.use_nodes=True
    s.world.node_tree.nodes.get('Background').inputs[0].default_value=(.08,.11,.17,1)
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-1.70))
    deck=bpy.data.materials.new('Deck')
    deck.diffuse_color=(.014,.023,.04,1)
    deck.metallic=.78
    deck.roughness=.36
    bpy.context.object.data.materials.append(deck)
    def aim(o):o.rotation_euler=(Vector((0,0,-.17))-o.location).to_track_quat('-Z','Y').to_euler()
    for pos,tint,size,power in [((-4,-1,6),(.59,.86,1),4,780),((6,2,3),(1,.45,.15),3,740),
            ((-2,6,3),(.12,.48,1),5,1250),((3,-6,1),(.38,.43,.74),2,180)]:
        bpy.ops.object.light_add(type='AREA',location=pos)
        lamp=bpy.context.object
        lamp.data.color=tint
        lamp.data.size=size
        lamp.data.energy=power
        aim(lamp)
    bpy.ops.object.camera_add(location=(5,-8,7.6))
    s.camera=bpy.context.object
    aim(s.camera)
    s.camera.data.lens=45
    s.render.engine='CYCLES'
    s.cycles.samples=12
    s.cycles.use_denoising=True
    s.render.resolution_percentage=100
    s.render.resolution_x=1152
    s.render.resolution_y=648
    s.render.image_settings.file_format='JPEG'
    s.render.image_settings.quality=95
    return s,obj

if __name__=="__main__":
    s,obj=studio()
    dest=Path('docs/qa31/Pulse31.jpg').resolve()
    dest.parent.mkdir(parents=True,exist_ok=True)
    s.render.filepath=str(dest)
    bpy.ops.render.render(write_still=True)
