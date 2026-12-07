import os
os.environ['OMP_NUM_THREADS']='2'
import sys, numpy as np, cv2, json, re
sys.path.insert(0,'/tmp/work')
import grid as G
from rapidocr_onnxruntime import RapidOCR
eng=RapidOCR()
out=[]
for p in range(11):
  if p==4:
    orig=G.fill; G.fill=lambda ys: ys
  img,ys,xs=G.grid(f'/tmp/pdf/ans/p-{p:03d}.jpg')
  if p==4: G.fill=orig
  rows=[l.split() for l in open(f'/tmp/work/tx/p{p:02d}.txt') if l.strip() and not l.startswith('#')]
  for r,row in enumerate(rows):
    y0,y1=ys[r],ys[r+1]
    pieces=[]
    for c,v in enumerate(row[1:]):
      if v=='_': continue
      crop=img[y0+4:y1-3,xs[c+2]+6:xs[c+3]-5]
      # keep right part where digits sit
      w=crop.shape[1]; crop=crop[:,max(0,w-40):]
      pieces.append(crop); pieces.append(np.full((crop.shape[0],30),255,np.uint8))
    if not pieces: continue
    strip=np.hstack(pieces[:-1])
    strip=cv2.copyMakeBorder(strip,10,10,20,20,cv2.BORDER_CONSTANT,value=255)
    res,_=eng(cv2.cvtColor(strip,cv2.COLOR_GRAY2BGR),use_det=False,use_cls=False,use_rec=True)
    txt=res[0][-2] if res else ''
    toks=re.findall(r'\d+',txt)
    exp=[v.rstrip('?') for v in row[1:] if v!='_']
    out.append(dict(page=p,row=r,kind=row[0],exp=exp,ocr=toks,raw=txt))
json.dump(out,open('/tmp/work/rowocr.json','w'))
ok=sum(o['exp']==o['ocr'] for o in out); print(len(out),'rows; exact match',ok)
