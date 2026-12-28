"""VECTOR 01. Blender 5.3 factory script. Coordinates X starboard, Y nose, Z zenith.
blender -b --factory-startup --python-exit-code 1 -P forge/vector18.py
"""
import bpy,bmesh,struct,math,json,sys
from math import sin,cos,pi,tau,sqrt
from mathutils import Vector
from pathlib import Path
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc=bpy.context.scene
sc.unit_settings.system='METRIC'
scale=5
# index, linear surface response; light strips and glass get independent passes
paint=[
 ('Titanium',0xb3c4d0,.78,.27), ('Basalt',0x101925,.51,.42), ('Pearl',0xe4edf2,.31,.29),
 ('Cobalt',0x0d5bcd,.53,.23), ('Steel',0x455668,.72,.32), ('Signal',0xff5918,.44,.29),
 ('Indigo',0x11294e,.59,.3), ('Heat',0x84513c,.76,.32), ('Glass',0x0d324d,.62,.09),
 ('Ion',0x16caff,0,.18), ('White',0xceffff,0,.19), ('Beacon',0xff6817,0,.17)]
mats=[]
for i,(name,color,metal,rough) in enumerate(paint):
    mat=bpy.data.materials.new('V18_'+name)
    mat.diffuse_color=tuple((((color>>k)&255)/255)**2.2 for k in (16,8,0))+(1,)
    mat.use_nodes=True
    bs=mat.node_tree.nodes.get('Principled BSDF').inputs
    bs['Base Color'].default_value=mat.diffuse_color
    bs['Metallic'].default_value=metal
    bs['Roughness'].default_value=rough
    if i==8:bs['Coat Weight'].default_value=1
    if i>=9:
        bs['Emission Color'].default_value=mat.diffuse_color
        bs['Emission Strength'].default_value=4 if i!=10 else 9
    mats.append(mat)
parts={}
group='Fuselage'
def mesh(points,faces,c,bev=0):
    v,f,cs=parts.setdefault((group,bev),([],[],[]))
    off=len(v)
    v.extend([(x*scale,y*scale,z*scale) for x,y,z in points])
    f.extend([[i+off for i in face] for face in faces])
    cs.extend([c]*len(faces))
def loft(rows,c,b=0):
    n=len(rows[0]);off=n*(len(rows)-1)
    faces=[list(range(n)),list(range(off,off+n))]
    for j in range(0,off,n):
        for i in range(n):
            a=j+i;z=j+(i+1)%n
            faces.append([a,z,z+n,a+n])
    mesh([p for row in rows for p in row],faces,c,b)
def shell(c,x,profile,b=.008,n=8,roll=.5):
    loft([[(x+w*cos(tau*(i+roll)/n),y,z+h*sin(tau*(i+roll)/n)) for i in range(n)]
          for y,w,z,h in profile],c,b)
def plate(c,s,xy,z,h=.03,b=.006,rake=0):
    loft([[(x*s,y,z+dh+rake*x) for x,y in xy] for dh in (-h,0)],c,b)
def strip(c,p,q,w,b=0):
    axis=(Vector(q)-Vector(p)).normalized()
    v=axis.orthogonal().normalized()*w
    u=v.cross(axis)
    loft([[Vector(pos)+u*cos(i*pi/3)+v*sin(i*pi/3) for i in range(6)] for pos in (p,q)],c,b)
def box(c,x,y,z,w,l,h,b=.003):
    plate(c,1,[(x-w/2,y-l/2),(x+w/2,y-l/2),(x+w/2,y+l/2),(x-w/2,y+l/2)],z+h/2,h,b)
def tube(c,x,y,z,r,r2,l,n=20):
    shell(c,x,[(y,r,z,r),(y-l,r2,z,r2)],0,n,0)
def fin(c,s,outline,thickness=.028,b=.005):
    loft([[(s*(x+dx),y,z) for x,y,z in outline] for dx in (-thickness/2,thickness/2)],c,b)
# Faceted pressure hull and spine
shell(1,0,[(2.83,.022,.004,.017),(1.68,.259,.025,.174),(.37,.441,.035,.249),
           (-.64,.497,.01,.242),(-1.22,.284,-.006,.174),(-1.53,.11,0,.078)],.013)
shell(2,0,[(2.78,.029,.018,.015),(1.57,.264,.09,.157),(.82,.35,.11,.196),
           (.05,.367,.127,.205),(-.88,.277,.12,.173),(-1.38,.156,.021,.11)],.013)
shell(6,0,[(2.36,.032,.12,.014),(1.29,.192,.218,.091),(.2,.301,.23,.145),(-.52,.24,.249,.12),(-1.39,.13,.135,.032)],.009)
# Gold seal and smoke canopy with titanium arch
shell(7,0,[(1.58,.033,.242,.024),(1.11,.195,.272,.13),(.63,.237,.301,.177),
           (.07,.213,.316,.12),(-.17,.122,.33,.05)],.005,16)
shell(8,0,[(1.56,.024,.265,.016),(1.06,.166,.34,.127),(.61,.209,.37,.169),
           (.31,.211,.374,.153),(.02,.184,.366,.091),(-.13,.12,.354,.035)],0,24)
for y,z,w,h in [(.125,.37,.205,.123),(.96,.354,.19,.153)]:
    for k in range(12):
        def point(i):return (w*cos(i*pi/12),y,z+h*sin(i*pi/12))
        strip(4,point(k),point(k+1),.009)
strip(0,(0,2.32,.128),(0,2.95,-.016),.008)
strip(9,(0,2.88,.002),(0,2.975,-.021),.006)
for i in range(9):
    y=-.28-i*.091
    box(4 if i%3 else 0,0,y,.364-i*.016,.284-i*.008,.065,.024)
    box(9,0,y-.019,.379-i*.016,.162-i*.006,.009,.009,0)
# Belly keel, aft service pod
shell(4,0,[(1.68,.071,-.115,.041),(.67,.185,-.182,.119),(-.86,.222,-.16,.146),(-1.43,.076,-.125,.046)])
for s in [-1,1]:
    group='Fuselage'
    x=.65*s
    strip(0,(s*.066,2.47,.085),(s*.34,.48,.251),.014)
    strip(9,(s*.212,1.39,.212),(s*.328,.53,.269),.006)
    plate(3,s,[(.073,2.53),(.265,1.46),(.453,.12),(.292,.32),(.216,1.34)],.167,.068)
    plate(2,s,[(.245,1.45),(.53,.81),(.49,-.4),(.346,.038)],.217,.068)
    plate(4,s,[(.34,.7),(.57,.42),(.471,-.27),(.34,.035)],.234,.017)
    # Cantilevered shoulder, forward canard and recessed wing planform
    plate(6,s,[(.209,1.38),(.383,1.3),(1.235,.35),(1.245,.254),(.47,.507)],-.023,.067)
    plate(0,s,[(.336,1.325),(1.235,.35),(1.147,.361),(.412,1.148)],-.006,.019)
    plate(3,s,[(.748,.812),(1.224,.342),(1.228,.275),(.832,.45)],-.002,.024)
    plate(1,s,[(.16,.88),(.544,.973),(1.843,-.34),(2.21,-1.283),(2.166,-1.428),
                (1.758,-1.232),(.9,-.909),(.28,-1.233)],.048,.156,.012)
    plate(2,s,[(.39,.773),(.588,.845),(1.792,-.36),(2.141,-1.253),
                (1.703,-.993),(.993,-.732),(.61,-.168)],.116,.072,.008,-.023)
    plate(0,s,[(.534,.956),(1.86,-.336),(2.17,-1.227),(1.74,-.38)],.046,.082)
    plate(3,s,[(.752,.594),(.858,.539),(1.779,-.383),(2.14,-1.299),
                (1.664,-.944),(1.393,-.103)],.123,.019,.002,-.023)
    plate(6,s,[(1.087,.033),(1.364,-.252),(1.584,-.896),(1.422,-.807)],.13,.025,.002,-.023)
    plate(5,s,[(1.754,-.42),(1.797,-.472),(1.982,-.997),(1.917,-.929)],.14,.018,.002,-.023)
    strip(9,(s*1.803,-.358,.072),(s*2.131,-1.225,.049),.009)
    # Identification bars and countersunk maintenance access panels
    for j in range(3):
        a=1.202+.067*j
        plate(6,s,[(a,-.436),(a+.04,-.471),(a+.088,-.65),(a+.05,-.625)],.104,.007,.001)
    for j in range(5):
        a=1.003+j*.043
        strip(1,(s*a,-.154-.059*j,.107),(s*(a+.038),-.407-.06*j,.103),.012)
    for j in range(9):
        strip(4,(s*(1.03+j*.069),-.655-j*.026,.092),(s*(1.03+j*.069),-.678-j*.026,.09),.008)
    # Blue trimmed aft control surface, pivoted independently in the game
    group='FoilR' if s>0 else 'FoilL'
    plate(4,s,[(.92,-.753),(1.64,-1.018),(1.913,-1.361),(1.614,-1.239),(1.229,-1.342),(.938,-1.095)],.048,.098,.009)
    plate(2,s,[(.985,-.813),(1.602,-1.042),(1.76,-1.25),(1.55,-1.179),(1.186,-1.198)],.079,.028)
    plate(3,s,[(1.168,-1.205),(1.616,-1.207),(1.23,-1.316)],.078,.028)
    strip(9,(s*1.265,-1.298,.056),(s*1.543,-1.235,.059),.008)
    group='Fuselage'
    # Twin ramjet housings, flush launch ports, booster lobes
    shell(1,x,[(1.153,.065,.06,.07),(.636,.227,.01,.194),(-.39,.324,.008,.302),
             (-1.16,.305,.005,.282),(-1.53,.227,0,.209)],.011,12)
    shell(2,x,[(.646,.186,.049,.141),(.262,.253,.076,.194),(-.445,.292,.08,.246),
             (-1.052,.262,.069,.218),(-1.32,.201,.052,.157)],.008,10)
    shell(6,x,[(.714,.086,.191,.044),(.319,.193,.207,.085),(-.346,.207,.226,.134),
             (-.91,.175,.192,.135),(-1.373,.096,.16,.081)],.009)
    for j in range(8):
        y=.28-j*.079
        z=.304+j*.010
        box(0,x,y,z,.24,.045,.023)
        box(1,x,y-.022,z+.01,.19,.015,.016,0)
    for j in (-1,1):
        strip(3,(x+j*.147,.51,.221),(x+j*.218,-.91,.246),.035)
        strip(9,(x+j*.16,.368,.256),(x+j*.219,-.852,.285),.009)
    for y,r,w,c in [(1.25,.066,.031,0),(1.219,.05,.202,1),(1.08,.074,.16,0),(.959,.096,.42,3)]:
        tube(c,x,y,.08,r,r,w,12)
    tube(9,x,1.262,.08,.035,.035,.013,12)
    # Cant fins in two colours; swept tips mark roll direction
    fin(1,s,[(.775,-.16,.185),(.86,-.552,.381),(1.13,-1.264,.897),
              (1.124,-1.461,.884),(.898,-1.145,.193)],.072)
    fin(3,s,[(.786,-.235,.196),(.887,-.638,.42),(1.126,-1.266,.872),
              (1.111,-1.396,.844),(.896,-.983,.23)],.085)
    fin(2,s,[(1.061,-1.05,.714),(1.138,-1.258,.911),(1.129,-1.464,.901),
              (1.066,-1.324,.735)],.089)
    strip(11,(s*1.14,-1.256,.918),(s*1.127,-1.438,.901),.012)
    strip(0,(s*.995,-.229,.081),(s*1.098,-.983,.128),.043)
    tube(0,s*2.017,-.716,.016,.021,.057,.279,10)
    tube(6,s*2.017,-.995,.016,.072,.038,.433,10)
    tube(11,s*2.017,-1.398,.016,.039,.032,.067,10)
    # Segmented ceramic exhaust petals and nested accelerator cavities
    for c,y,r1,r2,w in [(4,-1.179,.297,.264,.21),(0,-1.361,.301,.298,.065),
               (1,-1.425,.293,.242,.197),(7,-1.571,.249,.231,.073),
               (4,-1.633,.232,.225,.03),(1,-1.661,.207,.21,.021),
               (9,-1.677,.188,.18,.026),(6,-1.701,.137,.133,.026),
               (10,-1.725,.102,.083,.03)]:
        tube(c,x,y,0,r1,r2,w,32)
    for j in range(20):
        a=j*tau/20
        def fan(r,y,t):return (x+r*cos(t),y,r*sin(t))
        loft([[fan(r,y,a-u),fan(r,y,a+u),fan(r+.04,y,a+u),fan(r+.04,y,a-u)]
              for r,y,u in [(.266,-1.421,.133),(.243,-1.641,.112),(.219,-1.716,.09)]],0 if j%4 else 7,.003)
        strip(9,fan(.311,-1.465,a),fan(.277,-1.613,a),.005)
    for j in range(8):
        a=j*pi/4
        strip(10,fan(.162,-1.71,a-.12),fan(.162,-1.71,a+.12),.009)
    # Nested radial heat exchanger between wing root and drive
    for j in range(8):
        y=-.24-.089*j
        box(4,s*.395,y,.264,.166,.049,.046)
        box(11 if j%3==0 else 7,s*.395,y,.292,.129,.018,.007,0)
# Keep material slots stable on every part; two mirrored flaps remain riggable.
def makegeo(g,hi):
    result=bmesh.new()
    for (name,bevel),(v,f,colors) in parts.items():
        if g!=name:continue
        base=bpy.data.meshes.new('ribs')
        base.from_pydata(v,[],f)
        for m in mats:base.materials.append(m)
        for p,c in zip(base.polygons,colors):p.material_index=c
        bm=bmesh.new()
        bm.from_mesh(base);bm.normal_update()
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        if bevel and (hi or bevel>=.009):
            edges=[e for e in bm.edges if e.calc_face_angle(0)>.5]
            bmesh.ops.bevel(bm,geom=edges,offset=bevel*scale,segments=3 if hi else 1,affect='EDGES',clamp_overlap=True)
        bm.to_mesh(base);bm.free()
        result.from_mesh(base)
        bpy.data.meshes.remove(base)
    result.normal_update()
    bmesh.ops.recalc_face_normals(result,faces=list(result.faces))
    bmesh.ops.triangulate(result,faces=list(result.faces))
    result.normal_update()
    m=bpy.data.meshes.new(g+('_Hero' if hi else '_Flight'))
    for mat in mats:m.materials.append(mat)
    result.to_mesh(m);result.free()
    m.validate();m.update()
    layer=m.uv_layers.new(name='Armor')
    for poly in m.polygons:
        n=poly.normal
        drop=max(range(3),key=lambda i:abs(n[i]))
        a,b=[i for i in range(3) if i!=drop]
        for k in poly.loop_indices:
            p=m.vertices[m.loops[k].vertex_index].co
            layer.data[k].uv=(p[a]*.185,p[b]*.185)
        if poly.material_index==8:poly.use_smooth=True
    return m
groups=['Fuselage','FoilR','FoilL']
# Compact indexed stream is generated directly from flight geometry.
record=struct.Struct('<hhhbbbBhh')
runs={}
for j,g in enumerate(groups):
    mesh=makegeo(g,False)
    for f in mesh.polygons:
        c=f.material_index
        bucket=0 if c<8 else 2 if c==8 else 1
        rows,indices=runs.setdefault((j,bucket),({},[]))
        for li in f.loop_indices:
            v=mesh.vertices[mesh.loops[li].vertex_index]
            p=v.co;n=v.normal if c==8 else f.normal
            uv=mesh.uv_layers.active.data[li].uv
            vals=(p.x,p.z,-p.y);dirs=(n.x,n.z,-n.y)
            data=record.pack(*(round(q*1000) for q in vals),*(round(q*127) for q in dirs),c,*(round(q*4096) for q in uv))
            indices.append(rows.setdefault(data,len(rows)))
    bpy.data.meshes.remove(mesh)
with open(root/'art/vector18.bin','wb') as out:
    out.write(struct.pack('<4sBBH',b'VE18',len(mats),len(runs),0))
    for _,color,_,_ in paint:out.write(struct.pack('<I',color))
    for (j,b),(rows,idx) in sorted(runs.items()):
        assert len(rows)<65536
        out.write(struct.pack('<BBHI',j,b,len(rows),len(idx)))
        out.write(b''.join(rows))
        out.write(struct.pack('<%dH'%len(idx),*idx))
print('FLIGHT',sum(len(x[1])//3 for x in runs.values()),len(runs))
for g in groups:
    mesh=makegeo(g,True)
    ob=bpy.data.objects.new(g,mesh)
    sc.collection.objects.link(ob)
    if g!='Fuselage':
        pos=Vector((1.24 if g=='FoilR' else -1.24,-.89,0))*scale
        for v in mesh.vertices:v.co-=pos
        ob.location=pos
    print(g,len(mesh.polygons))
sc.world=bpy.data.worlds.new('High orbit')
sc.world.use_nodes=True
nodes=sc.world.node_tree.nodes
env=nodes.new('ShaderNodeTexEnvironment')
env.image=bpy.data.images.load(str(root/'art/orbit.hdr'))
sc.world.node_tree.links.new(env.outputs[0],nodes.get('Background').inputs[0])
nodes.get('Background').inputs[1].default_value=.45
def look(o,t=(0,1.2,0)):
    o.rotation_euler=(Vector(t)-o.location).to_track_quat('-Z','Y').to_euler()
for point,strength,col in [((-9,8,17),4.5,(.82,.91,1)),((13,-9,5),5,(1,.67,.38)),((-3,-7,-4),3,(.12,.41,1))]:
    bpy.ops.object.light_add(type='SUN',location=point)
    ob=bpy.context.object
    ob.data.energy=strength;ob.data.color=col;ob.data.angle=.15
    look(ob)
bpy.ops.object.camera_add(location=(18,38,26))
sc.camera=bpy.context.object;sc.camera.data.lens=57
look(sc.camera)
sc.view_settings.view_transform='AgX'
sc.view_settings.look='AgX - Medium High Contrast'
sc.render.engine='CYCLES';sc.cycles.samples=8;sc.cycles.use_denoising=True
sc.render.resolution_x=1440;sc.render.resolution_y=960;sc.render.resolution_percentage=100
sc.render.film_transparent=True
sc.render.filepath='//Vector18.png'
bpy.ops.file.pack_all()
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'forge/Vector18.blend'),compress=True)
dest=root/'unreal/SourceAssets/Vector18.fbx'
assert 'FINISHED' in bpy.ops.export_scene.fbx(filepath=str(dest),object_types={'MESH'},apply_unit_scale=True,axis_forward='-Y',axis_up='Z',add_leaf_bones=False,bake_anim=False)
if '--render' in sys.argv:
    for name,pos in [('head',(18,38,26)),('tail',(14,-43,23))]:
        sc.camera.location=pos;look(sc.camera)
        sc.render.filepath=str(root/('build/vector-'+name+'.png'))
        bpy.ops.render.render(write_still=True)
