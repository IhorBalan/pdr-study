import pymupdf, json, re, hashlib, os
os.makedirs('/tmp/work/imgs',exist_ok=True)
d=pymupdf.open('/tmp/pdf/q.pdf')
out=[]
for pn,p in enumerate(d):
  frags=[]
  blocks=p.get_text('dict')['blocks']
  for b in blocks:
    if b['type']!=0: continue
    for l in b['lines']:
      for s in l['spans']:
        if not s['text'].strip(): continue
        frags.append(dict(y=s['bbox'][1],y2=s['bbox'][3],x=s['bbox'][0],t=s['text'],bold=bool(s['flags']&16) or 'Bold' in s['font'],font=s['font'],size=s['size']))
  frags.sort(key=lambda f:(f['y'],f['x']))
  lines=[]
  for f in frags:
    if lines and abs(lines[-1]['y']-f['y'])<4:
      lines[-1]['fr'].append(f)
    else: lines.append(dict(y=f['y'],fr=[f]))
  items=[]
  for l in lines:
    fr=sorted(l['fr'],key=lambda f:f['x'])
    txt=''
    for i,f in enumerate(fr):
      if i and not txt.endswith(' ') and not f['t'].startswith(' '): txt+=' '
      txt+=f['t']
    nb=sum(len(f['t'].strip()) for f in fr if f['bold']); nt=sum(len(f['t'].strip()) for f in fr)
    txt=re.sub(r'\s+',' ',txt).strip()
    if all(f['font'].startswith('Calibri') for f in fr) and re.fullmatch(r'\d+',txt): continue
    items.append(dict(kind='T',page=pn+1,y=l['y'],x=fr[0]['x'],text=txt,bold=nb*2>nt,size=fr[0]['size']))
  for b in blocks:
    if b['type']!=1: continue
    bb=b['bbox']; R=pymupdf.Rect(bb)
    overlay=any(o is not b and o['type']==1 and pymupdf.Rect(o['bbox']).intersects(R) and pymupdf.Rect(o['bbox']).width<20 for o in blocks)
    if b.get('mask') or overlay:
      zoom=max(2.0, b['width']/max(R.width,1))
      pix=p.get_pixmap(matrix=pymupdf.Matrix(zoom,zoom),clip=R)
      data=pix.tobytes('png'); ext='png'
    else:
      data=b['image']; ext='jpg' if b['ext']=='jpeg' else b['ext']
    h=hashlib.sha1(data).hexdigest()[:16]
    fn=f'/tmp/work/imgs/{h}.{ext}'
    if not os.path.exists(fn): open(fn,'wb').write(data)
    items.append(dict(kind='I',page=pn+1,y=bb[1],x=bb[0],bbox=list(bb),file=os.path.basename(fn),w=b['width'],h=b['height']))
  items.sort(key=lambda i:(round(i['y']),i['x']))
  out+=items
json.dump(out,open('/tmp/work/stream.json','w'),ensure_ascii=False)
print(len(out))
