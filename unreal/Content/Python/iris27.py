"""Replacement beast entrance and the first four seconds of the crystal reveal."""
from pathlib import Path
import os,unreal as u
here=Path(u.Paths.convert_relative_path_to_full(u.Paths.project_dir()))/'Content'/'Python'
# Reuse the same UE scene and lenses. Preserve the previous shot lists for rebuilding older cuts.
arrival=(here/'arrival25.py').read_text().split('quick=os.environ')[0]
arrival=arrival.replace("scale=1\").replace","scale=1 if os.environ.get('SA_PROOF','0')=='1' else 2\").replace")
arrival=arrival.replace("exec(compile(rig_code,", """rig_code=rig_code.replace("out=root/'Saved'/'Arrival25'/take","out=Path(os.environ.get('SA_WORK',root/'Saved'/'Iris27'))/take")
exec(compile(rig_code,""")
exec(compile(arrival,'Contact rig','exec'))
beast=compose
route25=route
def route(i,n):
    if i!=2:return route25(i,n)
    if n<33:
        z=n/32.
        return pos(lerp((-1.59,1.45,-.72),(-.43,1.72,.55),z)),pos(lerp((-.39,0,-.2),(.06,0,.13),z)),-12+24*z,50-7*z
    z=(n-33)/50.
    return pos(lerp((1.34,1.54,.59),(-.25,2.32,-.34),ramp(z))),pos((.23*(1-z),0,0)),17-21*z,56+6*z
# Import and bind exactly the same polished inset materials as Ark.
ark=(here/'ark26.py').read_text()
importer=ark[ark.index('def asset('):ark.index('free(plate)')]
folder='/Game/Iris27'
exec(compile(importer.replace('Ark26.fbx','Iris27.fbx').replace('ARK26','IRIS27').replace('2370<box.max.y-box.min.y<2410','max(box.max.x-box.min.x,box.max.y-box.min.y)>600'),'Watchmaker','exec'))
orbits=[lightshape(hot if j<80 else glow) for j in range(192)]
arms=[]
for k in range(42):
    a=actors.spawn_actor_from_object(mesh,u.Vector(0,0,-1500000),bank(0,0,0),True)
    arms.append((a,free(a).create_dynamic_material_instance(beacon)))
def compose(frame,reset):
    if frame<84:return beast(168+frame,reset)
    n=frame-84;t=n/95.
    if reset:
        move(hulls[2],(0,0,-1500000),bank(0,0,0))
        free(plate).set_material(0,skies[4])
    beat=math.exp(-((t-.49)*9)**2)+.48*math.exp(-((t-.82)*18)**2)
    for j,src in enumerate(sources):
        prop(src,light_color=u.Color(*[(96,206,255),(255,152,59),(150,137,255)][j],255),
             intensity=[2.6,3.8+beat*2.3,1.6][j])
    for j,(lamp,light) in enumerate(lamps):
        move(lamp,pos((.43*cos(5*t+j*2.1),.31,.43*sin(5*t+j*2.1))),bank(0,0,0))
        prop(light,intensity=(2.3+4*beat)*1e6,light_color=u.Color(*[(89,212,255),(245,142,56),(118,132,255)][j],255))
    for k,(o,mi) in enumerate(arms):
        layer=0 if k<6 else 1 if k<18 else 2
        N=[6,12,24][layer]
        angle=k*360/N+layer*15+[81,-53,27][layer]*(1-ramp(t)) + 7*t
        v=[.54,.88,1.46][layer]*(.69+.31*ramp((t-layer*.06)*2)+beat*.064)
        scale=D/888*v
        o.set_actor_scale3d(u.Vector(scale,scale,scale))
        move(o,pos((0,.1-layer*.225+.07*sin(t*11+layer*1.5),0)),bank(angle,0,21*sin(t*5+layer)))
        mi.set_scalar_parameter_value('Drive',1.8+3*beat+1.6*cos(t*22+layer))
    for j,o in enumerate(orbits):
        layer=0 if j<80 else 1 if j<128 else 2
        count=(80,48,64)[layer]
        a=2*pi*j/count + t*(1 if layer==1 else -1)
        def orbit(q):
            r=(.135,.088,.72)[layer]*(1+.07*beat)
            tilt=[.24,.46,.79][layer]*sin(t*6+layer)
            return pos((r*cos(q),.22+sin(q)*r*sin(tilt)-.04*layer,r*sin(q)*cos(tilt)))
        streak(o,orbit(a),orbit(a+(2*pi/count)*(.84 if layer<2 else .41)),D*(.0026 if layer==0 else .00085))
    for j,o in enumerate(rays):
        th=2*pi*j/96+t*.8
        h=(j*.618+t*.73)%1.
        r=.06+.074*h*h
        v=(r*cos(th),.19+.08*cos(h*6),r*sin(th))
        streak(o,pos((.035*cos(th),.21,.035*sin(th))),pos(v),D*(.0007+.0012*h+.0018*beat))
    if n<38:
        q=n/37.
        cam=pos((.88-.87*q,.87+.30*q,-.39+.79*q))
        focus=pos((.33*(1-q),0,.085*sin(3*q)))
        roll=-31+46*q;fov=51+9*q
    else:
        q=(n-38)/57.
        cam=pos((-.32*(1-q),.79+2.63*ramp(q),.21*(1-q)))
        focus=pos((0,0,0))
        roll=19*(1-q)**2;fov=52+18*ramp(q)
    rr=u.MathLibrary.find_look_at_rotation(u.Vector(*cam),u.Vector(*focus));rr.roll=roll
    sky(cam,rr,fov)
    for j,o in enumerate(dust):
        a=j*2.4+.62*t
        r=.24+1.41*((.618*j-t*.84)%1)
        p=pos((r*cos(a),.45*sin(5*j),r*sin(a)))
        streak(o,p,add(p,(-D*.074*cos(a),90,-D*.074*sin(a))),D*(.00065+.0004*cos(j)))
    move(rig,cam,rr)
    prop(comp,camera_cut_this_frame=reset,fov_angle=fov)
    comp.capture_scene()
quick=os.environ.get('SA_PROOF','0')=='1'
plan=[(n,n,('proof' if quick else 'shot')+'%04d.png'%n,quick or n in (0,33,84,122))
      for n in ((0,9,21,32,33,49,65,83,84,99,121,122,132,147,162,179) if quick else range(180))]
exec(compile('started=time.monotonic()'+common.split('started=time.monotonic()',1)[1].replace('LANTERN23','IRIS27'),'IrisCapture','exec'))
