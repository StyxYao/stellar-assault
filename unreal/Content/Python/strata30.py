"""UE 5.9, 96 frames. Material overrides are scoped to Strata instances."""
from pathlib import Path
import os
import unreal as u

here=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))/'Content'/'Python'
# Reuse the verified capture target and camera plate, without spawning the
# Arrival hulls. The old missions retain their own lighting and frame ranges.
common=(here/'lantern23.py').read_text()
rig_code=common.split('lib=u.EditorAssetLibrary\nsm=')[0]
rig_code=rig_code.replace("out=root/'Saved'/'Lantern23'/take","out=Path(os.environ.get('SA_WORK',root/'Saved'/'Strata30'))/take")
exec(compile(rig_code,'Strata camera','exec'))
import strike30 as path30
arrival=(here/'arrival25.py').read_text()
exec(compile(arrival[arrival.index('lib=u.EditorAssetLibrary\ntools='):arrival.index('hulls=[]')],'Strata plate','exec'))
free(plate).set_material(0,backdrop(1))
folder='/Game/Strata30'
ark=(here/'ark26.py').read_text()
exec(compile(ark[ark.index('def asset('):ark.index("mesh=asset(")],'Strata FBX import','exec'))
mesh=asset('Strata30.fbx',u.StaticMesh)
bound=mesh.get_bounding_box()
height=bound.max.z-bound.min.z
assert height>0 and height>1.8*(bound.max.x-bound.min.x),str(bound)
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
    'Prism':('Pearl',(.082,.025,.39),.12,.17,.16),
    'Fracture':('Pearl',(.28,.16,.68),.08,.21,.21),
    'Beacon':('Beacon',(1.,.32,.08),0,.26,1.2)
}
channels={}
for i,item in enumerate(mesh.get_editor_property('static_materials')):
    name=str(item.get_editor_property('material_slot_name'))
    base_key,rgb,alloy,rough,drive=palette[name]
    parent=lib.load_asset('/Game/Lantern23/MI_Gate_V18_'+base_key)
    assert parent,name
    key='MI_Strata_'+name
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
pillars=[]
for index,(v,side,size) in enumerate(path30.towers()):
    obj=actors.spawn_actor_from_object(mesh,u.Vector(*pos(v)),bank(6*side,34*index,7*side),True)
    surface=free(obj)
    obj.set_actor_scale3d(u.Vector(*([D*size/height]*3)))
    pillars.append([surface.create_dynamic_material_instance(channels[k]) for k in ['Ignition','Prism','Fracture']])
arcs=[lightshape(glow) for j in range(96)]
filaments=[lightshape(glow) for _ in range(3*6*7)]
lamps=[]
for row in range(3):
    lamp=actors.spawn_actor_from_class(u.PointLight,u.Vector(),u.Rotator(),True)
    light=lamp.get_component_by_class(u.PointLightComponent)
    light.set_mobility(u.ComponentMobility.MOVABLE)
    prop(light,source_radius=D*.042,attenuation_radius=D*.98,cast_shadows=False,
         light_color=u.Color(112,168,255,255))
    lamps.append((lamp,light))
for j,tint in enumerate([(183,226,255),(202,158,255),(99,172,252)]):
    prop(group['Sun '+str(j)].get_component_by_class(u.DirectionalLightComponent),
         intensity=[1.2,2.73,1.6][j],light_color=u.Color(*tint,255))
grade=comp.get_editor_property('post_process_settings')
for key,value in dict(bloom_intensity=.27,vignette_intensity=.24,auto_exposure_bias=-.86,
                      motion_blur_amount=0.,scene_fringe_intensity=0.).items():
    prop(grade,**{'override_'+key:True,key:value})
prop(comp,post_process_settings=grade,post_process_blend_weight=1.)
def compose(frame,reset):
    for j,parts in enumerate(pillars):
        power=path30.charge(frame,j//2)
        for mat,low,gain in zip(parts,(1.1,.16,.21),(4.5,.6,1.2)):
            mat.set_scalar_parameter_value('Drive',low+power*gain)
    for j,obj in enumerate(arcs):
        row,k=divmod(j,32)
        power=path30.charge(frame,row)
        if power<.04:
            obj.set_actor_scale3d(u.Vector(.0001,.0001,.0001))
        else:
            streak(obj,pos(path30.lightning(frame,row,k)),pos(path30.lightning(frame,row,k+1)),D*.0025*power)
    for row,(lamp,light) in enumerate(lamps):
        power=path30.charge(frame,row)
        move(lamp,pos(path30.lightning(frame,row,16)),bank(0,0,0))
        prop(light,intensity=1.9e6*power*power)
    for j,obj in enumerate(filaments):
        twig,k=divmod(j,7)
        row,twig=divmod(twig,6)
        power=path30.voltage(frame,row,twig)
        if power<.085:
            obj.set_actor_scale3d(u.Vector(.0001,.0001,.0001))
        else:
            a=path30.leader(frame,row,twig,k)
            b=path30.leader(frame,row,twig,k+1)
            streak(obj,pos(a),pos(b),D*.0012*power*(1-k/8))
    eye,target30,roll,fov=path30.course(frame)
    cam=pos(eye)
    rotation=u.MathLibrary.find_look_at_rotation(u.Vector(*cam),u.Vector(*pos(target30)))
    rotation.roll=roll
    sky(cam,rotation,fov)
    move(rig,cam,rotation)
    prop(comp,camera_cut_this_frame=reset,fov_angle=fov)
    comp.capture_scene()
quick=os.environ.get('SA_PROOF','0')=='1'
plan=[(n,n,('proof' if quick else 'shot')+'%04d.png'%n,quick or n in (0,38))
      for n in ((0,12,22,27,34,37,38,43,56,66,74,95) if quick else range(96))]
exec(compile('started=time.monotonic()'+common.split('started=time.monotonic()',1)[1].replace('LANTERN23','STRATA30'),'Strata capture','exec'))
