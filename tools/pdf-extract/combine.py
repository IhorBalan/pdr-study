import json, glob
S=json.load(open('/tmp/work/sections.json'))
lines=[]
for f in sorted(glob.glob('/tmp/work/tx/p*.txt')):
  pg=int(f[-6:-4])+1
  for l in open(f):
    l=l.strip()
    if not l or l.startswith('#'): continue
    k,*vals=l.split()
    assert len(vals)==8,(f,l)
    lines.append((pg,k,vals))
# pair
pairs=[]; i=0
while i<len(lines):
  pg,k,v=lines[i]
  assert k=='Q',(i,lines[i]); assert lines[i+1][1]=='A',lines[i+1]
  pairs.append((pg,lines[i+1][0],v,lines[i+1][2])); i+=2
entries=[]  # (page, q, ans, uncertain)
for pg,pg2,qv,av in pairs:
  for q,a in zip(qv,av):
    if q=='_':
      assert a=='_',(pg,qv,av); continue
    unc=a.endswith('?'); a=a.rstrip('?')
    entries.append(dict(page=pg2,q=int(q),a=int(a),uncertain=unc))
# split sections on q==1
secs=[]
for e in entries:
  if e['q']==1: secs.append([])
  secs[-1].append(e)
print('answer sections',len(secs),'questions parsed sections',len(S))
problems=[]
out=[]
for s,a in zip(S,secs):
  nums=[e['q'] for e in a]
  if nums!=list(range(1,len(nums)+1)): problems.append((s['code'],'numbering',nums))
  if len(a)!=len(s['questions']): problems.append((s['code'],'count',len(a),len(s['questions'])))
  for e,q in zip(a,s['questions']):
    nopt=len(q['options'])
    e['options']=nopt
    if e['a']>nopt or e['a']<1: problems.append((s['code'],q['num'],'answer>options',e['a'],nopt)); e['out_of_range']=True
  out.append(dict(code=s['code'],answers=a))
json.dump(out,open('/tmp/work/answers.json','w'),indent=1)
for p in problems: print(p)
print('total answers',len(entries),'uncertain',sum(e['uncertain'] for e in entries))
