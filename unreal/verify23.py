"""Offline manifest/animation checks. --capture spawns only the local Linux editor."""
from pathlib import Path
from hashlib import sha256
import math,os,sys,struct,subprocess,time,tempfile
root=Path(__file__).resolve().parent
src=root/'Content'/'Python'
sys.path.insert(0,str(src))
import choreo23 as shot

assert len(shot.PROOFS)==len(set(shot.PROOFS))==14
assert set(shot.CUTS).issubset(shot.PROOFS)
assert all(i in range(shot.COUNT) for i in shot.PROOFS)
for name in ('cinema18','lantern23','choreo23'):
    p=src/(name+'.py')
    compile(p.read_text(),str(p),'exec')
for name in shot.PARTS:
    path=root/'DockAssets'/(name+'.fbx')
    assert path.read_bytes().startswith(b'Kaydara FBX Binary')
    print(name,sha256(path.read_bytes()).hexdigest()[:10])
assert (root/'Content'/'Orbital18'/'Approach.umap').is_file()
for slot in ('V18_Indigo','V18_Pearl','V18_Heat','V18_Basalt','V18_Ion','V18_Beacon','V18_Steel','Arc_ffeb96'):
    assert (root/'Content'/'Orbital18'/'Paint'/('MI_'+slot+'.uasset')).is_file()
assert shot.COUNT==shot.FPS*7
for mode,samples,count in [(True,1,14),(False,1,168),(False,3,498)]:
    plan=shot.schedule(mode,samples)
    assert len(set(row[2] for row in plan))==len(plan)==count
    assert all(b[1]>a[1] for a,b in zip(plan,plan[1:]))
    for frame,instant,name,reset in plan:
        assert reset==(mode or frame in shot.CUTS)
        assert sum(frame>=cut for cut in shot.CUTS)==sum(instant>=cut for cut in shot.CUTS)
        assert all(math.isfinite(v) for v in shot.position(instant)['eye'])
assert max(shot.position(i)['drive'] for i in range(140,168))>1.45
assert shot.position(137)['drive']>2*shot.position(62)['drive']
assert shot.position(167)['drive']<shot.position(137)['drive']
for slot in shot.SURFACES:
    assert all(0<=v<=1 for v in shot.rgb(slot))
    assert (root/'Content'/'Orbital18'/'Paint'/('MI_'+slot+'.uasset')).is_file()
for key in ['HighOrbit.png','Armor_Masks.png','Armor_N.png']:
    buf=(root/'DockAssets'/key).read_bytes()
    size,end=shot.png_info(buf+b'padding')
    assert end==len(buf) and min(size)>0
    broken=bytearray(buf)
    broken[len(buf)//2]^=1
    for bad in [broken,buf[:-1],b'']:
        try:shot.png_info(bad)
        except ValueError:pass
        else:raise AssertionError('Bad checksum or truncated frame was accepted')
print('PASS sample plan 14/168/498, camera resets, boost, PNG integrity')
last=None
for i in range(shot.COUNT):
    f=shot.position(i)
    assert math.dist(f['eye'],f['focus'])>1500
    assert 40<f['fov']<105
    if last:
        assert last['door']<=f['door'] and all(x<=y for x,y in zip(last['lights'],f['lights']))
        if i not in shot.CUTS:assert math.dist(last['eye'],f['eye'])<1400
        assert f['ship'][1]<last['ship'][1]
    for p in [f['eye'],f['ship']]:
        if abs(p[1])<3100:assert math.hypot(p[0],p[2])<5400 and f['door']>.85
    for j in range(12):
        loc,power=shot.spill(f,j)
        assert 0<=power<=1
        assert abs(math.hypot(loc[0],loc[2])-13860)<.001
        assert abs(loc[1]-(3.555*600-1320*f['door'])-817)<.001
    for tag in shot.PARTS:
        poses=[shot.pose(tag,n,f) for n in range(12)]
        assert abs(sum(math.sin(math.radians(angle)) for _,angle in poses))<1e-5
        assert abs(sum(pos[0] for pos,_ in poses))<1e-5
        for j in range(1,12):assert abs(poses[j][1]-poses[j-1][1]-30)<1e-6
    last=f
assert all(v==1 for v in f['lights'])
print('PASS offline only: geometry manifest, 168 positions, camera and gate clearance')
if '--capture' in sys.argv:
    out=root/'Saved';out.mkdir(exist_ok=True)
    begin=time.time()
    take='probe-'+str(time.time_ns())
    with tempfile.NamedTemporaryFile(dir=out,prefix='Proof23-',suffix='.log',delete=False) as log:
        print(log.name,flush=True)
        subprocess.run(['bash','flight.sh','lantern23'],cwd=root,stdout=log,stderr=subprocess.STDOUT,
                       env={**os.environ,'SA_PROOF':'1','SA_TAKE':take,'SA_SAMPLES':'1'},check=True)
    status=Path(log.name).read_text(errors='replace')
    assert 'LANTERN23 CINEMA_OK '+str(len(shot.PROOFS)) in status
    checks=set()
    for i in shot.PROOFS:
        pic=out/'Lantern23'/take/('proof%04d.png'%i)
        data=pic.read_bytes()
        assert pic.stat().st_mtime>=int(begin)
        assert shot.png_info(data)==((1920,1080),len(data))
        assert struct.unpack('>II',data[16:24])==(1920,1080)
        checks.add(sha256(data).digest())
    assert len(checks)==len(shot.PROOFS)
    print('PASS UE capture',len(checks))
