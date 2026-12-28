"""Run once in an empty copy of StationTrial, via -ExecutePythonScript."""
import json
from pathlib import Path
import unreal as u

root = Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
source = root / 'SourceAssets'
assert (root/'StationTrial.uproject').is_file(), 'Wrong project'
inventory = json.loads((source/'inventory.json').read_text())
assert len(inventory) == 15 and all((source/(n+'.fbx')).is_file() for n in inventory)
tools = u.AssetToolsHelpers.get_asset_tools()
assets = u.EditorAssetLibrary
levels = u.get_editor_subsystem(u.LevelEditorSubsystem)
actors = u.get_editor_subsystem(u.EditorActorSubsystem)
base = '/Game/Trial17'
stage = base+'/OrbitalApproach'
if assets.does_asset_exist(stage) or (assets.does_directory_exist(base) and assets.list_assets(base, recursive=True)):
    raise RuntimeError('Trial content already exists. Use a fresh copy, keeping existing assets.')
def set_props(obj, **pairs):
    for k,v in pairs.items():
        obj.set_editor_property(k,v)
    return obj

def ingest(name):
    path = base+'/'+name
    opts = set_props(u.FbxImportUI(), automated_import_should_detect_type=False,
                     mesh_type_to_import=u.FBXImportType.FBXIT_STATIC_MESH,
                     import_mesh=True, import_as_skeletal=False, import_textures=False,
                     import_materials=True, import_animations=False)
    set_props(opts.get_editor_property('static_mesh_import_data'), combine_meshes=True,
              auto_generate_collision=False, convert_scene=True, convert_scene_unit=True)
    task = set_props(u.AssetImportTask(), filename=str(source/(name+'.fbx')),
                     destination_path=path, destination_name=name, automated=True,
                     replace_existing=False, options=opts, save=True)
    tools.import_asset_tasks([task])
    items = [v for v in task.get_objects() if isinstance(v,u.StaticMesh)]
    if len(items) != 1:
        raise RuntimeError(name+' expected one combined mesh, got '+str(len(items)))
    mesh = items[0]
    box = mesh.get_bounding_box()
    extent = [getattr(box.max,k)-getattr(box.min,k) for k in 'xyz']
    if any(abs(a-b*100)>max(20,b*2) for a,b in zip(sorted(extent),sorted(inventory[name]['size_m']))):
        raise RuntimeError(name+' unit mismatch '+str(extent))
    for slot in mesh.get_editor_property('static_materials'):
        mat = slot.get_editor_property('material_interface')
        if isinstance(mat,u.Material) and mat.get_path_name().startswith(base+'/'):
            set_props(mat,two_sided=True)
            u.MaterialEditingLibrary.recompile_material(mat)
    return mesh

meshes = {name:ingest(name) for name in inventory}
if not levels.new_level(stage):
    raise RuntimeError('Could not create staging map')
def place(kind, label, pos, rot=None):
    spawn = actors.spawn_actor_from_class if isinstance(kind,type) else actors.spawn_actor_from_object
    actor = spawn(kind,u.Vector(*pos),rot or u.Rotator())
    actor.set_actor_label(label)
    return actor

place(meshes['Station17'],'Orbital lift',(0,0,0))
for side in [-1,1]:
    gun = place(meshes['Emitter17'],'Relay '+str(side),(side*61000,35000,side*10500))
    gun.set_actor_scale3d(u.Vector(5,5,5))
for n,(pitch,yaw,power,rgb) in enumerate([(-30,-60,6,(255,225,192)),(21,124,9,(110,192,255)),(-10,25,2,(133,155,214))]):
    lamp = place(u.DirectionalLight,'Light '+str(n),(0,0,18000*n),u.Rotator(pitch=pitch,yaw=yaw))
    comp = lamp.get_component_by_class(u.DirectionalLightComponent)
    set_props(comp, intensity=float(power),light_color=u.Color(*rgb,255),cast_shadows=(n==0))
eye = u.Vector(48000,253000,25000)
aim = u.MathLibrary.find_look_at_rotation(eye,u.Vector(0,0,0))
camera = place(u.CameraActor,'Approach',(eye.x,eye.y,eye.z),aim)
set_props(camera.get_component_by_class(u.CameraComponent),field_of_view=74.0)
u.get_editor_subsystem(u.UnrealEditorSubsystem).set_level_viewport_camera_info(eye,aim)
if not levels.save_current_level() or not assets.save_directory(base,only_if_is_dirty=False):
    raise RuntimeError('Save failed')
u.log('STATION17_READY '+stage+' meshes='+str(len(meshes)))
