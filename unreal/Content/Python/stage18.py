"""Build the orbital test range from the Blender handoff, in an isolated project."""
import json, math, time
from pathlib import Path
import unreal as u
root=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
src=root/'DockAssets'
assert (root/'StationTrial.uproject').is_file()
catalog=json.loads((src/'catalog.json').read_text())
assert len(catalog)==16
tools=u.AssetToolsHelpers.get_asset_tools()
assets=u.EditorAssetLibrary
levels=u.get_editor_subsystem(u.LevelEditorSubsystem)
actors=u.get_editor_subsystem(u.EditorActorSubsystem)
sm=u.get_editor_subsystem(u.StaticMeshEditorSubsystem)
editor=u.get_editor_subsystem(u.UnrealEditorSubsystem)
ed=u.MaterialEditingLibrary
base='/Game/Orbital18'
stage=base+'/Approach'
V=u.Vector
def log(*v):
    u.log('DOCK18 '+' '.join(map(str,v)))
def prop(o,**kwargs):
    for k,v in kwargs.items():o.set_editor_property(k,v)
    return o
def get(o,k):return o.get_editor_property(k)
def find(path):
    return assets.load_asset(path) if assets.does_asset_exist(path) else None
def save(o):
    assert assets.save_loaded_asset(o,only_if_is_dirty=False),o.get_path_name()
def ingest(filename,kind):
    path=base+'/Stock'
    key=Path(filename).stem
    found=find(path+'/'+key)
    if isinstance(found,kind):return found
    log('INGEST',filename)
    task=prop(u.AssetImportTask(),filename=str(src/filename),destination_path=path,
              destination_name=key,automated=True,replace_existing=False,save=True)
    if kind==u.StaticMesh and hasattr(u,'FbxImportUI'):
        opts=prop(u.FbxImportUI(),automated_import_should_detect_type=False,
                  mesh_type_to_import=u.FBXImportType.FBXIT_STATIC_MESH,import_mesh=True,
                  import_as_skeletal=False,import_textures=False,import_materials=False,import_animations=False)
        prop(get(opts,'static_mesh_import_data'),combine_meshes=True,auto_generate_collision=False,
             convert_scene=True,convert_scene_unit=True)
        prop(task,options=opts)
    tools.import_asset_tasks([task])
    items=[v for v in task.get_objects() if isinstance(v,kind)]
    assert len(items)==1,(filename,task.get_objects())
    log('STOCK',items[0].get_path_name())
    return items[0]

def material(name,background=False):
    path=base+'/Paint'
    m=find(path+'/'+name) or tools.create_asset(name,path,u.Material,u.MaterialFactoryNew())
    prop(m,two_sided=True)
    if background:
        prop(m,shading_model=u.MaterialShadingModel.MSM_UNLIT)
    ed.delete_all_material_expressions(m)
    def node(kind,x,y,**props):
        return prop(ed.create_material_expression(m,getattr(u,'MaterialExpression'+kind),x,y),**props)
    def link(a,out,b,socket):
        assert ed.connect_material_expressions(a,out,b,socket),(a,out,b,socket)
    def pin(n,slot,output=''):
        assert ed.connect_material_property(n,output,getattr(u.MaterialProperty,'MP_'+slot)),slot
    def multiply(a,b,y,out='',bout=''):
        q=node('Multiply',-340,y)
        link(a,out,q,'A')
        link(b,bout,q,'B')
        return q
    def scalar(k,v,y):
        return node('ScalarParameter',-710,y,parameter_name=k,default_value=v)
    if background:
        plate=node('TextureSample',-750,-450,texture=sky)
        pin(multiply(plate,scalar('Radiance',1.15,-100),-360),'EMISSIVE_COLOR')
    else:
        masks=node('TextureSample',-1080,120,texture=mask,sampler_type=u.MaterialSamplerType.SAMPLERTYPE_MASKS)
        normals=node('TextureSample',-720,940,texture=normal,sampler_type=u.MaterialSamplerType.SAMPLERTYPE_NORMAL)
        color=node('VectorParameter',-790,-380,parameter_name='Pigment',default_value=u.LinearColor(.4,.43,.49,1))
        pin(multiply(color,masks,-250,'','R'),'BASE_COLOR')
        pin(multiply(scalar('Polish',.42,300),masks,320,'','G'),'ROUGHNESS')
        pin(multiply(scalar('Alloy',.52,505),masks,495,'','B'),'METALLIC')
        pin(multiply(color,scalar('Drive',0.,80),40),'EMISSIVE_COLOR')
        pin(normals,'NORMAL')
    ed.recompile_material(m)
    save(m)
    return m

palette=dict(Titanium=(0xb3c4d0,.78,.33),Basalt=(0x101925,.51,.46),Pearl=(0xe4edf2,.31,.32),
    Cobalt=(0x0d5bcd,.53,.27),Steel=(0x455668,.72,.38),Signal=(0xff5918,.44,.34),
    Indigo=(0x11294e,.59,.35),Heat=(0x84513c,.76,.37),Glass=(0x0d324d,.64,.13),
    Ion=(0x16caff,0,.18),White=(0xceffff,0,.19),Beacon=(0xff6817,0,.17))
paints={}
def finish(k):
    if k in paints:return paints[k]
    family,tint=k.split('_')
    rgb,metal,polish=palette[tint] if family=='V18' else (int(tint,16),.54,.44)
    drive=15. if family=='Arc' else 10. if tint in ('Ion','White','Beacon') else 0.
    col=u.LinearColor(*[((rgb>>s&255)/255)**2.2 for s in (16,8,0)],1.)
    key='MI_'+k
    folder=base+'/Paint'
    inst=find(folder+'/'+key) or tools.create_asset(key,folder,u.MaterialInstanceConstant,u.MaterialInstanceConstantFactoryNew())
    ed.set_material_instance_parent(inst,metallic)
    ed.set_material_instance_vector_parameter_value(inst,'Pigment',col)
    for p,v in [('Alloy',metal),('Polish',polish),('Drive',drive)]:
        ed.set_material_instance_scalar_parameter_value(inst,p,v)
    ed.update_material_instance(inst)
    save(inst)
    paints[k]=inst
    return inst

def hull(name):
    info=catalog[name]
    mesh=ingest(name+'.fbx',u.StaticMesh)
    box=mesh.get_bounding_box()
    dims=[getattr(box.max,k)-getattr(box.min,k) for k in 'xyz']
    assert all(abs(a-b*100)<max(20,b*2) for a,b in zip(sorted(dims),sorted(info['size_m']))),(name,dims)
    slots=get(mesh,'static_materials')
    names=[str(get(s,'material_slot_name')) for s in slots]
    log('SLOTS',name,names,dims)
    assert len(names)==len(info['slots'])
    for i,k in enumerate(names):
        assert k in info['slots'],(k,info['slots'])
        mesh.set_material(i,finish(k))
    if name in ('Vector18','Station17','Capital05'):
        settings=sm.get_nanite_settings(mesh)
        if not get(settings,'enabled'):
            prop(settings,enabled=True)
            sm.set_nanite_settings(mesh,settings,True)
        assert get(sm.get_nanite_settings(mesh),'enabled')
        log('NANITE',name)
    save(mesh)
    return mesh

log('BEGIN',u.SystemLibrary.get_engine_version())
normal=ingest('Armor_N.png',u.Texture2D)
mask=ingest('Armor_Masks.png',u.Texture2D)
sky=ingest('HighOrbit.png',u.Texture2D)
for tex,mode in [(normal,u.TextureCompressionSettings.TC_NORMALMAP),(mask,u.TextureCompressionSettings.TC_MASKS)]:
    prop(tex,srgb=False,compression_settings=mode)
    save(tex)
metallic=material('M_FlightMetal')
backdrop=material('M_HighOrbit',True)
order=['Vector18','Station17','Emitter17','Capital05']+[n for n in catalog if n not in ('Vector18','Station17','Emitter17','Capital05')]
fleet={n:hull(n) for n in order}
log('FABRICATED',len(fleet),len(paints))

def place(kind,name,pos,rot=None,scale=None):
    spawn=actors.spawn_actor_from_class if isinstance(kind,type) else actors.spawn_actor_from_object
    a=spawn(kind,V(*pos),rot or u.Rotator())
    assert a,name
    a.set_actor_label('SA18 '+name)
    if scale:a.set_actor_scale3d(V(*scale))
    return a
def mix(x,y,f):return tuple(a+b*f for a,b in zip(x,y))
def look(eye,target):return u.MathLibrary.find_look_at_rotation(V(*eye),V(*target))
def camera(label,eye,target,fov=60):
    a=place(u.CameraActor,label,eye,look(eye,target))
    comp=a.get_component_by_class(u.CameraComponent)
    prop(comp,field_of_view=float(fov),aspect_ratio=16/9,constrain_aspect_ratio=True)
    return a

if assets.does_asset_exist(stage):
    assert levels.load_level(stage)
    for a in actors.get_all_level_actors():
        if a.get_actor_label().startswith('SA18 '):actors.destroy_actor(a)
else:assert levels.new_level(stage)
eye=(0,263000,42000)
target=(-49000,0,-11000)
aim=look(eye,target)
def offset(f,r,h):
    out=u.MathLibrary.get_forward_vector(aim)
    right=u.MathLibrary.get_right_vector(aim)
    up=u.MathLibrary.get_up_vector(aim)
    return tuple(eye[i]+f*getattr(out,k)+r*getattr(right,k)+h*getattr(up,k) for i,k in enumerate('xyz'))
place(fleet['Station17'],'Tether',(0,0,0),u.Rotator(yaw=-23.))
for i in (-1,1):
    place(fleet['Emitter17'],'Sentinel '+str(i),(73500*i,45000,22000*i),u.Rotator(roll=20*i,yaw=31*i),(4,)*3)
hero=offset(3750,-890,-370)
place(fleet['Vector18'],'VECTOR',hero,u.Rotator(pitch=3.,yaw=14.,roll=-9.))
for i,(name,r,h,f) in enumerate([('Aegis2',-6350,1710,16300),('Phantom2',-7650,3360,18400)]):
    place(fleet[name],'Escort '+str(i),offset(f,r,h),u.Rotator(pitch=-5.,yaw=9.,roll=14.))
plane=assets.load_asset('/Engine/BasicShapes/Plane.Plane')
distance=1300000
width=distance*2.10
plate=place(plane,'Limb',offset(distance,0,0),u.Rotator(yaw=aim.yaw+90,pitch=0.,roll=90.+aim.pitch),(width/100,width*9/1600,1))
surf=plate.get_component_by_class(u.StaticMeshComponent)
surf.set_material(0,backdrop)
prop(surf,cast_shadow=False)
for n,(pitch,yaw,power,col) in enumerate([(-36,-139,4.5,(194,220,255)),(13,117,7.2,(255,153,72)),(-8,38,2.4,(61,149,255))]):
    light=place(u.DirectionalLight,'Sun '+str(n),(0,0,17000*n),u.Rotator(pitch=pitch,yaw=yaw))
    comp=light.get_component_by_class(u.DirectionalLightComponent)
    comp.set_mobility(u.ComponentMobility.MOVABLE)
    prop(comp,intensity=power,light_color=u.Color(*col,255),cast_shadows=(n==0))
probe=place(u.SkyLight,'High orbit',offset(30000,0,0)).get_component_by_class(u.SkyLightComponent)
probe.set_mobility(u.ComponentMobility.MOVABLE)
cube=ingest('Orbital.hdr',u.TextureCube)
prop(probe,source_type=u.SkyLightSourceType.SLS_SPECIFIED_CUBEMAP,cubemap=cube,intensity=1.05)
probe.recapture_sky()
lead=camera('Camera A',eye,target,65.)
prop(lead,auto_activate_for_player=u.AutoReceiveInput.PLAYER0)
camera('Camera B',mix(hero,(1180,3260,1450),1),hero,51.)
camera('Camera C',offset(34200,31000,15000),(0,0,0),67.)
editor.set_level_viewport_camera_info(V(*eye),aim)
assert levels.save_current_level()
assert assets.save_directory(base,only_if_is_dirty=True)
assert levels.load_level(stage)
names=[a.get_actor_label() for a in actors.get_all_level_actors() if a.get_actor_label().startswith('SA18 ')]
assert 'SA18 VECTOR' in names and 'SA18 Camera A' in names
log('READY',stage,'actors',len(names),'meshes',len(fleet),'finishes',len(paints))
