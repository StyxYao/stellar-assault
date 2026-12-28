"""Five contact inserts, rendered from the campaign's own assets. Linux UE 5.9."""
from pathlib import Path
import unreal as u
here=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))/'Content'/'Python'
common=(here/'lantern23.py').read_text()
rig_code=common.split('lib=u.EditorAssetLibrary\nsm=')[0]
rig_code=rig_code.replace("scale=1 if os.environ.get('SA_PROOF','0')=='1' else 2","scale=1").replace("out=root/'Saved'/'Lantern23'","out=root/'Saved'/'Arrival25'")
exec(compile(rig_code,'FlightRig25','exec'))
lib=u.EditorAssetLibrary
tools=u.AssetToolsHelpers.get_asset_tools()
ed=u.MaterialEditingLibrary
folder='/Game/Arrival25'
def backdrop(i):
    key='M_Horizon'+str(i)
    if lib.does_asset_exist(folder+'/'+key):return lib.load_asset(folder+'/'+key)
    stem='ArrivalSky'+str(i)
    if not lib.does_asset_exist(folder+'/'+stem):
        task=prop(u.AssetImportTask(),filename=str(root/'DockAssets'/(stem+'.jpg')),destination_path=folder,
                  automated=True,replace_existing=False,save=True)
        tools.import_asset_tasks([task])
    tex=lib.load_asset(folder+'/'+stem)
    assert tex
    mat=tools.create_asset(key,folder,u.Material,u.MaterialFactoryNew())
    prop(mat,shading_model=u.MaterialShadingModel.MSM_UNLIT,two_sided=True)
    expr=prop(ed.create_material_expression(mat,u.MaterialExpressionTextureSample,-430,-110),texture=tex)
    assert ed.connect_material_property(expr,'RGB',u.MaterialProperty.MP_EMISSIVE_COLOR)
    ed.recompile_material(mat)
    assert lib.save_loaded_asset(mat)
    return mat
for a in [ship,station,*wing,group['Sentinel -1'],group['Sentinel 1'],*motes,*(q[0] for q in jets)]:
    move(a,(0,0,-1500000),bank(0,0,0))
D=80000
def pos(v):return tuple(x*D for x in v)
hulls=[]
skies=[]
for i,key in enumerate(['Station17','Capital02','Capital03','Capital04','Capital05']):
    skies.append(backdrop(i))
    mesh=lib.load_asset('/Game/Orbital18/Stock/'+key)
    box=mesh.get_bounding_box()
    span=max(getattr(box.max,k)-getattr(box.min,k) for k in 'xyz')/2
    assert span>30000
    u.log('ARRIVAL25 '+key+' '+str(box))
    a=actors.spawn_actor_from_object(mesh,u.Vector(0,0,-1500000),bank(0,0,0),True)
    free(a)
    a.set_actor_scale3d(u.Vector(*([D/span]*3)))
    hulls.append(a)
colours=[(255,107,48),(164,107,255),(255,71,22),(255,218,131),(49,204,255)]
sources=[group['Sun '+str(k)].get_component_by_class(u.DirectionalLightComponent) for k in range(3)]
hot=lib.load_asset('/Game/Orbital18/Paint/M_Kiln24Embers')
assert hot
dust=[lightshape(hot if k%3 else glow) for k in range(100)]
rays=[lightshape(glow if k%2==0 else hot) for k in range(96)]
lamps=[]
for k in range(3):
    lamp=actors.spawn_actor_from_class(u.PointLight,u.Vector(),u.Rotator(),True)
    light=lamp.get_component_by_class(u.PointLightComponent)
    light.set_mobility(u.ComponentMobility.MOVABLE)
    prop(light,source_radius=3300.,attenuation_radius=87000.,cast_shadows=False)
    lamps.append((lamp,light))
grade=comp.get_editor_property('post_process_settings')
for key,val in dict(bloom_intensity=.30,vignette_intensity=.32,auto_exposure_bias=-.95,
                    motion_blur_amount=0.,scene_fringe_intensity=0.).items():
    prop(grade,**{'override_'+key:True,key:val})
prop(comp,post_process_settings=grade,post_process_blend_weight=1.)
def ramp(x):return ease(min(1.,max(0.,x)))
# First shot reads surface relief. Second establishes the axis of motion.
def route(i,n):
    h=n>=33
    s=(n-33)/51 if h else n/33
    u0=ramp(s)
    a,b,c,d,rol,zoom=[
        [((.51,.99,-.88),(-.65,1.06,.26),(.15,0,-.7),(-.21,0,.22),-16,54),
         ((-.97,1.12,.91),(.23,2.87,-.48),(-.1,0,.5),(0,0,0),21,62)],
        [((1.01,.95,.59),(.45,1.02,-.21),(.62,0,.28),(.19,0,-.2),24,47),
         ((-.58,1.08,-.51),(.57,1.96,.19),(-.24,0,0),(.09,0,.03),-22,59)],
        [((-.98,.78,-.42),(-.28,.98,.26),(-.32,0,.06),(-.05,0,.19),-16,42),
         ((1.1,1.05,.19),(-.14,1.78,-.34),(.43,0,.07),(0,0,-.07),28,61)],
        [((1.19,.85,.25),(.05,.89,.24),(.77,0,.18),(.15,0,.05),31,44),
         ((-.18,1.04,-.6),(.04,1.78,.14),(0,0,-.24),(0,0,.02),-33,66)],
        [((-.86,.62,.59),(.39,.85,.89),(-.49,0,.41),(.27,0,.76),38,51),
         ((.45,1.05,.4),(-.12,2.94,-.08),(.33,0,.27),(0,0,0),-29,63)]
    ][i][h]
    return pos(lerp(a,b,s*.58+.42*u0)),pos(lerp(c,d,s)),rol*(1-s*1.14),zoom+4*s
def draw_rays(i,t):
    for k,obj in enumerate(rays):
        l=k//2
        sign=(-1)**l
        j=l//2
        width=.001
        if i==0:
            # Two gimballed approach beacons sweeping across the hull.
            th=t*3.1+l*math.pi/12
            h=.68*sin(t*3.4+l*.012)
            a=(.718*cos(th),.718*sin(th),h)
            b=(.718*cos(th+.223),.718*sin(th+.223),h)
            width=.0028 if l<24 else 0
        elif i==1:
            def arc(j):
                x=j/24
                return (sign*(.94-.68*x+.024*sin(j*63+int(t*32))),.49+.063*cos(j),.52-.72*x+.074*sin(j*13+int(t*25)))
            a,b=arc(j),arc(j+1)
            width=.005*max(0,sin(11*t+sign))
        elif i==2:
            f=(t*1.37+.618*l)%1
            a=(sign*(.2+.62*f),.39+.15*f,-.28+.74*f+.132*sin(l*3.6))
            b=add(a,(.065*sign,.01,.076))
            width=.006*(1-f)
        elif i==3:
            th=.13+j*.039
            q=ramp((t-.2-j*.014)*2)
            a=(sign*.18,.025,.018)
            b=(sign*(.18+1.02*cos(th)*q),-.23*q,.018+(.75*sin(th)-.23)*q)
            width=.0045*q*(.7+.3*sin(j*.5+t*6))
        else:
            th=l*pi/24-.6*t
            f=1.016+.033*sin(t*5)
            a=(f*cos(th),.03,f*sin(th))
            r=f+(.12 if l%4==0 else .038)
            b=(r*cos(th),.03,r*sin(th))
            width=.005 if l%4==0 else .0026
        if k%2!=int(i in (0,2,3)) or width<.00005:
            obj.set_actor_scale3d(u.Vector(.0001,.0001,.0001))
        else:streak(obj,pos(a),pos(b),D*width)
def compose(frame,reset):
    i,n=divmod(frame,84)
    t=n/84
    pulse=ramp((t-.16)*2.4)
    kick=math.exp(-((t-.43)/.078)**2)
    if reset:
        free(plate).set_material(0,skies[i])
        for j,hull in enumerate(hulls):
            if i!=j:move(hull,(0,0,-1500000),bank(0,0,0))
    move(hulls[i],pos((0,0,.015*sin(t*pi))),bank([2,7,3,0,0][i]*(1-t),
         [-38,26,-31,16,0][i]*(1-t),[0,6,-9,14,52][i]*(1-t)))
    cam,goal,roll,fov=route(i,n)
    rr=u.MathLibrary.find_look_at_rotation(u.Vector(*cam),u.Vector(*goal))
    rr.roll=roll
    sky(cam,rr,fov)
    for j,src in enumerate(sources):
        prop(src,light_color=u.Color(*[(183,214,255),colours[i],(255,224,207)][j],255),
             intensity=[.55+1.2*pulse,2.6+kick*3,.28+.49*pulse][j])
    for j,(lamp,light) in enumerate(lamps):
        move(lamp,pos(((j-1)*.57,.59,.49*sin(t*5.1+j*1.7))),bank(0,0,0))
        prop(light,intensity=8e5*(.28+.96*pulse+kick*2),light_color=u.Color(*colours[i],255))
    draw_rays(i,t)
    for k,obj in enumerate(dust):
        f=(k*.618+t*(.37+.15*(k%3)))%1
        th=k*2.4
        v=offset(cam,rr,D*(.06+.45*f),D*.24*cos(th),D*.17*sin(th))
        streak(obj,v,offset(v,rr,420,120,240),D*(.00009+.00017*f))
    move(rig,cam,rr)
    prop(comp,camera_cut_this_frame=reset,fov_angle=fov)
    comp.capture_scene()
quick=os.environ.get('SA_PROOF','0')=='1'
plan=[(i*84+n,i*84+n,('proof' if quick else 'shot')+'%04d.png'%(i*84+n),quick or n in (0,33))
      for i in range(5) for n in ((0,23,36,60,83) if quick else range(84))]
exec(compile('started=time.monotonic()'+common.split('started=time.monotonic()',1)[1].replace('LANTERN23','ARRIVAL25'),'ArrivalCapture','exec'))
