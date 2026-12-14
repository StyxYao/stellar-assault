# blender -b --factory-startup -t 6 --python-exit-code 1 -P forge/workshop.py
import bpy, math, os, mathutils, struct, json, sys
from math import sin,cos,pi
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parent.parent
(root/'qa').mkdir(exist_ok=True)
(root/'art').mkdir(exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.unit_settings.system='METRIC'
mats=[]
for i, (col,m,r) in enumerate([((.019,.031,.052),.85,.32),((.1,.15,.21),.72,.36),((.48,.55,.62),.88,.26),((.39,.18,.058),.78,.33),((.38,.027,.016),.56,.29),((.85,.036,.003),.22,.28),((.65,.91,1),.08,.26)]):
    mat=bpy.data.materials.new(['Carbon','Gunmetal','Nickel','Brass','Ceramic','Plasma','Service'][i])
    mat.diffuse_color=(*col,1);mat.use_nodes=True
    bs=mat.node_tree.nodes.get('Principled BSDF')
    for name,value in [('Base Color',(*col,1)),('Metallic',m),('Roughness',r)]:bs.inputs[name].default_value=value
    if i>=5:
        bs.inputs['Emission Color'].default_value=(*col,1)
        bs.inputs['Emission Strength'].default_value=4 if i==5 else 2.8
    mats.append(mat)
groups={}
def solid(name,verts,faces,material,bevel=.0,smooth=False):
    mesh=bpy.data.meshes.new(name)
    mesh.from_pydata(verts,[],faces);mesh.validate();mesh.update()
    ob=bpy.data.objects.new(name,mesh)
    sc.collection.objects.link(ob);mesh.materials.append(mats[material])
    if smooth:
        for f in mesh.polygons:f.use_smooth=True
    if bevel:
        mod=ob.modifiers.new('Machined edge','BEVEL');mod.width=bevel;mod.segments=3;mod.harden_normals=True
        weighted=ob.modifiers.new('Plate normals','WEIGHTED_NORMAL');weighted.keep_sharp=True
    groups.setdefault(part,[]).append((ob,material))
def panel(x,y,z,w,h,d,col,b=.012,a=0):
    shape=[(-.5,-.26),(-.41,-.5),(.35,-.5),(.5,-.34),(.5,.31),(.37,.5),(-.39,.5),(-.5,.25)]
    vs=[(x+u*w*cos(a)-v*h*sin(a),y+u*w*sin(a)+v*h*cos(a),z+k*d/2) for k in [-1,1] for u,v in shape]
    solid('Armour',vs,[tuple(reversed(range(8))),tuple(range(8,16))]+[(i,(i+1)%8,(i+1)%8+8,i+8)for i in range(8)],col,b)
def turn(x,y,rings,col,n=24,angle=2*pi,smooth=False):
    vs=[(x+r*cos(angle*(i/n-.5)),y+r*sin(angle*(i/n-.5)),z) for r,z in rings for i in range(n+1)]
    fs=[]
    for k in range(len(rings)):
        for j in range(n):
            u=k*(n+1)+j;v=((k+1)%len(rings))*(n+1)+j
            fs.append((u,u+1,v+1,v))
    if angle<6.28:
        fs+=[tuple(range(0,len(vs),n+1)),tuple(reversed(range(n,len(vs),n+1)))]
    solid('Turned',vs,fs,col,0,smooth)
def collar(x,y,r,z,w,h,col,n=24,angle=2*pi):
    turn(x,y,[(r-w,z-h),(r+w*.78,z-h),(r+w,z-h*.5),(r+w,z+h*.64),(r+w*.74,z+h),(r-w*.74,z+h),(r-w,z+h*.53)],col,n,angle)
# One removable pressure hatch per 22.5 degree sector
part='iris'
collar(0,0,1.44,1.63,.428,.12,0,10,.388)
collar(0,0,1.09,1.79,.086,.135,2,12,.378)
collar(0,0,1.199,1.83,.037,.07,5,10,.368)
collar(0,0,1.89,1.71,.055,.069,3,9,.354)
panel(1.57,0,1.823,.665,.427,.208,1,.029)
panel(1.56,0,1.945,.54,.288,.083,2,.017)
panel(1.565,0,1.994,.442,.231,.027,0,.006)
for i in range(6):
    panel(1.384+i*.068,0,2.011,.037,.185,.039,2 if i%3 else 3,.006,.17)
for side in [-1,1]:
    panel(1.63,side*.235,1.786,.58,.072,.149,4,.012,.13*side)
    panel(1.66,side*.234,1.864,.3,.027,.012,5,.002,.13*side)
    for x in [1.38,1.75]:
        collar(x,side*.145,.023,1.969,.011,.032,3,8)
panel(1.275,0,1.964,.076,.134,.056,5,.006)
part='engine'
# Loaded about each player's local +Z exhaust axis
collar(0,0,.292,0,.039,.13,1,48)
collar(0,0,.265,.076,.029,.081,2,48)
collar(0,0,.22,.078,.021,.069,5,48)
collar(0,0,.176,.051,.036,.067,0,48)
for i in range(16):
    a=2*pi*i/16
    panel(.284*cos(a),.284*sin(a),.105,.084,.088,.246,2 if i%2 else 1,.01,a)
    panel(.283*cos(a),.283*sin(a),.226,.036,.055,.02,5 if i%4==0 else 3,.004,a)
    panel(.197*cos(a),.197*sin(a),.113,.065,.028,.07,3,.004,a+.34)
part='pauldron'
# Thermal shell for the six joints across the carrier, mantle and mech.
collar(0,0,.68,0,.246,.143,1,48)
collar(0,0,.501,.122,.043,.045,5,48)
collar(0,0,.387,.034,.061,.127,0,48)
for i in range(12):
    a=i*pi/6
    panel(.737*cos(a),.737*sin(a),.187,.419,.265,.189,2 if i%3 else 4,.023,a+.17)
    panel(.73*cos(a),.73*sin(a),.287,.283,.087,.022,0,.005,a+.17)
    panel(.73*cos(a),.73*sin(a),.302,.144,.039,.017,5 if i%3==0 else 3,.002,a+.17)
    collar(.98*cos(a),.98*sin(a),.044,.098,.02,.083,3,10)
part='mantle'
panel(0,0,0,.399,.75,.133,1,.033)
panel(0,0,.068,.355,.68,.079,2,.014)
panel(0,0,.116,.305,.575,.048,0,.008)
for j in range(8):
    panel(0,-.241+j*.065,.165,.28,.032,.052,1 if j%3 else 3,.006,.053)
for s in [-1,1]:
    panel(s*.17,0,.124,.022,.41,.012,5,.002)
# Four distinct keystones. Elliptical cross sections with a swept keel.
def carve(rows,col,edge=.013,S=16):
    vs=[];faces=[]
    for x,y,z,r,h in rows:
        for i in range(S):
            a=2*pi*i/S
            vs.append((x+r*cos(a),y,z+h*sin(a)))
    for j in range(len(rows)-1):
        for i in range(S):
            a=j*S+i;b=j*S+(i+1)%S
            faces.append((a,a+S,b+S,b))
    end=len(vs)-S
    faces += [tuple(range(S)),tuple(reversed(range(end,end+S)))]
    solid('Keel',vs,faces,col,edge)
part='helm'
carve([(0,-.86,0,.17,.36),(0,-.42,0,.62,.63),(0,.36,-.08,.71,.73),(0,.75,-.2,.44,.46)],0,.025,10)
panel(0,.1,.66,1.24,.14,.07,5,.018)
for d in [-1,1]:
    panel(d*.42,.313,.68,.97,.196,.153,2,.024,d*.23)
    panel(d*.456,-.26,.52,.26,.64,.28,1,.026,-d*.49)
    carve([(d*.59,.15,0,.2,.32),(d*.77,.61,0,.14,.21),(d*1.22,1.31,-.4,.018,.02)],4,.011,8)
    for i in range(4):panel(d*(.19+i*.06),-.59+.105*i,.573,.135,.058,.139,3,.008)
carve([(0,-.79,.42,.06,.043),(0,-.25,.69,.25,.22),(0,.14,.72,.081,.13),(0,1.25,-.21,.019,.07)],2,.012,8)
part='canopy'
carve([(0,-1.86,0,.016,.03),(0,-.67,.1,.42,.53),(0,.44,0,.55,.68),(0,1.18,0,.37,.49),(0,1.71,-.33,.07,.14)],0,.012,22)
carve([(0,-1.18,.44,.01,.012),(0,.06,.56,.334,.28),(0,.83,.51,.311,.18),(0,1.31,.28,.071,.14)],5,.01,12)
for d in [-1,1]:
    carve([(0,-2.13,0,.02,.07),(d*.56,-.53,.212,.15,.39),(d*.65,.73,.12,.18,.41),(d*.38,1.57,-.16,.06,.27)],2)
    for i in range(7):panel(.523*d,-.34+i*.122,.63,.217,.057,.17,1,.012,d*.21)
part='maw'
carve([(0,-.93,0,.16,.22),(0,-.2,.12,.74,.54),(0,.65,0,1.1,.84),(0,1.04,-.33,.54,.33)],1,.016,12)
for d in [-1,1]:
    for i in range(3):
        x=d*(.302+i*.245)
        panel(x,.21+i*.134,.885-i*.082,.22,.114,.147,5,.023,.37*d)
        carve([(x,-.18+i*.13,.57,.115,.15),(x*1.21,-.63-i*.16,1,.136,.2),(x*.76,-.97-i*.24,.91,.013,.018)],3 if i==2 else 2,.008,9)
    carve([(d*.46,.44,.5,.31,.32),(d*1.15,.91,.29,.23,.23),(d*1.35,1.81,-.6,.024,.033)],3)
    panel(.61*d,.77,.733,.92,.131,.145,4,.014,d*.46)
part='diadem'
carve([(0,-1.4,0,.025,.02),(0,-.26,.18,.46,.38),(0,.32,.09,.43,.58),(0,.74,0,.24,.28)],2,.022,8)
for d in [-1,1]:
    panel(.238*d,.087,.59,.456,.084,.081,5,.013,d*.4)
    for i in range(4):
        carve([(d*.17,-.49+i*.19,.22,.086,.086),(d*(.55+.07*i),.32+i*.21,.24,.161,.18),(d*(1.28-.26*i),.88+i*.44,-.56,.014,.012)],3 if i%2 else 2,.01,8)
panel(0,.01,.68,.069,1.7,.081,3,.012)
# Export indexed triangles in model space. Duplicates are instanced in the runtime.
dg=bpy.context.evaluated_depsgraph_get()
payload=bytearray()
for name,items in groups.items():
    verts={};idx=[]
    for ob,mat in items:
        eo=ob.evaluated_get(dg)
        data=eo.to_mesh()
        data.calc_loop_triangles()
        for tri in data.loop_triangles:
            for li in tri.loops:
                p=data.vertices[data.loops[li].vertex_index].co
                normal=data.corner_normals[li].vector
                v=struct.pack('<3h3bB',*[round(x*12000)for x in p],*[round(x*127)for x in normal],mat)
                idx.append(verts.setdefault(v,len(verts)))
        eo.to_mesh_clear()
    assert len(verts)<65536
    print('MODULE',name,len(verts),len(idx)//3,flush=True)
    payload+=struct.pack('<II',len(verts),len(idx))+b''.join(verts)+struct.pack('<%dH'%len(idx),*idx)
(root/'art'/'foundry.bin').write_bytes(payload)
# Assemble an editable master. All copies share the original mesh data.
for name,items in groups.items():
    if name=='iris':
        for ob,_ in items:
            for j in range(1,16):
                copy=ob.copy();sc.collection.objects.link(copy);copy.rotation_euler.z=j*pi/8
    else:
        for ob,_ in items:
            ob.location.x={'engine':-3.18,'pauldron':3.17,'mantle':-2.43,'helm':-4,'canopy':-1.52,'maw':1.4,'diadem':4.28}[name]
            ob.location.y=1.64 if name in ['engine','pauldron','mantle'] else -2.01
            ob.location.z=1.84
for ob in sc.objects:
    if ob.type=='MESH' and ob.location.y==0:ob.location.y=1.64
part='display'
collar(0,0,.916,1.58,.071,.214,0,96)
collar(0,0,.823,1.78,.026,.04,5,96)
collar(0,0,.745,1.66,.024,.061,3,96)
for n in range(3):
    collar(0,0,.612-n*.082,1.6-n*.074,.034,.074,1 if n!=1 else 5,96)
for ob in sc.objects:
    if ob.type=='MESH' and ob.location.y==0:ob.location.y=1.64
def light(name,location,energy,size,color):
    data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.shape='DISK';data.size=size;data.color=color
    ob=bpy.data.objects.new(name,data);sc.collection.objects.link(ob);ob.location=location;aim(ob)
def aim(o):
    o.rotation_euler=(Vector((0,-.16,1.7))-o.location).to_track_quat('-Z','Y').to_euler()
light('Key',(1,4,5),480,4,(.82,.92,1))
light('Cool rim',(-4,-1,2.7),380,2,(.35,.63,1))
light('Warm rim',(4,-2,2.5),480,2,(1,.53,.29))
cam=bpy.data.objects.new('Macro',bpy.data.cameras.new('Macro'));sc.collection.objects.link(cam)
cam.location=(.16,-3.7,13.85);aim(cam);cam.data.lens=34;sc.camera=cam
sc.world=bpy.data.worlds.new('Night');sc.world.color=(.007,.013,.028)
sc.world.use_nodes=True
sc.world.node_tree.nodes.get('Background').inputs[0].default_value=(.002,.006,.016,1)
sc.render.engine='CYCLES';sc.cycles.samples=14;sc.cycles.use_denoising=True;sc.cycles.max_bounces=4
sc.render.resolution_x=2560;sc.render.resolution_y=1440;sc.render.resolution_percentage=100
sc.render.image_settings.file_format='JPEG';sc.render.image_settings.quality=94;sc.render.filepath='//../qa/foundry.jpg'
bpy.ops.wm.save_as_mainfile(filepath=str(root/'forge'/'Parallax.blend'),compress=True)
bpy.ops.render.render(write_still=True)
