"""Offline preflight only. Blender's round trip checks topology separately."""
from pathlib import Path
import ast
root=Path(__file__).resolve().parent
def palette31():
    script=root/'Content/Python/pulse31.py'
    tree=ast.parse(script.read_text())
    compile(tree,str(script),'exec')
    return next(ast.literal_eval(v.value) for v in tree.body if isinstance(v,ast.Assign)
        and getattr(v.targets[0],'id',None)=='palette')
if __name__=='__main__':
    data=(root/'DockAssets/Pulse31.fbx').read_bytes()
    assert data.startswith(b'Kaydara FBX Binary')
    palette=palette31()
    assert len(palette)==8
    for name,(parent,color,metal,rough,glow) in palette.items():
        assert name.encode()+b'\x00\x01Material' in data,name
        assert (root/'Content/Lantern23'/('MI_Gate_V18_'+parent+'.uasset')).stat().st_size>500
        assert all(0<=k<=1 for k in (*color,metal,rough)) and 0<=glow<5
    print('PASS Pulse31 FBX, eight slots and UE material parents')
