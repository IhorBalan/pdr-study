import json, re, collections
def J(a,b):
  if re.search(r'\w-$',a) and b[:1].islower(): return a+b
  return a+' '+b
S=json.load(open('/tmp/work/stream.json'))
def is_upper(t):
  L=[c for c in t if c.isalpha()]
  return L and sum(c.isupper() for c in L)/len(L)>0.85
sections=[]; cur=None; q=None; mode=None
qre=re.compile(r'^(\d+)\s*[\.\)]\s*(.*)$')
ore=re.compile(r'^(\d)\s*\)\s*(.*)$')
issues=[]
skip_header=True
for it in S:
  if it['kind']=='I':
    bw=it['bbox'][2]-it['bbox'][0]; bh=it['bbox'][3]-it['bbox'][1]
    if bw<20 and bh<20: issues.append(('tiny-img',it['page'],it['file'])); continue
    if q is None: issues.append(('img-no-q',it['page'])); continue
    q['images'].append(dict(file=it['file'],page=it['page'],bbox=it['bbox'],w=it['w'],h=it['h'],after_options=len(q['options'])))
    continue
  t=it['text']
  if skip_header:
    if it['page']==1 and it['y']<100: continue
    skip_header=False
  m=qre.match(t)
  if it['bold']:
    ms=re.match(r'^(\d+)\.(\d+)\.\s*(.*)$',t)
    if ms and is_upper(ms.group(3)):
      n=int(ms.group(1)); sub=int(ms.group(2))
      expected_new = (sub==1 and n==(sections[-1]['num'] if sections else 0)+1) or (sub>1 and sections and sections[-1]['num']==n)
      if expected_new:
        cur=dict(num=n,sub=sub,code=f'{n}.{sub}',title=ms.group(3),questions=[]); sections.append(cur); q=None; mode='title'; continue
    if m and is_upper(m.group(2)) and int(m.group(1))==(sections[-1]['num'] if sections else 0)+1 and len(m.group(2))>3:
      n=int(m.group(1))
      cur=dict(num=n,sub=None,code=str(n),title=m.group(2),questions=[]); sections.append(cur); q=None; mode='title'; continue
    if mode=='title' and is_upper(t) and not m:
      cur['title']=J(cur['title'],t); continue
    if m and cur is not None and int(m.group(1))==len(cur['questions'])+1:
      q=dict(num=int(m.group(1)),text=m.group(2),options=[],images=[],page=it['page']); cur['questions'].append(q); mode='q'; continue
    if q is None: issues.append(('bold-orphan',it['page'],t)); continue
    if q['options']:
      issues.append(('bold-after-options',cur['num'],q['num'],it['page'],t))
      q['options'][-1]['text']=J(q['options'][-1]['text'],t)
    else: q['text']=J(q['text'],t)
    continue
  # regular
  if q is None: issues.append(('reg-orphan',it['page'],t)); continue
  if t in (')','.'): continue
  mo=ore.match(t) or re.match(r'^(\d)\s*\.\s+(.*)$',t)
  if mo and int(mo.group(1))==len(q['options'])+1:
    q['options'].append(dict(num=int(mo.group(1)),text=mo.group(2))); mode='opt'; continue
  if q.get('unnumbered'):
    q['options'].append(dict(num=len(q['options'])+1,text=t))
  elif q['options']: q['options'][-1]['text']=J(q['options'][-1]['text'],t)
  elif q.get('unnumbered') or (q['images'] and mode=='q' and not t[0].islower()):
    q['unnumbered']=True; q['options'].append(dict(num=len(q['options'])+1,text=t)); issues.append(('unnumbered-option',cur['code'],q['num'],t))
  else:
    issues.append(('reg-before-options',cur['num'],q['num'],it['page'],t)); q['text']=J(q['text'],t)
for s in sections:
  for q in s['questions']:
    if len(q['options'])<2: issues.append(('few-options',s['code'],q['num'],q['page'],len(q['options'])))
json.dump(sections,open('/tmp/work/sections.json','w'),ensure_ascii=False,indent=1)
print(len(sections), sum(len(s['questions']) for s in sections), sum(len(q['images']) for s in sections for q in s['questions']))
for s in sections: print(s['code'],len(s['questions']),s['title'])
c=collections.Counter(i[0] for i in issues); print(c)
for i in issues[:80]: print(i)
