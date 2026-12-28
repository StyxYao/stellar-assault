"""Import the dorsal emitter as a standalone mesh, leaving the current level untouched."""
from pathlib import Path
import unreal as u
root=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
def prop(obj,**kwargs):
    for k,v in kwargs.items():
        obj.set_editor_property(k,v)
    return obj
tools=u.AssetToolsHelpers.get_asset_tools()
lib=u.EditorAssetLibrary
folder='/Game/Pulse31'
ed=u.MaterialEditingLibrary
def asset(name,kind):
    key=folder+'/'+name.split('.')[0]
    if lib.does_asset_exist(key):return lib.load_asset(key)
    task=prop(u.AssetImportTask(),filename=str(root/'DockAssets'/name),destination_path=folder,
              automated=True,replace_existing=False,save=True)
    if kind==u.StaticMesh:
        opts=prop(u.FbxImportUI(),automated_import_should_detect_type=False,
            mesh_type_to_import=u.FBXImportType.FBXIT_STATIC_MESH,import_mesh=True,
            import_as_skeletal=False,import_textures=False,import_materials=False,import_animations=False)
        prop(opts.get_editor_property('static_mesh_import_data'),combine_meshes=True,
            auto_generate_collision=False,convert_scene=True,convert_scene_unit=True)
        prop(task,options=opts)
    tools.import_asset_tasks([task])
    return next(m for m in task.get_objects() if isinstance(m,kind))
mesh=asset('Pulse31.fbx',u.StaticMesh)
slots=mesh.get_editor_property('static_materials')
assert len(slots)==8
sm=u.get_editor_subsystem(u.StaticMeshEditorSubsystem)
opt=sm.get_nanite_settings(mesh)
if not opt.get_editor_property('enabled'):
    sm.set_nanite_settings(mesh,prop(opt,enabled=True),True)
assert sm.get_nanite_settings(mesh).get_editor_property('enabled')
# Each finish inherits the campaign's packed normal and surface masks.
palette={
    'Frame':('Indigo',(.03,.072,.165),.79,.34,0),
    'Steel':('Steel',(.4,.52,.78),.84,.27,0),
    'Bronze':('Heat',(.62,.23,.044),.78,.33,0),
    'Dielectric':('Basalt',(.017,.022,.039),.19,.53,0),
    'Ignition':('Ion',(.07,.75,1.),0,.19,1.1),
    'RotatingLight':('Ion',(.08,.45,.98),.12,.17,.95),
    'Rim':('Pearl',(.22,.32,.82),.42,.21,.21),
    'Beacon':('Beacon',(1.,.32,.08),0,.26,1.2)
}
assert {str(m.get_editor_property('material_slot_name')) for m in slots}==set(palette)
channels={}
for i,item in enumerate(mesh.get_editor_property('static_materials')):
    name=str(item.get_editor_property('material_slot_name'))
    base_key,rgb,alloy,rough,drive=palette[name]
    parent=lib.load_asset('/Game/Lantern23/MI_Gate_V18_'+base_key)
    assert parent,name
    key='MI_Pulse31_'+name
    mi=lib.load_asset(folder+'/'+key) if lib.does_asset_exist(folder+'/'+key) else tools.create_asset(
        key,folder,u.MaterialInstanceConstant,u.MaterialInstanceConstantFactoryNew())
    ed.set_material_instance_parent(mi,parent)
    assert ed.set_material_instance_vector_parameter_value(mi,'Pigment',u.LinearColor(*rgb,1.))
    for param,value in zip(('Alloy','Polish','Drive'),(alloy,rough,drive)):
        assert ed.set_material_instance_scalar_parameter_value(mi,param,float(value))
    ed.update_material_instance(mi)
    assert lib.save_loaded_asset(mi,only_if_is_dirty=False)
    mesh.set_material(i,mi)
    channels[name]=i
assert set(channels)==set(palette)
assert lib.save_loaded_asset(mesh,only_if_is_dirty=False)
u.log('PULSE31_READY '+str(channels))
