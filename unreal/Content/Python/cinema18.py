"""Deterministic, non-destructive flyby in the saved map. Run in a separate editor."""
from pathlib import Path
from math import sin,cos,pi
import math,time,traceback,os
import unreal as u

root=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))
out=root/'Saved'/'Flyby18'
out.mkdir(exist_ok=True,parents=True)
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
def thrust(pos,rot,t):
    aft=axes(rot)[1]
    rotation=u.MathLibrary.find_look_at_rotation(u.Vector(),u.Vector(*aft))
    power=.65+.044*sin(t*23.)+.03*sin(t*7.)+1.03*ease(max(0,min(1,(t-8.9)*.96)))
    for part,side,layer in jets:
        length=[179.,465.,940.][layer]*power
        radius=[1.36,.9,.37][layer]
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

# Preview the paired array's crossfire. Geometry lives only in the capture world.
def lightshape(material):
    a=actors.spawn_actor_from_object(sphere,u.Vector(),u.Rotator(),True)
    surface=free(a)
    surface.set_material(0,material)
    prop(surface,cast_shadow=False)
    a.set_actor_scale3d(u.Vector(.0001,.0001,.0001))
    return a
flare=plume_material('M_Flare',(7.,.63,.135))
arrays={i:[lightshape(ink) for ink in (flare,flare,glow,flare)] for i in [-1,1]}
def streak(actor,a,b,r):
    mid=lerp(a,b,.5)
    length=math.dist(a,b)
    rot=u.MathLibrary.find_look_at_rotation(u.Vector(*a),u.Vector(*b))
    move(actor,mid,rot)
    actor.set_actor_scale3d(u.Vector(length*.0101,r*.02,r*.02))
def laser(i,emitter,cam,t):
    if t<8:return
    ball,beam,filament,front=arrays[i]
    onset=9.19+.21*i
    charge=ease(max(0,min(1,(t-onset+1.)/.96)))
    dt=t-onset
    fade=ease(max(0,min(1,(.99-dt)*3.6)))
    strength=charge*fade
    b=add(emitter,(-1350*i,2380,-520*i))
    move(ball,b,u.Rotator())
    r=1+strength*(60.+9.*sin(t*41))
    ball.set_actor_scale3d(u.Vector(r,r,r))
    if dt<0:return
    d=max(0,min(1,dt*3.75))
    dest=add(cam,(-i*18800-5200,-32800,-7900-i*8300+4700*dt))
    end=lerp(b,dest,d)
    if d>.001:
        streak(beam,b,end,435*fade+.1)
        streak(filament,b,end,178*fade+.1)
    move(front,end,u.Rotator())
    size=1+fade*6
    front.set_actor_scale3d(u.Vector(size,size,size))
# Starboard tracers skim across the lens at close range. World-space lengths
# vary with the camera's local speed so the viewer has a stable depth cue.
motes=[lightshape(glow) for j in range(38)]
def drift(cam,rot,t):
    for j,part in enumerate(motes):
        a=j*2.399963
        cycle=(j*.618034+t*(.51+.11*(j%3)))%1.
        d=12000-13000*cycle
        r=(1370+420*(j%11))
        q=offset(cam,rot,d,r*cos(a),r*.62*sin(a))
        streak(part,q,add(q,(0,48+26*(j%4),0)),.65+1.2*(j%3))

def compose(frame):
    t=frame/24.
    roll=0.
    if frame<96:
        s=frame/96.
        v=ease(s)
        pos=add(base,(340*sin(s*3),-31500*s,160*sin(s*2)))
        cam=add(pos,lerp((1530,2110,650),(430,3990,2190),v))
        aim=add(pos,(-110+630*v,-340*v,165*v))
        fov=51+8*v
        rot=bank(2+4*v,10+8*s,-9+5*sin(s*5))
        roll=-3+7*v
    elif frame<192:
        s=(frame-96)/96.
        v=ease(s)
        pos=add(base,(790+2200*v,-31500-77000*s,1000*sin(s*4)))
        cam=add(pos,lerp((3200,-1850,1640),(-900,-3650,1300),s))
        aim=add(pos,(250-490*v,-250,100-240*v))
        fov=57-4*v
        rot=bank(1-8*v,20+7*v,-19+38*sin(s*3))
        roll=-7+18*v
    else:
        s=(frame-192)/96.
        v=ease(s)
        cam=lerp((11500,149500,28000),(-11900,118000,15100),s)
        pos=add(cam,(-1480-5300*v,-4250-40500*s**3,-1560-560*v-7750*s**3))
        aim=lerp((9000,0,-6000),(1000,0,0),v)
        fov=78+4*v
        roll_kick=sin(49*t)*sum(math.exp(-max(0,t-d)*7) for d in (8.98,9.4) if t>=d)
        rot=bank(-4,12-20*v,-20-345*ease(min(1,s*1.7)))
        roll=-1-4*sin(s*pi)+roll_kick*1.42
    move(ship,pos,rot)
    thrust(pos,rot,t)
    for i,a in enumerate(wing):
        direction=(-1,1)[i]
        shift=direction*(2850+810*sin(t*1.23)+i*700)
        move(a,add(pos,(shift,-10700-i*4900+1470*cos(t+2*i),-1550+1400*sin(t+i*2))),
            bank(-6+3*cos(t+i),direction*-8,-13*direction+8*sin(t+i)))
    move(station,(0,0,0),bank(0,-28+t*1.7,0))
    for i in [-1,1]:
        src=(i*(71000-1850*t),42000+1700*t,i*(22100+3100*sin(t)))
        move(group['Sentinel '+str(i)],src,bank(t*4,28*i,16*i))
        laser(i,src,cam,t)
    rotation=u.MathLibrary.find_look_at_rotation(u.Vector(*cam),u.Vector(*aim))
    rotation.roll=roll
    drift(cam,rotation,t)
    sky(cam,rotation,fov)
    move(rig,cam,rotation)
    prop(comp,fov_angle=fov)
    comp.capture_scene()
quick=os.environ.get('SA_PROOF','0')=='1'
frames=[0,45,112,148,197,217,220,228,233,240] if quick else list(range(288))
start=time.monotonic()
index=0
warm=0
def stop(msg):
    u.log('DOCK18 '+msg)
    u.unregister_slate_post_tick_callback(handle)
    u.EditorPythonScripting.set_keep_python_script_alive(False)
def tick(delta):
    global index,warm
    if time.monotonic()-start<10:return
    try:
        n=frames[index]
        compose(n)
        if (quick or n in (0,96,192)) and warm<5:
            warm+=1
            return
        warm=0
        name=('proof' if quick else 'shot')+('%04d.png'%n)
        renderer.export_render_target(world,target,str(out),name)
        # UE Linux can append unused allocation bytes after IEND. Strip only the padding.
        with (out/name).open('r+b') as f:
            buf=f.read()
            import struct
            assert struct.unpack('>II',buf[16:24])==want
            end=buf.find(b'IEND\xaeB`\x82')
            assert end>10000,name
            if len(buf)>end+8:f.truncate(end+8)
        if n%24==0 or quick:u.log('DOCK18 FRAME '+str(n))
        index+=1
        if index==len(frames):stop('CINEMA_OK '+str(index))
    except Exception:
        u.log_error(traceback.format_exc())
        stop('FAILED')
handle=u.register_slate_post_tick_callback(tick)
u.EditorPythonScripting.set_keep_python_script_alive(True)
