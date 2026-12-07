import json, shutil, os, re
from PIL import Image
S=json.load(open('/tmp/work/sections.json'))
dst='/home/user/pdr-study/public/questions'; os.makedirs(dst,exist_ok=True)
def clean(t):
  t=re.sub(r'\s+',' ',t).strip()
  t=re.sub(r'\s+([,.:;?!])',r'\1',t)
  t=re.sub(r'(\w)- ([а-яіїєґ])',r'\1-\2',t)
  return t
out=[]
for pos,s in enumerate(S):
  qs=[]
  for q in s['questions']:
    ims=[]
    for k,im in enumerate(q['images']):
      fn=im['file']; shutil.copyfile('/tmp/work/imgs/'+fn, f'{dst}/{fn}')
      w,h=Image.open('/tmp/work/imgs/'+fn).size
      ims.append(dict(path=f'/questions/{fn}',width=w,height=h,afterOptions=im['after_options']))
    qs.append(dict(number=q['num'],text=clean(q['text']),sourcePage=q['page'],options=[dict(number=o['num'],text=clean(o['text'])) for o in q['options']],images=ims))
  out.append(dict(code=s['code'],number=s['num'],subNumber=s['sub'],title=clean(s['title']).replace('ЩОДОКАТЕГОРІЙD1','ЩОДО КАТЕГОРІЙ D1'),position=pos+1,isCategorySpecific=s['num']>=40,questions=qs))
os.makedirs('/home/user/pdr-study/data',exist_ok=True)
json.dump(out,open('/home/user/pdr-study/data/questions.json','w'),ensure_ascii=False,indent=1)
print(len(out), sum(len(s['questions']) for s in out), len(os.listdir(dst)))
