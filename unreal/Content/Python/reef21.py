"""Three takes, 144 frames at 24 fps. Shares the lighting and capture rig with Departure."""
from pathlib import Path
import os, unreal as u
py=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))/'Content'/'Python'
source=(py/'cinema18.py').read_text()
rig_src,body=source.split('def compose(frame):')
rig_src=rig_src.replace("'Flyby18'","'Reef21'")
exec(compile(rig_src,'DepartureRig','exec'))
lib=u.EditorAssetLibrary
path='/Game/Reef21'
key=path+'/Reef21'
if not lib.does_asset_exist(key):
    task=prop(u.AssetImportTask(),filename=str(root/'DockAssets'/'Reef21.fbx'),destination_path=path,
              destination_name='Reef21',automated=True,replace_existing=False,save=True)
    opts=prop(u.FbxImportUI(),automated_import_should_detect_type=False,
        mesh_type_to_import=u.FBXImportType.FBXIT_STATIC_MESH,import_mesh=True,
        import_as_skeletal=False,import_textures=False,import_materials=False,import_animations=False)
    prop(opts.get_editor_property('static_mesh_import_data'),combine_meshes=True,auto_generate_collision=False,
         convert_scene=True,convert_scene_unit=True)
    prop(task,options=opts)
    u.AssetToolsHelpers.get_asset_tools().import_asset_tasks([task])
    mesh=next(m for m in task.get_objects() if isinstance(m,u.StaticMesh))
    for i,slot in enumerate(mesh.get_editor_property('static_materials')):
        mat=lib.load_asset('/Game/Orbital18/Paint/MI_'+str(slot.get_editor_property('material_slot_name')))
        assert mat
        mesh.set_material(i,mat)
    assert lib.save_loaded_asset(mesh,only_if_is_dirty=False)
mesh=lib.load_asset(key)
bbox=mesh.get_bounding_box()
dims=[getattr(bbox.max,k)-getattr(bbox.min,k) for k in 'xyz']
u.log('REEF21 SIZE '+str(dims))
assert 1050<dims[2]<2000 and len(mesh.get_editor_property('static_materials'))==7
for i in range(7):assert mesh.get_material(i)
import random
rng=random.Random(213)
R=rng.uniform
# The ship advances toward -Y. Keep the canyon open through both banking turns.
def path(y):return add(base,(5400*sin(y/21200),-y,1950*sin(y/15000)))
for actor in [station,group['Sentinel 1'],group['Sentinel -1']]:
    move(actor,(0,0,-510000),bank(0,0,0))
for i in range(158):
    near=i<50
    side=1 if i%2 else -1
    y=(i//2)*4800+R(-1600,1600) if near else R(0,166000)
    depth=R(9000,16100) if near else R(24000,68000)
    height=R(9000,21000) if near else R(22000,56000)
    up=-1 if i%5==0 else 1
    pos=add(path(y),(side*depth,R(-1000,1000),-height*.37*up))
    reef=actors.spawn_actor_from_object(mesh,u.Vector(*pos),bank(R(-8,8),R(-24,24),180*(up<0)+R(-19,19)),True)
    free(reef)
    reef.set_actor_scale3d(u.Vector(*[height/1200.*s for s in (.76,.76,1.)]))
# Arcing leaders have a white core and a cyan plasma sheath, plus tapered offshoots.
channels=[]
def branch(A,B,count,width,seed):
    r=random.Random(seed)
    vec=[A]
    for j in range(1,count):
        p=lerp(A,B,j/count)
        vec.append(add(p,tuple(r.uniform(-1,1)*width*6.5 for _ in range(3))))
    vec.append(B)
    for a,b in zip(vec,vec[1:]):
        for mult,mat in ((1.,glow),(.28,flare)):
            channels.append((lightshape(mat),a,b,width*mult))
    return vec
for j,y in enumerate((24200,56100,88700)):
    side=(-1)**j
    start=add(path(y),(11900*side,0,-3300))
    end=add(path(y),(-13400*side,-5600,8300))
    v=branch(start,end,26,129,j)
    for n in (6,13,19):branch(v[n],add(v[n],(-3700*side,2100,3920*(-1)**n)),9,54,n)
for i in range(3):
    light=group['Sun '+str(i)].get_component_by_class(u.DirectionalLightComponent)
    prop(light,intensity=[2.9,5.2,2.8][i],light_color=[u.Color(145,164,255,255),u.Color(87,220,255,255),u.Color(224,123,255,255)][i])
def compose(frame):
    t=frame/24.
    d=15500*t
    p=path(d)
    yaw=math.degrees(math.atan(.255*cos(d/21200)))
    rot=bank(0,yaw,-21*cos(t*2.4))
    move(ship,p,rot)
    thrust(p,rot,t)
    for i,a in enumerate(wing):
        move(a,add(path(d+4300+i*2360),((1-2*i)*3800,0,780+1040*sin(i+t*2.4))),bank(2,yaw,13*sin(i+t*2.4)))
    for i,(a,start,end,w) in enumerate(channels):
        j=i//106
        dt=t-(1.1+2.03*j)
        pulse=max(0.,1.-abs(dt)*2.8)
        power=.12+(.87+.21*sin(49*t+i*.023))*pulse
        streak(a,start,end,w*power)
    s=(frame%48)/48.
    if frame<48:
        cam=add(p,(4100-2550*ease(s),3350+1510*s,960+1460*s))
        aim=lerp(p,path(d+8200),s*.79)
        roll=-10+23*s; fov=65+15*s
    elif frame<96:
        cam=add(p,(-2860-530*s,-2470+6610*s,-770+1100*s))
        aim=add(p,(0,-400-2150*s*s,0))
        roll=17-22*s; fov=64
    else:
        cam=add(path(d-4500-8100*s*s),(1160-3090*s,0,2020+3800*s*s))
        aim=path(d+6300)
        roll=-11+19*s; fov=68+22*s
    rotation=u.MathLibrary.find_look_at_rotation(u.Vector(*cam),u.Vector(*aim))
    rotation.roll=roll
    drift(cam,rotation,t)
    sky(cam,rotation,fov)
    move(rig,cam,rotation)
    prop(comp,fov_angle=fov)
    comp.capture_scene()
tail="quick=os.environ"+body.split("quick=os.environ",1)[1]
tail=tail.replace('0,45,112,148,197,217,220,228,233,240','0,16,28,47,50,70,85,99,124,143').replace('range(288)','range(144)').replace('(0,96,192)','(0,48,96)').replace('DOCK18','REEF21')
exec(compile(tail,'ReefCapture','exec'))
