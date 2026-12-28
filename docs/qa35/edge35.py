from collections import defaultdict
from statistics import median
import csv
data=defaultdict(list)
with open('build/edge35.csv') as f:
 for row in csv.reader(f):
  t,b,d,r,stage,kind,z,i,j=map(float,row)
  data[int(t),int(stage),int(z),int(i),int(kind),b].append(d)
assert len(data)==1200 and all(len(d)==8 for d in data.values())
for k in [None,1,2,3,4,5]:
 for bright in [False,True]:
  rows=[d for (t,s,z,i,m,b),d in data.items() if (not k or s==k) and (not bright or b>=125)]
  if not rows: continue
  print(k or 'All','bright' if bright else 'all', 'shots',len(rows),'median contrast',round(median(map(median,rows)),2),'median below 50',sum(median(x)<50 for x in rows),'rays below 50',sum(v<50 for x in rows for v in x))
for key,v in sorted(data.items(),key=lambda x:median(x[1]))[:8]:
 print(key,round(median(v),2))
