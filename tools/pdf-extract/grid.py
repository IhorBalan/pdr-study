import cv2, numpy as np, sys
def enhance(img):
  # stretch: background ~ 95th percentile -> 255, ink 1st percentile -> 0
  lo,hi=np.percentile(img,1),np.percentile(img,60)
  out=np.clip((img.astype(float)-lo)*255.0/max(hi-lo,1),0,255).astype(np.uint8)
  return out
def peaks(proj,thr):
  idx=np.where(proj>thr)[0]; out=[]
  for i in idx:
    if out and i-out[-1][-1]<=4: out[-1].append(i)
    else: out.append([i])
  return [int(np.mean(o)) for o in out]
def fill(ys):
  if len(ys)<3: return ys
  d=np.diff(ys); small=d[(d>18)&(d<40)]; med=float(np.median(small)) if len(small) else 27.0; out=[ys[0]]
  for a,b in zip(ys,ys[1:]):
    n=int(round((b-a)/med))
    if n>=2:
      for k in range(1,n): out.append(int(a+(b-a)*k/n))
    out.append(b)
  return out
def grid(path):
  img=enhance(cv2.imread(path,0))
  bw=cv2.adaptiveThreshold(img,255,cv2.ADAPTIVE_THRESH_MEAN_C,cv2.THRESH_BINARY_INV,25,10)
  h=cv2.morphologyEx(bw,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_RECT,(60,1)))
  v=cv2.morphologyEx(bw,cv2.MORPH_OPEN,cv2.getStructuringElement(cv2.MORPH_RECT,(1,40)))
  xs=peaks(v.sum(0)/255, 150)
  # horizontal lines: measure only inside value columns region
  x0,x1=(xs[1],xs[-1]) if len(xs)>2 else (0,img.shape[1])
  ys=peaks(h[:,x0:x1].sum(1)/255, (x1-x0)*0.25)
  return img,fill(ys),xs
if __name__=='__main__':
  img,ys,xs=grid(sys.argv[1]); print(len(ys),ys); print(len(xs),xs)
