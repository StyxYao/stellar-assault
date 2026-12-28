"""Unreal 5.9 editor capture. See unreal/README.md for proof mode and output."""
import unreal as u
from pathlib import Path
import os,sys,hashlib
here=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))/'Content'/'Python'
if str(here) not in sys.path:sys.path.insert(0,str(here))
import choreo23 as path23
from math import sin,cos,pi
import math,time,traceback

root=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
take=os.environ.get('SA_TAKE','').strip()
if not take or not take.isascii() or not all(c.isalnum() or c in '-_' for c in take):
    raise ValueError('Use flight.sh lantern23 or set SA_TAKE to a unique shot id')
out=root/'Saved'/'Lantern23'/take
out.mkdir(exist_ok=False,parents=True)
assert u.get_editor_subsystem(u.LevelEditorSubsystem).load_level('/Game/Orbital18/Approach')
actors=u.get_editor_subsystem(u.EditorActorSubsystem)
world=u.get_editor_subsystem(u.UnrealEditorSubsystem).get_editor_world()
group={a.get_actor_label()[5:]:a for a in actors.get_all_level_actors() if a.get_actor_label().startswith('SA18 ')}
def location(a):
    p=a.get_actor_location()
    return (p.x,p.y,p.z)
def add(p,q,s=1.):return tuple(a+b*s for a,b in zip(p,q))
def lerp(p,q,s):return add(p,add(q,p,-1),s)
def ease(t):return t*t*(3-2*t)
def move(a,pos,rot):a.set_actor_location_and_rotation(u.Vector(*pos),rot,False,True)
def bank(p,y,r):return u.Rotator(pitch=p,yaw=y,roll=r)
def prop(obj,**kwargs):
    for k,v in kwargs.items():obj.set_editor_property(k,v)
    return obj
ship=group['VECTOR']
station=group['Tether']
wing=[group['Escort '+str(i)] for i in (0,1)]
base=location(ship)
eye=location(group['Camera A'])
renderer=u.RenderingLibrary
scale=1 if os.environ.get('SA_PROOF','0')=='1' else 2
target=renderer.create_render_target2d(world,1920*scale,1080*scale,u.TextureRenderTargetFormat.RTF_RGBA8_SRGB)
prop(target,target_gamma=1.8)
# The property editor may clamp either dimension to 2048. Resize after the edit.
want=(1920*scale,1080*scale)
def dimensions():return (target.get_editor_property('size_x'),target.get_editor_property('size_y'))
u.log('DOCK18 TARGET '+str(dimensions())+' '+str([k for k in dir(renderer) if 'resize' in k]))
if dimensions()!=want:
    renderer.resize_render_target2d(target,*want)
assert dimensions()==want,dimensions()
u.log('DOCK18 CONFIRMED '+str(dimensions()))
rig=actors.spawn_actor_from_class(u.SceneCapture2D,u.Vector(*eye),u.Rotator(),True)
comp=rig.get_component_by_class(u.SceneCaptureComponent2D)
prop(comp,capture_every_frame=False,capture_on_movement=False,always_persist_rendering_state=True,
     texture_target=target,capture_source=u.SceneCaptureSource.SCS_FINAL_COLOR_LDR)
for name in ['VECTOR','Escort 0','Escort 1','Tether','Sentinel -1','Sentinel 1']:
    group[name].get_component_by_class(u.StaticMeshComponent).set_mobility(u.ComponentMobility.MOVABLE)
def plume_material(key,rgb):
    lib=u.MaterialEditingLibrary
    path='/Game/Orbital18/Paint'
    if u.EditorAssetLibrary.does_asset_exist(path+'/'+key):
        return u.EditorAssetLibrary.load_asset(path+'/'+key)
    m=u.AssetToolsHelpers.get_asset_tools().create_asset(key,path,u.Material,u.MaterialFactoryNew())
    prop(m,blend_mode=u.BlendMode.BLEND_ADDITIVE,shading_model=u.MaterialShadingModel.MSM_UNLIT)
    create=lib.create_material_expression
    feather=prop(create(m,u.MaterialExpressionFresnel,-820,210),exponent=.48)
    core=create(m,u.MaterialExpressionOneMinus,-540,210)
    assert lib.connect_material_expressions(feather,'',core,'')
    color=prop(create(m,u.MaterialExpressionConstant3Vector,-540,-110),constant=u.LinearColor(*rgb,1.))
    assert lib.connect_material_property(core,'',u.MaterialProperty.MP_OPACITY)
    assert lib.connect_material_property(color,'',u.MaterialProperty.MP_EMISSIVE_COLOR)
    lib.recompile_material(m)
    u.EditorAssetLibrary.save_loaded_asset(m)
    return m
def free(a):
    comp=a.get_component_by_class(u.StaticMeshComponent)
    comp.set_mobility(u.ComponentMobility.MOVABLE)
    comp.set_collision_enabled(u.CollisionEnabled.NO_COLLISION)
    return comp
def axes(rot):
    return [tuple(getattr(f(rot),k) for k in 'xyz') for f in (u.MathLibrary.get_forward_vector,u.MathLibrary.get_right_vector,u.MathLibrary.get_up_vector)]
def offset(p,rot,x,y,z):
    a,b,c=axes(rot)
    return add(add(add(p,a,x),b,y),c,z)
plate=group['Limb']
free(plate)
glow=plume_material('M_Exhaust',(.14,1.72,4.25))
sphere=u.EditorAssetLibrary.load_asset('/Engine/BasicShapes/Sphere.Sphere')
for i in range(3):
    light=group['Sun '+str(i)].get_component_by_class(u.DirectionalLightComponent)
    prop(light,intensity=[4.5,7.2,2.4][i])
jets=[]
for side in (-1,1):
    for layer in range(3):
        part=actors.spawn_actor_from_object(sphere,u.Vector(*base),u.Rotator(),True)
        comp_jet=free(part)
        comp_jet.set_material(0,glow)
        prop(comp_jet,cast_shadow=False)
        jets.append((part,side,layer))
def thrust(pos,rot,power):
    aft=axes(rot)[1]
    rotation=u.MathLibrary.find_look_at_rotation(u.Vector(),u.Vector(*aft))
    for part,side,layer in jets:
        length=[186.,594.,1120.][layer]*power
        radius=[1.37,.89,.41][layer]
        q=offset(pos,rot,side*325,863+length*.39,0)
        move(part,q,rotation)
        part.set_actor_scale3d(u.Vector(length*.01,radius,radius))
def sky(cam,rotation,fov):
    pitch=rotation.pitch
    yaw=rotation.yaw
    face=bank(pitch,yaw,0.)
    wide=2*1300000*math.tan(math.radians(fov*.5))*1.41
    plate.set_actor_scale3d(u.Vector(wide/100,wide*9/1600,1))
    move(plate,offset(cam,face,1300000,0,0),bank(0.,yaw+90,90.+pitch))

# Lens particles live only in the transient capture world.
def lightshape(material):
    a=actors.spawn_actor_from_object(sphere,u.Vector(),u.Rotator(),True)
    surface=free(a)
    surface.set_material(0,material)
    prop(surface,cast_shadow=False)
    a.set_actor_scale3d(u.Vector(.0001,.0001,.0001))
    return a
def streak(actor,a,b,r):
    mid=lerp(a,b,.5)
    length=math.dist(a,b)
    rot=u.MathLibrary.find_look_at_rotation(u.Vector(*a),u.Vector(*b))
    move(actor,mid,rot)
    actor.set_actor_scale3d(u.Vector(length*.0101,r*.02,r*.02))
# Starboard tracers skim across the lens at close range. World-space lengths
# vary with the camera's local speed so the viewer has a stable depth cue.
motes=[lightshape(glow) for j in range(52)]
# Travelling navigation lights on the inner rim and turbulent ion filaments.
# All positions are evaluated at shutter time. Nothing is tied to editor FPS.
lanes=[lightshape(glow) for _ in range(48)]
wake=[lightshape(glow) for _ in range(48)]
def guides(shot,p,rot):
    t=shot['t']
    for j,actor in enumerate(lanes):
        i,k=divmod(j,4)
        age=(.59*t+k*.25)%1.
        a=math.radians(shot['spin']+i*30+15)
        r=7480.+2160.*(1.-age)**2
        start=add(base,(r*cos(a),8900.-age*14800.,r*sin(a)))
        length=(125.+420.*shot['door'])*sin(pi*age)
        streak(actor,start,add(start,(0,-length,0)),12.*sin(pi*age)**2+.025)
    power=shot['drive']
    for j,actor in enumerate(wake):
        u=(t*(2.08+.17*(j%4))+j*.618034)%1.
        a=j*2.399963+u*1.15
        r=51.+u*(84.+13.*(j%7))
        local=((-1)**j*325+r*cos(a),910+power*u*1710,r*sin(a))
        start=offset(p,rot,*local)
        end=offset(p,rot,local[0]+9*cos(a),local[1]+power*(66+85*u),local[2]+9*sin(a))
        streak(actor,start,end,.06+(1.-u)**1.25*(4.+3.*power))

def drift(cam,rot,t):
    for j,part in enumerate(motes):
        a=j*2.399963
        cycle=(j*.618034+t*(.51+.11*(j%3)))%1.
        d=12000-13000*cycle
        r=(1370+420*(j%11))
        q=offset(cam,rot,d,r*cos(a),r*.62*sin(a))
        streak(part,q,add(q,(0,48+26*(j%4),0)),.65+1.2*(j%3))

lib=u.EditorAssetLibrary
sm=u.get_editor_subsystem(u.StaticMeshEditorSubsystem)
tools=u.AssetToolsHelpers.get_asset_tools()
ed=u.MaterialEditingLibrary
paint='/Game/Orbital18/Paint/'
folder='/Game/Lantern23'
# Material instances inherit the packed mask texture and tangent normal map.
# Keep the old shots untouched and give each rack independent signal intensity.
values=path23.SURFACES
def finish(name):
    key='MI_Gate_'+name
    old=lib.load_asset(paint+'MI_'+name)
    assert old
    m=lib.load_asset(folder+'/'+key) if lib.does_asset_exist(folder+'/'+key) else tools.create_asset(
        key,folder,u.MaterialInstanceConstant,u.MaterialInstanceConstantFactoryNew())
    ed.set_material_instance_parent(m,old)
    pigment=u.LinearColor(*path23.rgb(name),1.)
    assert ed.set_material_instance_vector_parameter_value(m,'Pigment',pigment)
    for k,x in zip(('Alloy','Polish','Drive'),values[name][1:]):
        assert ed.set_material_instance_scalar_parameter_value(m,k,x)
    ed.update_material_instance(m)
    assert lib.save_loaded_asset(m,only_if_is_dirty=False)
    return m
paints={k:finish(k) for k in values}
def import_part(name):
    src=root/'DockAssets'/(name+'.fbx')
    tag=name+'_'+hashlib.sha256(src.read_bytes()).hexdigest()[:10]
    key=folder+'/'+tag
    if lib.does_asset_exist(key):
        mesh=lib.load_asset(key)
    else:
        task=prop(u.AssetImportTask(),filename=str(src),destination_path=folder,
            destination_name=tag,automated=True,replace_existing=False,save=True)
        opts=prop(u.FbxImportUI(),automated_import_should_detect_type=False,
            mesh_type_to_import=u.FBXImportType.FBXIT_STATIC_MESH,import_mesh=True,
            import_as_skeletal=False,import_textures=False,import_materials=False,import_animations=False)
        prop(opts.get_editor_property('static_mesh_import_data'),combine_meshes=True,
            auto_generate_collision=False,convert_scene=True,convert_scene_unit=True)
        prop(task,options=opts)
        tools.import_asset_tasks([task])
        mesh=next(m for m in task.get_objects() if isinstance(m,u.StaticMesh))
    box=mesh.get_bounding_box()
    assert 850<box.min.x<(2120 if name=='Relay23' else 2050) and box.max.x<3300,(name,box)
    port=-1
    for j,s in enumerate(mesh.get_editor_property('static_materials')):
        label=str(s.get_editor_property('material_slot_name'))
        mesh.set_material(j,paints[label])
        if label=='Arc_ffeb96':port=j
    assert (port>=0)==(name=='Lantern23')
    opt=sm.get_nanite_settings(mesh)
    if not opt.get_editor_property('enabled'):
        sm.set_nanite_settings(mesh,prop(opt,enabled=True),True)
    assert sm.get_nanite_settings(mesh).get_editor_property('enabled')
    assert lib.save_loaded_asset(mesh,only_if_is_dirty=False)
    return mesh,port
parts=[]
for tag in path23.PARTS:
    obj,port=import_part(tag)
    for j in range(12):
        a=actors.spawn_actor_from_object(obj,u.Vector(*base),u.Rotator(),True)
        surface=free(a)
        a.set_actor_scale3d(u.Vector(*([path23.SCALE]*3)))
        lamp=surface.create_dynamic_material_instance(port) if port>=0 else None
        if port>=0:assert lamp
        parts.append((tag,j,a,lamp))
for a in (station,group['Sentinel -1'],group['Sentinel 1']):move(a,(0,0,-510000),bank(0,0,0))
def practical(pos,tint):
    a=actors.spawn_actor_from_class(u.PointLight,u.Vector(*add(base,pos)),u.Rotator(),True)
    light=a.get_component_by_class(u.PointLightComponent)
    light.set_mobility(u.ComponentMobility.MOVABLE)
    prop(light,light_color=u.Color(*tint,255),source_radius=260.,attenuation_radius=14400.,
         cast_shadows=False,intensity=0.)
    return a,light
blue=practical((-5400,500,2200),(83,193,255))
amber=practical((8100,420,1200),(255,150,74))
# Short falloff keeps each row from illuminating unrelated compartments.
racks=[practical((0,0,0),(255,173,99)) for _ in range(12)]
for _,lamp in racks:
    prop(lamp,source_radius=355.,attenuation_radius=2800.)
tail_light=practical((0,0,0),(55,168,255))
prop(tail_light[1],source_radius=148.,attenuation_radius=1900.)
sun23=group['Sun 0'].get_component_by_class(u.DirectionalLightComponent)
prop(sun23,light_color=u.Color(218,231,255,255))
# Post-process edits are per capture, never saved on the shared level.
grade=comp.get_editor_property('post_process_settings')
for name,value in dict(bloom_intensity=.29,vignette_intensity=.17,
          motion_blur_amount=0.,scene_fringe_intensity=0.,film_shoulder=.39,
          film_toe=.53,auto_exposure_bias=-.48).items():
    prop(grade,**{'override_'+name:True,name:value})
prop(comp,post_process_settings=grade,post_process_blend_weight=1.)
def compose(frame,reset):
    shot=path23.position(frame)
    t=shot['t']
    for tag,j,a,lamp in parts:
        local,angle=path23.pose(tag,j,shot)
        move(a,add(base,local),bank(angle,0.,0.))
        if lamp:lamp.set_scalar_parameter_value('Drive',2.35*shot['lights'][j])
    p=add(base,shot['ship'])
    rot=bank(2*sin(t*2),3*cos(t*1.6),-17*cos(t*2.1))
    move(ship,p,rot)
    guides(shot,p,rot)
    thrust(p,rot,shot['drive'])
    move(tail_light[0],offset(p,rot,0,1100,0),bank(0,0,0))
    prop(tail_light[1],intensity=3950.*shot['drive']**2)
    for j,(actor,lamp) in enumerate(racks):
        loc,power=path23.spill(shot,j)
        move(actor,add(base,loc),bank(0,0,0))
        prop(lamp,intensity=7200.*power)
    for j,a in enumerate(wing):
        move(a,add(p,((-1)**j*2650,-5300-820*j,850*sin(t*2+j))),bank(0.,0.,9*cos(t+j)))
    prop(sun23,intensity=4.6-2.5*shot['cross'])
    prop(blue[1],intensity=6000.+32000.*shot['cross'])
    prop(amber[1],intensity=4200.+12500.*shot['door'])
    cam=add(base,shot['eye'])
    focus=add(base,shot['focus'])
    rr=u.MathLibrary.find_look_at_rotation(u.Vector(*cam),u.Vector(*focus))
    rr.roll=shot['roll']
    drift(cam,rr,t)
    sky(cam,rr,shot['fov'])
    move(rig,cam,rr)
    prop(comp,camera_cut_this_frame=reset)
    prop(comp,fov_angle=shot['fov'])
    comp.capture_scene()


# Never combine history from different cuts. An output frame is captured
# after the preceding tick, keeping its world transforms stable until export.
quick=os.environ.get('SA_PROOF','0')=='1'
samples=1 if quick else int(os.environ.get('SA_SAMPLES','1'))
plan=path23.schedule(quick,samples)
if os.environ.get('SA_PICKUP'):
    start=int(os.environ['SA_PICKUP'])
    if start not in path23.CUTS:raise ValueError('Pick up only at a camera cut')
    plan=[item for item in plan if item[0]>=start]
started=time.monotonic()
cursor=warm=0
pending=None
def stop(msg):
    u.log('LANTERN23 '+msg)
    u.unregister_slate_post_tick_callback(handle)
    u.EditorPythonScripting.set_keep_python_script_alive(False)
def save(name):
    path=out/name
    # A fresh directory for each take prevents accidental reuse of a stale frame.
    if path.exists():raise FileExistsError(path)
    renderer.export_render_target(world,target,str(out),name)
    with path.open('r+b') as f:
        data=f.read()
        size,end=path23.png_info(data)
        assert size==want,(name,size)
        if end<len(data):f.truncate(end)
def tick(delta):
    global cursor,warm,pending
    if time.monotonic()-started<10:return
    try:
        if pending:
            save(pending)
            pending=None
            cursor+=1
            if cursor==len(plan):
                stop('CINEMA_OK '+str(cursor))
                return
        frame,instant,name,reset=plan[cursor]
        compose(instant,reset and not warm)
        if reset and warm<12:
            warm+=1
            return
        warm=0
        pending=name
        if quick or frame%24==0:u.log('LANTERN23 '+name)
    except Exception:
        u.log_error(traceback.format_exc())
        stop('FAILED')
handle=u.register_slate_post_tick_callback(tick)
u.EditorPythonScripting.set_keep_python_script_alive(True)
