"""Three takes, 144 frames at 24 fps. Shares the lighting and capture rig with Departure."""
from pathlib import Path
import os, unreal as u
py=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))/'Content'/'Python'
source=(py/'cinema18.py').read_text()
rig_src,body=source.split('def compose(frame):')
rig_src=rig_src.replace("'Flyby18'","'Salvo20'").replace("scale=1 if os.environ.get('SA_PROOF','0')=='1' else 2","scale=1")
exec(compile(rig_src,'DepartureRig','exec'))
lib=u.EditorAssetLibrary
path='/Game/Salvo20'
key=path+'/Dart20'
if not lib.does_asset_exist(key):
    task=prop(u.AssetImportTask(),filename=str(root/'DockAssets'/'Dart20.fbx'),destination_path=path,
              destination_name='Dart20',automated=True,replace_existing=False,save=True)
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
u.log('DART20 SIZE '+str(dims))
assert 690<dims[2]<740 and len(mesh.get_editor_property('static_materials'))==7
for i in range(7):assert mesh.get_material(i)
rockets=[]
for i in range(8):
    dart=actors.spawn_actor_from_object(mesh,u.Vector(),u.Rotator(),True)
    free(dart)
    rockets.append((dart,lightshape(flare),lightshape(glow)))
def clamp(v):return max(0.,min(v,1.))
def trajectory(i,t):
    d=1 if i%2 else -1
    rank=i//2
    delay=.12*rank+.045*(i%2)
    sec=max(0.,t-delay)
    out=(1.-math.exp(-sec*1.9))
    x=d*(655+188*rank+out*sec*(3350+1830*rank))
    y=280-14600*t-sec*sec*12900
    z=-208+rank*9+out*(rank-1.2)*sec*1710-60*sin(5*sec)
    return add(base,(x,y,z))
def compose(frame):
    t=frame/24.
    if frame<48:
        s=frame/48.
        ts=-.36+.98*s
        p=trajectory(3,ts)
        cam=add(p,(903+355*s,-625+1530*s,-492+180*s))
        aim=add(p,(0,-90+155*s,52))
        roll=-9+17*s
        fov=55
    elif frame<96:
        s=(frame-48)/48.
        ts=-.18+1.67*s
        p=add(base,(0,-14600*ts,0))
        cam=add(p,(2110-5570*s,3130+1600*s,1180+1220*s))
        aim=add(p,(0,-1600-9300*s*s,130))
        roll=5-14*s
        fov=66+13*ease(s)
    else:
        s=(frame-96)/48.
        ts=1.08+2.16*s
        p=trajectory(0,ts)
        cam=add(p,(-970+2000*s,1290+1150*s**3,460+170*s))
        aim=add(p,(240+1260*s*s,-640-12200*s**3,40-1880*s**3))
        roll=-10+25*ease(s)
        fov=62+20*s
    pos=add(base,(0,-14600*ts,0))
    rot=bank(0,0,0)
    move(ship,pos,rot)
    thrust(pos,rot,t)
    for i,a in enumerate(wing):
        move(a,add(pos,((-1,1)[i]*5580,-7400-3000*i,3000+570*sin(ts*3+i))),bank(6,0,20-40*i))
    for i,(dart,ex,core) in enumerate(rockets):
        tip=trajectory(i,ts)
        tail=trajectory(i,ts-.006)
        direction=u.MathLibrary.find_look_at_rotation(u.Vector(*tail),u.Vector(*tip))
        # The mesh was authored nose along +Z. Pitch local Z into the flight vector.
        move(dart,tip,bank(direction.pitch-90,direction.yaw,0))
        speed=clamp((ts-.12*(i//2)-.045*(i%2))*10)
        a=offset(tip,direction,-321,0,0)
        length=1.+speed*(1150+120*sin(t*46+i)+220*ts)
        streak(ex,a,offset(a,direction,-length,0,0),.01+speed*45)
        streak(core,a,offset(a,direction,-length*.47,0,0),.01+speed*30)
    move(station,(0,0,0),bank(0,-22+t*1.2,0))
    for i in (-1,1):
        move(group['Sentinel '+str(i)],(i*48000,53000,20000+i*17000),bank(2*t,32*i,12*i))
    rotation=u.MathLibrary.find_look_at_rotation(u.Vector(*cam),u.Vector(*aim))
    rotation.roll=roll
    drift(cam,rotation,t)
    sky(cam,rotation,fov)
    move(rig,cam,rotation)
    prop(comp,fov_angle=fov)
    comp.capture_scene()
tail="quick=os.environ"+body.split("quick=os.environ",1)[1]
tail=tail.replace('0,45,112,148,197,217,220,228,233,240','0,16,32,47,50,70,85,99,115,143').replace('range(288)','range(144)').replace('(0,96,192)','(0,48,96)').replace('DOCK18','DART20')
exec(compile(tail,'SalvoCapture','exec'))
