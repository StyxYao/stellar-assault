"""A 72-frame 1080p insert for sector three. Render after the gate materials."""
import unreal as u
from pathlib import Path
here=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))/'Content'/'Python'
common=(here/'lantern23.py').read_text()
rig_code=common.split('lib=u.EditorAssetLibrary\nsm=')[0]
rig_code=rig_code.replace("scale=1 if os.environ.get('SA_PROOF','0')=='1' else 2","scale=1").replace("out=root/'Saved'/'Lantern23'","out=root/'Saved'/'Kiln24'")
exec(compile(rig_code,'FlightRig24','exec'))
tools=u.AssetToolsHelpers.get_asset_tools()
lib=u.EditorAssetLibrary
folder='/Game/Kiln24'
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
mesh=asset('Kiln24.fbx',u.StaticMesh)
texture=asset('Kiln24Sky.jpg',u.Texture2D)
box=mesh.get_bounding_box()
assert 2180<box.max.z-box.min.z<2240,box
sm=u.get_editor_subsystem(u.StaticMeshEditorSubsystem)
opt=sm.get_nanite_settings(mesh)
if not opt.get_editor_property('enabled'):
    sm.set_nanite_settings(mesh,prop(opt,enabled=True),True)
assert sm.get_nanite_settings(mesh).get_editor_property('enabled')
vent=-1
for i,s in enumerate(mesh.get_editor_property('static_materials')):
    slot=str(s.get_editor_property('material_slot_name'))
    mat=lib.load_asset('/Game/Lantern23/MI_Gate_'+slot)
    assert mat,slot
    mesh.set_material(i,mat)
    if slot=='V18_Beacon':vent=i
assert vent>=0 and lib.save_loaded_asset(mesh,only_if_is_dirty=False)
name='M_CinderSky'
if not lib.does_asset_exist(folder+'/'+name):
    mat=tools.create_asset(name,folder,u.Material,u.MaterialFactoryNew())
    prop(mat,shading_model=u.MaterialShadingModel.MSM_UNLIT,two_sided=True)
    image=prop(ed.create_material_expression(mat,u.MaterialExpressionTextureSample,-400,-100),texture=texture)
    assert ed.connect_material_property(image,'RGB',u.MaterialProperty.MP_EMISSIVE_COLOR)
    ed.recompile_material(mat)
    assert lib.save_loaded_asset(mat)
free(plate).set_material(0,lib.load_asset(folder+'/'+name))
for a in [ship,station,*wing,group['Sentinel -1'],group['Sentinel 1'],*motes,*(q[0] for q in jets)]:
    move(a,(0,0,-580000),bank(0,0,0))
for i,c in enumerate([(255,165,112),(255,72,21),(82,155,255)]):
    prop(group['Sun '+str(i)].get_component_by_class(u.DirectionalLightComponent),
         intensity=[3.8,5.,2.45][i],light_color=u.Color(*c,255))
fire=plume_material('M_Kiln24Embers',(6.2,1.48,.125))
array=[]
# Fly straight down the exhaust trench as each bank vents into orbit.
for j in range(14):
    side=(-1)**j
    p=add(base,(side*(7050+970*sin(j*2.1)),-j*5950,-2280+1720*cos(1.19*j)))
    tower=actors.spawn_actor_from_object(mesh,u.Vector(*p),bank(0,j*32,side*4.),True)
    tower.set_actor_scale3d(u.Vector(6.,6.,6.))
    material=free(tower).create_dynamic_material_instance(vent)
    q=add(p,(0,0,3640))
    lamp=actors.spawn_actor_from_class(u.PointLight,u.Vector(*q),u.Rotator(),True)
    light=lamp.get_component_by_class(u.PointLightComponent)
    light.set_mobility(u.ComponentMobility.MOVABLE)
    prop(light,light_color=u.Color(255,93,18,255),source_radius=580.,attenuation_radius=9100.,
         cast_shadows=False,intensity=12000.)
    array.append((tower,p,light,material,[lightshape(fire) for _ in range(33)]))
grade=comp.get_editor_property('post_process_settings')
for key,value in dict(bloom_intensity=.48,vignette_intensity=.22,auto_exposure_bias=-.12,
                     motion_blur_amount=0.,scene_fringe_intensity=0.).items():
    prop(grade,**{'override_'+key:True,key:value})
prop(comp,post_process_settings=grade,post_process_blend_weight=1.)
def compose(frame,reset):
    s=frame/72.
    t=frame/24.
    run=6200.-54000.*s-12200.*s*s
    cam=add(base,(3020*cos(s*5.2),run,3580-3660*sin(s*pi)))
    focus=add(base,(1420*cos(s*6.42+1.),run-12600,490+2210*s*s))
    rr=u.MathLibrary.find_look_at_rotation(u.Vector(*cam),u.Vector(*focus))
    rr.roll=16*cos(4.2*s)-6*sin(7.*s)
    for j,(tower,p,light,material,embers) in enumerate(array):
        burst=math.exp(-((cam[1]-p[1]-6350)/3920.)**2)
        prop(light,intensity=350000.+6200000.*burst)
        material.set_scalar_parameter_value('Drive',1.35+5.81*burst)
        for k,a in enumerate(embers):
            age=(t*(.52+.06*(k%5))+.618034*k+.41*j)%1.
            ang=k*2.399963+j+.69*age
            if k<3:
                # The hot filament, main column and outer corona share a nozzle.
                load=.20+.78*burst+.04*sin(frame*1.3+j)
                h=(5400,4100,3020)[k]*load
                start=add(p,(0,0,2740))
                streak(a,start,add(start,(160*sin(j+t),230*cos(j+5*t),h)),(170,360,680)[k]*load)
                continue
            r=1990+age*(930+207*(k%3))
            x=add(p,(r*cos(ang),r*sin(ang),2910+age*(3050+1800*burst)))
            streak(a,x,add(x,(43*cos(ang),52*sin(ang),134+313*burst)),(23+36*burst)*(1.-age)+.1)
    fov=73+17*s
    sky(cam,bank(-2,-90,0),100)
    move(rig,cam,rr)
    prop(comp,camera_cut_this_frame=reset,fov_angle=fov)
    comp.capture_scene()
quick=os.environ.get('SA_PROOF','0')=='1'
plan=[(n,n,('proof' if quick else 'shot')+'%04d.png'%n,quick or n==0)
      for n in ((0,11,28,37,49,63,71) if quick else range(72))]
exec(compile('started=time.monotonic()'+common.split('started=time.monotonic()',1)[1].replace('LANTERN23','KILN24'),'KilnCapture','exec'))
