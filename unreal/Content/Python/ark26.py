"""Sector four convoy. 96 frames inbound, 72 each for extraction and distress. Render after the gate materials."""
import os
import unreal as u
from pathlib import Path
here=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))/'Content'/'Python'
common=(here/'lantern23.py').read_text()
rig_code=common.split('lib=u.EditorAssetLibrary\nsm=')[0]
rig_code=rig_code.replace("out=root/'Saved'/'Lantern23'","out=root/'Saved'/'Ark26'")
if 'SA_WORK' in os.environ:
    rig_code=rig_code.replace("out=root/'Saved'/'Ark26'/take", "out=Path(os.environ['SA_WORK'])/take")
exec(compile(rig_code,'ArkRig26','exec'))
tools=u.AssetToolsHelpers.get_asset_tools()
lib=u.EditorAssetLibrary
folder='/Game/Ark26'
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
mesh=asset('Ark26.fbx',u.StaticMesh)
box=mesh.get_bounding_box()
u.log('ARK26 '+str(box))
assert 2370<box.max.y-box.min.y<2410
sm=u.get_editor_subsystem(u.StaticMeshEditorSubsystem)
opt=sm.get_nanite_settings(mesh)
if not opt.get_editor_property('enabled'):sm.set_nanite_settings(mesh,prop(opt,enabled=True),True)
assert sm.get_nanite_settings(mesh).get_editor_property('enabled')
beacon=-1
for i,item in enumerate(mesh.get_editor_property('static_materials')):
    slot=str(item.get_editor_property('material_slot_name'))
    mat=lib.load_asset('/Game/Lantern23/MI_Gate_'+slot)
    assert mat,slot
    mesh.set_material(i,mat)
    if slot=='V18_Beacon':beacon=i
assert beacon>=0 and lib.save_loaded_asset(mesh,only_if_is_dirty=False)
free(plate).set_material(0,lib.load_asset('/Game/Arrival25/M_Horizon3'))
for a in [ship,station,*wing,group['Sentinel -1'],group['Sentinel 1'],*motes,*(q[0] for q in jets)]:
    move(a,(0,0,-1500000),bank(0,0,0))
fire=lib.load_asset('/Game/Orbital18/Paint/M_Kiln24Embers')
assert fire
white=lib.load_asset('/Game/Orbital18/Paint/M_Exhaust')
props=[]
for j in range(3):
    a=actors.spawn_actor_from_object(mesh,u.Vector(*base),bank(0,0,0),True)
    mat=free(a).create_dynamic_material_instance(beacon)
    a.set_actor_scale3d(u.Vector(4.,4.,4.))
    props.append((a,mat,[lightshape(white) for _ in range(6)]))
plasma=[lightshape(fire) for _ in range(25)]
debris=[lightshape(fire) for _ in range(92)]
embers=[lightshape(white) for _ in range(45)]
lights=[]
for tint in [(245,123,40),(86,205,255),(245,35,8)]:
    a=actors.spawn_actor_from_class(u.PointLight,u.Vector(*base),bank(0,0,0),True)
    light=a.get_component_by_class(u.PointLightComponent)
    light.set_mobility(u.ComponentMobility.MOVABLE)
    prop(light,light_color=u.Color(*tint,255),source_radius=550.,attenuation_radius=17800.,cast_shadows=False)
    lights.append((a,light))
for i,c in enumerate([(166,207,255),(255,207,122),(238,229,221)]):
    prop(group['Sun '+str(i)].get_component_by_class(u.DirectionalLightComponent),
         intensity=[1.18,2.82,.46][i],light_color=u.Color(*c,255))
grade=comp.get_editor_property('post_process_settings')
for k,value in dict(bloom_intensity=.28,vignette_intensity=.35,auto_exposure_bias=-.97,
                    motion_blur_amount=0.,scene_fringe_intensity=0.,film_shoulder=.37).items():
    prop(grade,**{'override_'+k:True,k:value})
prop(comp,post_process_settings=grade,post_process_blend_weight=1.)
def park(o):o.set_actor_scale3d(u.Vector(.0001,.0001,.0001))
def compose(frame,reset):
    rescue=frame>=96
    lost=frame>=168
    t=frame/24
    f=(frame-168 if lost else frame-96 if rescue else frame)/(71. if rescue else 95.)
    speed=1.28 if rescue and not lost else .95
    hit=math.exp(-((f-.25)*14)**2) if lost else 0.
    p=add(base,(0,-f*28500,0))
    rot=bank(5*sin(f*6)+lost*28*f,-6+9*f+lost*21*f,3*sin(t*3)-lost*14*f)
    for j,(a,m,trails) in enumerate(props):
        side=(0,-1,1)[j]
        pos=add(p,(side*(11300+1800*sin(f*3+j)),(8800-6800*j+4400*cos(f*3+j)) if side else 0,
                   side*(1610+2900*sin(f*3+j))))
        if side and lost:pos=add(pos,(0,-24000*f,3500*f))
        r=rot if not side else bank(7*side,6*sin(t+j),2)
        move(a,pos,r)
        m.set_scalar_parameter_value('Drive',(.02 if lost and not side and f>.35 else 1.32+1.26*cos(f*18+j)))
        for k,o in enumerate(trails):
            if lost and not side and f>.24 and k%3!=0:
                park(o)
                continue
            x=(0,-3280,3280)[k%3]
            y=3140 if x else 4650
            length=(2500 if x else 4120)*(1.12+.05*sin(t*41+j))*speed
            if k>=3:length*=.48
            if lost and not side:length*=1.-.89*f
            streak(o,offset(pos,r,x,y,0),offset(pos,r,x,y+length,0),(146 if x else 264)*(1 if k>=3 else .44))
    if frame<36:
        s=frame/35.
        eye=(4210+1870*s,-6200+11200*s,2220-700*s)
        focus=(1020,-3400+6100*s,1020)
        roll=-18+31*s
        fov=68+12*s
    elif not rescue:
        s=(frame-36)/59.
        eye=(9300-11800*s,11300+7800*s,3750+3900*sin(s*2))
        focus=(900*(1-s),-1000-6800*s,350)
        roll=13-25*s;fov=68+10*s
    elif lost:
        eye=(13120-4720*f,-13670+26700*f,5410-7550*f)
        focus=(540,-1120+1410*f,360)
        roll=8-27*f+2*hit*sin(f*139);fov=75+9*hit
    else:
        eye=(-8650+11400*f,12220+17220*f*f,-2680+7700*f)
        focus=(300,-3100-2500*f,0)
        roll=-12+27*f;fov=67+18*f
    cam=add(p,eye)
    rr=u.MathLibrary.find_look_at_rotation(u.Vector(*cam),u.Vector(*add(p,focus)))
    rr.roll=roll
    sky(cam,rr,fov)
    for j,(a,light) in enumerate(lights):
        move(a,offset(p,rot,*[(3700,-2050,1850),(-980,5650,450),(4220,-1190,750)][j]),bank(0,0,0))
        prop(light,intensity=[14000,32000*(1-.98*lost*f),(8.7e5*hit+1.2e5*(.6+.4*sin(t*19)))*lost*(f>.16)][j])
    # Engine blowout. Jet collapses into hot fragments that drift with the roll.
    for k,d in enumerate(plasma):
        if not lost or f<.17:park(d);continue
        h=(f*4.56+.618*k)%1
        seed=k*7.93
        q=offset(p,rot,3280+cos(seed)*(220+830*h),-1040+6720*h,180+sin(seed)*(280+1180*h))
        v=add(q,(180*cos(seed),1540+630*sin(t*24+seed),140*sin(seed)))
        streak(d,q,v,(74+hit*260+108*abs(sin(seed)))*(1-.86*h))
    for k,d in enumerate(debris):
        if not lost or f<.16:park(d);continue
        age=((f-.16)*1.83-.003*k)%1
        a=offset(p,rot,3010,-1580,280)
        b=add(a,(age*(500+3200*sin(1.41*k)),age*(4100+6250*age),age*(3820*cos(1.43*k)+610)))
        streak(d,lerp(a,b,.74+.2*(k%3)/3),b,9+43*(1-age)**2)
    for k,o in enumerate(embers):
        h=(f*3+k*.618)%1
        a=offset(cam,rr,3400*h+380,1760*cos(k*2.4),930*sin(k*2.4))
        streak(o,a,add(a,(8,58+145*h,13)),1.+h*2.)
    move(rig,cam,rr)
    prop(comp,camera_cut_this_frame=reset,fov_angle=fov)
    comp.capture_scene()
quick=os.environ.get('SA_PROOF','0')=='1'
plan=[(n,n,('proof' if quick else 'shot')+'%04d.png'%n,quick or n in (0,36,96,168))
      for n in ((0,14,26,35,36,55,72,95,96,123,145,167,168,188,211,239) if quick else range(240))]
exec(compile('started=time.monotonic()'+common.split('started=time.monotonic()',1)[1].replace('LANTERN23','ARK26'),'ArkCapture','exec'))
