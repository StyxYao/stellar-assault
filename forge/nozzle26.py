"""Blender -b --factory-startup -P forge/nozzle26.py
Produce one shared 60-degree engine sector, high and middle detail presets.
The Blender master uses metres and a local +Z exhaust axis like the web mesh.
"""
import bpy, bmesh, math, struct
from pathlib import Path
from math import pi, sin, cos, tau

root = Path(__file__).resolve().parents[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
palette = [
    ('SiC liner', 0x162132, .48, .44),
    ('Nickel', 0x90a0b7, .85, .28),
    ('Iridium', 0xd8e7f5, .8, .18),
    ('Refractory', 0x455975, .51, .38),
    ('Heat stain', 0x704836, .74, .32),
    ('Copper', 0xf09239, .69, .25),
    ('Airframe livery', 0x147bce, .4, .31),
    ('Phosphor', 0xe1fcff, .0, .4),
    ('Chamber', 0x557b9e, .0, .5)
]
mats = []
for i, (label, rgb, metal, rough) in enumerate(palette):
    m = bpy.data.materials.new(label)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    col = tuple(((rgb >> j & 255) / 255)**2.2 for j in [16,8,0]) + (1.,)
    bsdf.inputs['Base Color'].default_value = m.diffuse_color = col
    bsdf.inputs['Metallic'].default_value = metal
    bsdf.inputs['Roughness'].default_value = rough
    if i >= 7:
        bsdf.inputs['Emission Color'].default_value = (.1, .85, 1, 1)
        bsdf.inputs['Emission Strength'].default_value = (4.8, 1.3)[i-7]
    mats.append(m)

def node(a, r, z):
    vs.append((5*r*cos(a), 5*r*sin(a), 5*z))
    return len(vs)-1

def face(i, *v):
    faces.append(v)
    indices.append(i)

def panel(i, angle, strips, steps=2):
    # strips: axial position, radius, thickness, angular half-width, cant
    last = None
    for z, r, h, width, cant in strips:
        a = angle + cant
        new = [[node(a+width*(2*j/steps-1), radius, z) for j in range(steps+1)]
               for radius in (r-h, r)]
        if last is None:
            first = new
        else:
            for j in range(steps):
                for k in [0,1]:
                    face(i, last[k][j], last[k][j+1], new[k][j+1], new[k][j])
            for j in [0,-1]:
                face(i,last[0][j],new[0][j],new[1][j],last[1][j])
        last = new
    for end in (first, last):
        for j in range(steps):
            face(i, end[0][j], end[0][j+1], end[1][j+1], end[1][j])

def band(i, z0, z1, r0, r1, depth, half=pi/6, angle=0, cant=0, steps=6):
    panel(i, angle, [(z0,r0,depth,half,0), (z1,r1,depth,half,cant)], steps)

def parts(k, high):
    # Load-bearing sleeve, paired ceramic tiles with an inset conductive rail.
    if k==0:
        band(0,-.372,-.043,.314,.297,.046)
        band(1,-.325,-.285,.342,.355,.027)
        band(2,-.279,-.265,.354,.353,.041)
        band(4,-.259,-.201,.338,.337,.033)
        band(3,-.209,-.057,.351,.32,.038)
        band(2,-.073,-.046,.333,.326,.024)
        for j in [-1,1]:
            a = j*pi/12
            panel(6 if j>0 else 1,a,[(-.267,.371,.036,.124,-.071),
                        (-.229,.375,.042,.228,-.015),(-.15,.365,.034,.236,.018),
                        (-.074,.342,.039,.171,.044)],3)
            # Offset V-shaped engraved stripes and the tip of the retaining tongue.
            panel(0,a,[(-.223,.376,.012,.101,-.061),(-.180,.372,.012,.083,-.025),
                        (-.094,.351,.014,.025,.03)])
            band(5,-.116,-.092,.356,.349,.018,.116,a+.038,steps=2)
            if high:
                for n in range(3):
                    z = -.223 + n*.024
                    r = .38 - n*.0037
                    band(2,z,z+.009,r,r-.001,.014,.065,a+.074+.011*n,.023,1)
                band(0,-.281,-.056,.349,.333,.016,.022,a+.253,steps=1)
        # Sliding cam ring, double inner gasket, built-in throat.
        band(0,-.11,.068,.298,.225,.042)
        band(4,.066,.074,.226,.224,.04)
        band(2,.065,.082,.216,.207,.016)
        band(0,-.005,.081,.186,.169,.048)
        if high:
            band(5,.068,.078,.181,.177,.009)
            for j in range(3):
                band(1,-.019,.044,.185,.175,.013,.041,(j-1)*pi/9,.087,1)
    elif k==1:
        # Telescoping iris. Blades alternate to nest in the gap between outer tiles.
        for j in [-1,1]:
            a = j*pi/12
            panel(3 if j>0 else 1,a,[(-.119,.315,.032,.201,-.067),(-.026,.319,.036,.248,-.012),
                     (.082,.276,.039,.186,.047),(.139,.249,.035,.096,.094)],3)
            panel(0,a,[(-.03,.321,.021,.158,-.021),(.071,.286,.016,.097,.033),
                      (.116,.264,.016,.046,.079)])
            panel(2,a,[(.082,.28,.042,.182,.047),(.101,.269,.038,.149,.067)])
            if high:
                band(4,-.045,.084,.325,.255,.017,.032,a+.23,.038,1)
                band(5,-.039,.027,.326,.296,.015,.032,a+.209,.016,1)
                band(1,-.042,.079,.328,.281,.013,.027,a-.176,.111,1)
    else:
        # A recessed rotating secondary glow and checker marks, no solid hot disc.
        band(8,.036,.083,.201,.199,.036)
        band(7,.079,.087,.191,.183,.019)
        band(7,-.255,-.235,.35,.35,.032,.088,-.502,steps=2)
        for j in [-1,1]:
            a = j*pi/12
            band(7,-.018,.053,.317,.29,.013,.033,a+.002,.026,1)
            band(7,.075,.09,.215,.204,.013,.092,a+.02,steps=2)
            if high:
                for n in [-1,1]:
                    band(7,-.307,-.291,.352,.358,.015,.04,a+.095*n,steps=1)
    # Winding is resolved per closed shell, including the dark throat.
    me = bpy.data.meshes.new(['Jacket','Iris','Reactor'][k])
    me.from_pydata(vs, [], faces)
    me.update()
    assert not me.validate()
    for m in mats: me.materials.append(m)
    for p,i in zip(me.polygons,indices): p.material_index=i
    bm = bmesh.new()
    bm.from_mesh(me)
    assert all(e.is_manifold for e in bm.edges)
    bmesh.ops.recalc_face_normals(bm, faces=list(bm.faces))
    bm.to_mesh(me)
    bm.free()
    return me

def bake(me, f):
    # Indexed flat normals avoid soft corners on heat shielding.
    me.calc_loop_triangles()
    data = {}
    ids = []
    for t in me.loop_triangles:
        assert t.area>1.e-10
        for v in t.vertices:
            key = struct.pack('<hhhbbbB',*(round(c*6000) for c in me.vertices[v].co),
                             *(round(127*c) for c in t.normal),t.material_index)
            ids.append(data.setdefault(key,len(data)))
    print(me.name, len(data),'vertices,',len(ids)//3,'faces per sector')
    f.write(struct.pack('<HH',len(data),len(ids)))
    f.write(b''.join(data))
    f.write(struct.pack('<'+'H'*len(ids),*ids))

with (root/'art/nozzle26.bin').open('wb') as f:
    f.write(b'NZ26')
    for high in (False, True):
        for k in range(3):
            vs,faces,indices=[],[],[]
            me = parts(k, high)
            bake(me, f)
            if not high:
                bpy.data.meshes.remove(me)
                continue
            for side in (-1,1):
                for j in range(6):
                    obj = bpy.data.objects.new(me.name + (' L' if side<0 else ' R'),me)
                    sc.collection.objects.link(obj)
                    obj.location.x = side * 3.25
                    obj.rotation_euler.z = j*tau/6
                    if k!=2:
                        bevel = obj.modifiers.new('Cut edge glints','BEVEL')
                        bevel.width = .007
                        bevel.segments = 3
                        bevel.limit_method = 'ANGLE'
                        bevel.angle_limit = .58
                        bevel.harden_normals = True
                        obj.modifiers.new('Planar highlights','WEIGHTED_NORMAL')
sc.world=bpy.data.worlds.new('Hangar')
sc.world.color=(.012,.022,.045)
def point(o):
    o.rotation_euler=(-o.location).to_track_quat('-Z','Y').to_euler()
for loc,col,power in [((3,6,5),(1,.85,.71),1200),((-4,3,2),(.28,.62,1.),950),((-3,-5,-3),(.32,.5,.9),850)]:
    bpy.ops.object.light_add(type='AREA', location=loc)
    o=bpy.context.object
    o.data.energy=power
    o.data.color=col
    o.data.shape='RECTANGLE'
    o.data.size=3.
    o.data.size_y=6
    point(o)
bpy.ops.object.camera_add(location=(4,-10,14))
sc.camera=bpy.context.object
point(sc.camera)
sc.camera.data.lens=52
sc.render.engine='CYCLES'
sc.cycles.samples=12
sc.render.resolution_x=1280
sc.render.resolution_y=720
sc.render.filepath='//Nozzle26.png'
bpy.context.preferences.filepaths.save_version=0
bpy.ops.wm.save_as_mainfile(filepath=str(root/'forge/Nozzle26.blend'),compress=True)
deps=bpy.context.evaluated_depsgraph_get()
print("MASTER TRIS",sum(len(o.evaluated_get(deps).data.loop_triangles) for o in sc.objects if o.type=='MESH'))
