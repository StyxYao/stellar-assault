"""blender -b --factory-startup --python-exit-code 1 -P forge/station17.py
Use -- --export-only with an edited blend loaded to re-bake just the game file.
Local units correspond to 100 m, stored as real metres in Blender (Z up).
"""
import bpy, bmesh, struct, sys
from math import sin, cos, tau, pi
from mathutils import Vector
from pathlib import Path

root = Path(__file__).resolve().parents[1]
palette = [
    ("Ceramic", 0xd6e5e8), ("Gunmetal", 0x516579), ("Composite", 0x151e2e),
    ("Titanium", 0x879bb3), ("Heat paint", 0xc34a27), ("Marrow", 0x842436),
    ("Emergency", 0xff2a12), ("Arc", 0xffab46), ("Window", 0x9cdeff)
]
materials = []
parts = {}

def make_materials():
    for i, (name, code) in enumerate(palette):
        rgb = tuple(((code >> shift & 255)/255)**2.2 for shift in (16,8,0)) + (1,)
        m = bpy.data.materials.new(name)
        m.diffuse_color = rgb
        m.use_nodes = True
        bs = m.node_tree.nodes.get("Principled BSDF").inputs
        bs["Base Color"].default_value = rgb
        bs["Metallic"].default_value = .64 if i in (1,3) else .22
        bs["Roughness"].default_value = .38
        if i>=6:
            bs["Emission Color"].default_value = rgb
            bs["Emission Strength"].default_value = 3
        m["station_palette"] = i
        materials.append(m)

def loft(name, sections, color):
    verts, faces, colors = parts.setdefault(name,([],[],[]))
    start, width = len(verts), len(sections[0])
    for j, row in enumerate(sections):
        verts.extend((100*x,-100*z,100*y) for x,y,z in row)
        if j:
            for k in range(width):
                a = start+(j-1)*width+k
                b = start+(j-1)*width+(k+1)%width
                faces.append((a,b,b+width,a+width))
                colors.append(color[k%len(color)] if isinstance(color,list) else color)
    faces.extend([tuple(range(start,start+width)),tuple(range(len(verts)-width,len(verts)))])
    colors.extend([color if isinstance(color,int) else color[0]]*2)

def beam(name, path, color, sides=5):
    sections=[]
    for j, (x,y,z,r) in enumerate(path):
        u=Vector(path[max(0,j-1)][:3])
        v=Vector(path[min(len(path)-1,j+1)][:3])
        tangent=(v-u).normalized()
        axis=tangent.cross(Vector((0,0,1))).normalized()
        if axis.length < .1: axis=Vector((1,0,0))
        normal=tangent.cross(axis)
        sections.append([Vector((x,y,z))+r*(axis*cos(tau*k/sides)+normal*sin(tau*k/sides)) for k in range(sides)])
    loft(name,sections,color)

def deck(name, y, radius, depth, angle, length, color):
    def ring(a):
        return [((radius+r)*cos(a),y+h+.13*radius*sin(a), (radius+r)*sin(a))
                for r,h in [(-.14,-depth),(.12,-depth),(.23,-.55*depth),(.23,depth),(-.14,depth)]]
    loft(name,[ring(angle),ring(angle+length)],[2,1,color,3,1])

def station():
    beam("Axial elevator",[(0,-8,0,.07),(0,-4,0,.51),(0,0,0,1),(0,4,0,.55),(0,8.35,0,.05)], [1,2,3],12)
    for tag,y,r,n in [("North lock",5.21,1.18,16),("Dockyard",2.78,2.83,26),("South lock",-4.19,1.79,18)]:
        for j in range(n):
            a=tau*j/n
            if tag=="Dockyard" and j in (2,3,6,7,8,20): continue
            deck(tag,y,r,.159,a,tau*.953/n,0 if j%5 else 4)
            q=r+.238
            p=lambda t:(q*cos(t),y+.13*r*sin(t),q*sin(t),.039)
            beam(tag+" beacons",[p(a+.035),p(a+tau*.73/n)],8 if j%4 else 7,4)

    for side in (-1,1):
        tag="Port" if side<0 else "Starboard"
        def strut(path,c,n=5,suffix=" pylons"):
            beam(tag+suffix,[(side*x,y,z,r) for x,y,z,r in path],c,n)
        # Original pressure trusses and gimballed heat radiators.
        strut([(.4,5.2,0,.29),(1.38,4.18,.09,.24),(2.69,2.79,0,.33),(3.49,1,.17,.13)], [1,3,0])
        strut([(.37,-5.8,0,.14),(1.65,-4.13,.15,.25),(2.12,-2,.04,.18),(2.79,.86,.32,.08)], [1,3,0])
        for j in range(3):
            x=1.94+j*.63
            top=6.61-.36*j + (.45 if side>0 else -.23)
            if j==2 and side<0: top=4.15
            base=2.9-.22*j
            strut([(x,base,-.05,.12),(x,top,-.2,.072),(x,top+.58,-.2,.012)],0)
            for k in range(4):
                y=base+(top-base)*k/4
                h=(top-base)*.21
                if k==3 and side<0 and j==1: continue
                def row(t):
                    return [(side*(x+u),t,-.14+v+.66*u) for u,v in [(-.24,-.07),(.24,-.07),(.24,.07),(-.24,.07)]]
                loft(tag+" thermal panels",[row(y),row(y+h)],[2,3,1 if (k+j)%3 else 3,0])
                strut([(x+.196,y,.096,.018),(x+.196,y+h,.096,.018)],8 if j!=1 else 7,4," thermal rails")
            strut([(x,top+.52,-.2,.042),(x,top+.62,-.2,.041)],6,4)
            x=.58+j*.57
            strut([(x,-3.49,.8,.074),(x,-4.78,.63,.194),(x*.9,-6.17+.34*j,.45,.1),(x*.79,-7.68+.61*j,.31,.018)],[0,1,3])
            strut([(x,-4.46,.86,.037),(x*.9,-6.1+.34*j,.61,.022)],7,4)
        # Infected tendons run against the manufactured panel grid.
        for j in range(3):
            delta=.24*j
            path=[(.29,1.74,1.67,.13),(1.46,2.11+delta,1.67,.24),(2.25,3.16+delta,1.28,.18),
                  (3.31,3.79+delta,.56,.11),(3.83+.23*j,5.22+delta,.42,.06),
                  (3.42+delta,6.51+.32*j,-.16,.012)]
            if side<0: path=[(x,-y+.28,z,r) for x,y,z,r in path]
            strut(path,[2,5,5,4,5],6," growth")
            strut([(x,y,z+r,r*.28) for x,y,z,r in path],6,4," nerves")
            x=1.28+.44*j
            strut([(x,-.25,1.6,.062),(x+.12,-1.91,1.64,.1),(x+.27,-3.34,1.84,.062),
                   (x+.07,-4.67+j*.46,1.49,.019)],5,5," growth")
        for j in range(5):
            x=.19+.19*j
            t=7.99-.26*j
            strut([(x,4.91,.32,.116),(x,t,.46,.056),(x,t+.38,.46,.014)],0,5," spires")
            strut([(x,t-.51,.56,.024),(x,t,.56,.025)],7 if j%2 else 8,4," spires")

def assemble():
    scene=bpy.context.scene
    scene.unit_settings.system="METRIC"
    for name,(verts,faces,colors) in parts.items():
        mesh=bpy.data.meshes.new(name)
        mesh.from_pydata(verts,[],faces)
        for material in materials: mesh.materials.append(material)
        for p,c in zip(mesh.polygons,colors): p.material_index=c
        bm=bmesh.new()
        bm.from_mesh(mesh)
        bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
        bm.to_mesh(mesh)
        bm.free()
        ob=bpy.data.objects.new(name,mesh)
        scene.collection.objects.link(ob)
    for area in bpy.context.screen.areas:
        if area.type=="VIEW_3D":
            space=area.spaces.active
            space.clip_end=30000
            space.region_3d.view_distance=2650
            space.shading.color_type="MATERIAL"

def bake():
    vertices,faces=[],[]
    for ob in bpy.context.scene.objects:
        if ob.type!="MESH": continue
        mesh=ob.data
        offset=len(vertices)
        for v in mesh.vertices:
            x,y,z=ob.matrix_world@v.co
            vertices.append(tuple(round(k*10) for k in (x,z,-y)))
        mesh.calc_loop_triangles()
        for t in mesh.loop_triangles:
            faces.append((*[offset+i for i in t.vertices],mesh.materials[t.material_index]["station_palette"]))
    with open(root/"art/station17.bin","wb") as f:
        f.write(struct.pack("<4sHH",b"STA1",len(vertices),len(faces)))
        for p in vertices: f.write(struct.pack("<hhh",*p))
        for p in faces: f.write(struct.pack("<HHHB",*p))
    print("Station payload",len(vertices),len(faces))

if "--export-only" not in sys.argv:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.preferences.filepaths.save_version=0
    make_materials()
    station()
    assemble()
    bpy.ops.wm.save_as_mainfile(filepath=str(root/"forge/Station17.blend"),compress=True)
bake()
