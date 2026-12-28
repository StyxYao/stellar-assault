"""Preflight shot paths, rig extraction, imported FBX slot names and materials offline."""
from pathlib import Path
import sys,math,ast
root=Path(__file__).resolve().parent
here=root/'Content'/'Python'
sys.path.insert(0,str(here))
import strike30 as path
for n in range(96):
    eye,target,roll,fov=path.course(n)
    assert 35<fov<75 and math.dist(eye,target)>.18
    if n not in [0,38]:
        assert math.dist(path.course(n-1)[0],eye)<.06
    towers=list(path.towers())
    for row in range(3):
        assert 0<=path.charge(n,row)<1.01
        curve=[path.lightning(n,row,k) for k in range(33)]
        assert math.dist(curve[0],towers[2*row][0])<1e-6
        assert math.dist(curve[-1],towers[2*row+1][0])<1e-6
        assert min(math.dist(a,b) for a,b in zip(curve,curve[1:]))>.01
        assert min(math.dist(eye,p) for p in curve)>.17
        for twig in range(6):
            knots=[path.leader(n,row,twig,k) for k in range(8)]
            assert knots[0]==curve[6+4*twig]
            assert 0<=path.voltage(n,row,twig)<=1.01
            assert min(math.dist(a,b) for a,b in zip(knots,knots[1:]))>1e-6
            assert min(math.dist(eye,v) for v in knots)>.15
tree=ast.parse((here/'strata30.py').read_text())
palette=next(ast.literal_eval(x.value) for x in tree.body if isinstance(x,ast.Assign) and getattr(x.targets[0],'id','')=='palette')
fbx=(root/'DockAssets'/'Strata30.fbx').read_bytes()
assert len(palette)==8
for key,(parent,*_) in palette.items():
    assert key.encode() in fbx
    assert (root/'Content'/'Lantern23'/('MI_Gate_V18_'+parent+'.uasset')).exists()
for key in ('common','rig_code','arrival','ark'):
    assert any(isinstance(n,ast.Name) and n.id==key for n in ast.walk(tree))
# Expand and syntax-check only the shared script segments selected in the capture.
namespace=dict(here=here)
for node in tree.body:
    if isinstance(node,ast.Assign) and getattr(node.targets[0],'id','') in ('common','rig_code','arrival','ark'):
        exec(compile(ast.Module(body=[node],type_ignores=[]),'rig source','exec'),namespace)
    if isinstance(node,ast.Expr) and isinstance(node.value,ast.Call) and getattr(node.value.func,'id','')=='exec':
        code=eval(compile(ast.Expression(node.value.args[0]),'rig selection','eval'),namespace)
        print(code.co_filename,len(code.co_code),code.co_names[:4]);assert code.co_names
print('96 camera samples, 288 arcs, 1728 branches, 8 material parents, syntax and rig selection passed. UE editor render pending.')
