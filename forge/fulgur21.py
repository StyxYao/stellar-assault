"""Fulgurite reef. Faceted quartz, inclusions and stepped growth terraces."""
import bpy, math, random
from mathutils import Vector, Euler
from pathlib import Path
root=Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
rng=random.Random(487)
R=rng.uniform
verts=[]; faces=[]; ids=[]
colors={'Alloy_192938':0x192938,'Alloy_523996':0x523996,'V18_Glass':0x2670ab,'Alloy_307fc5':0x307fc5,'Arc_38bfff':0x38bfff,'Arc_bd4eff':0xbd4eff,'Arc_d8ffff':0xd8ffff}
def point(v):verts.append(v);return len(verts)-1
def face(indices,i):faces.append(indices);ids.append(i)
def prism(o,rot,h,r,detail):
    def wp(x,y,z):return o+rot@Vector((x,y,z))
    angles=[j*math.tau/6+R(-.09,.09) for j in range(6)]
    ring=[(math.cos(a)*r,math.sin(a)*r) for a in angles]
    skew=[R(-.08,.05) for a in angles]
    rows=[]
    # Bevel and several very fine crystal cleavage planes.
    for z,k in [(0,.86),(.14,1),(.75,.91),(.765,.885),(.792,.89),(.99,.05)]:
        rows.append([point(wp(x*k,y*k,h*(z+skew[j]*k*z))) for j,(x,y) in enumerate(ring)])
    face(rows[0][::-1],0);face(rows[-1],4)
    for j,(x,y) in enumerate(ring):
        j2=(j+1)%6
        hue=rng.choice([0,0,1,2,2,2,3])
        for i,(a,b) in enumerate(zip(rows,rows[1:])):
            face([a[j],a[j2],b[j2],b[j]],(0,hue,4 if j%3==1 else 1,2,rng.choice([1,2,3]))[i])
        if detail:
            for k in range(14):
                z=R(.17,.69)
                v=R(.04,.85); width=R(.006,.035)
                end=min(.747,z+R(.006,.24))
                def inset(t,s):
                    amp=1.003-.09*(s-.14)/.61
                    return point(wp(amp*(x+(ring[j2][0]-x)*t),amp*(y+(ring[j2][1]-y)*t),h*s))
                face([inset(v,z),inset(v+width,z),inset(v+width,end),inset(v,end)],rng.choice([1,2,3,4,5,6]))
prism(Vector((0,0,-6)),Euler((0,0,.5)).to_matrix(),12,1.43,True)
for j in range(106):
    a=R(0,math.tau); d=R(.15,2.15); h=R(2,9)*(1.22-.25*d)
    prism(Vector((math.cos(a)*d,math.sin(a)*d,R(-6,-4.2))),Euler((0,d*R(.08,.34),a)).to_matrix(),h,h*R(.045,.135),j%3==0)
m=bpy.data.meshes.new('Reef21')
m.from_pydata(verts,[],faces)
m.update()
assert not m.validate()
for key,rgb in colors.items():
    mat=bpy.data.materials.new(key)
    mat.diffuse_color=tuple(((rgb>>shift&255)/255)**2.2 for shift in (16,8,0))+(1.,)
    mat.roughness=.21; mat.metallic=.59
    m.materials.append(mat)
for f,i in zip(m.polygons,ids):f.material_index=i
obj=bpy.data.objects.new('Reef21',m)
bpy.context.scene.collection.objects.link(obj)
m.calc_loop_triangles()
print('REEF21',len(m.loop_triangles))
bpy.ops.export_scene.fbx(filepath=str(root/'unreal/DockAssets/Reef21.fbx'),object_types={'MESH'},axis_forward='-Y',axis_up='Z',bake_anim=False)
bpy.ops.wm.save_as_mainfile(filepath=str(root/'forge/Reef21.blend'),compress=True)
