"""Frame-accurate, picture-only offline assembly guide for the trailer editor."""
from pathlib import Path
import csv
root=Path('docs')
shots=[
 ('FOLD04',0,8,'第四关战役','150.51–158.51','保留两次爆心，前景向前'),
 ('BAY',8,11,'机库','灯带扫过座舱','首四帧冻结上镜碎片，可作叠化层'),
 ('GUN01',11,17,'目击 01','0–6','保留摇镜，6 秒后对白可延续'),
 ('ENTRY03',17,24,'第三关战役','249.3–256.3','右移贴门'),
 ('EXIT04',24,30,'第四关战役','113–119','穿门后正常星空一秒'),
 ('MOON03',30,38,'目击 03','0–8','局部回卷，全片正放'),
 ('VECTOR',38,41,'VECTOR','僚机平射与炸弹','带 HUD'),
 ('AEGIS',41,44,'AEGIS','破盾与回盾清弹','带 HUD'),
 ('PHANTOM',44,47,'PHANTOM','完美闪避与影群','保留预警'),
 ('GUARD04',47,53,'目击 04','0.65–6.65','灯语和断舰'),
 ('WINGS',53,57,'回响突入','五机同框','最后两帧可叠黑'),
 ('TITLE',57,60,'片名','3 秒字卡','最后十二帧黑场')]
def tc(frame):
 return f'{frame//216000:02}:{frame//3600%60:02}:{frame//60%60:02}:{frame%60:02}'
cur=0
with (root/'TRAILER43-cuts.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f)
 w.writerow(['素材代号','入帧','出帧不含','时长帧','入点 60p','出点 60p','素材位置','游戏秒或事件','剪辑提示'])
 for reel,a,b,where,src,note in shots:
  assert a*60==cur and b>a
  w.writerow([reel,cur,b*60,(b-a)*60,tc(cur),tc(b*60),where,src,note])
  cur=b*60
assert cur==3600
with (root/'TRAILER43-markers.csv').open('w',encoding='utf-8-sig',newline='') as f:
 w=csv.writer(f)
 w.writerow(['从 0 起算帧号','60 fps 非丢帧时间码','画面或声音'])
 for at,label in [(1,'第一击'),(2.52,'碎片回流'),(4.57,'恢复开火'),(7,'第二击'),(14.17,'贯穿龙骨'),(17.9,'入口受袭'),(20.9,'门架折断'),(22.7,'突入'),(24.2,'出口中弹'),(27.2,'出口内折'),(29,'回到正常空间'),(33.17,'双星相撞'),(35.05,'双星逆行'),(38,'VECTOR'),(41,'AEGIS'),(44,'PHANTOM'),(49.52,'护航舰挡炮'),(53,'五机合击'),(57,'片名'),(59.8,'黑场')]:
  n=round(at*60)
  assert 0<=n<cur
  w.writerow([n,tc(n),label])
