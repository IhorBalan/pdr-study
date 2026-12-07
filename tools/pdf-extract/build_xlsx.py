import json, openpyxl
from openpyxl.styles import PatternFill, Font, Alignment, Border, Side
S=json.load(open('/tmp/work/sections.json'))
conf=set(tuple(x) for x in json.load(open('/tmp/work/ocr_confirmed.json')))
wb=openpyxl.Workbook(); ws=wb.active; ws.title='Відповіді'
ws.append(['Стор.','Розділ','Рядок','1','2','3','4','5','6','7','8'])
for c in ws[1]: c.font=Font(bold=True)
orange=PatternFill('solid',fgColor='F9C784')
thin=Side(style='thin',color='BBBBBB')
# walk transcription rows and assign section code by resets
codes=[s['code'] for s in S]; si=-1
prev_section_for_row=None
rowsout=[]
for p in range(11):
  rows=[l.split() for l in open(f'/tmp/work/tx/p{p:02d}.txt') if l.strip() and not l.startswith('#')]
  for r,row in enumerate(rows):
    if row[0]=='Q' and row[1:] and next(v for v in row[1:] if v!='_')=='1': si+=1
    if row[0]=='A' and si<0: si=0
    rowsout.append((p,r,row,codes[si] if si>=0 else '?'))
last=None; nflag=0
for p,r,row,code in rowsout:
  label='Питання' if row[0]=='Q' else 'Відповідь'
  vals=[]; flags=[]
  for v in row[1:]:
    if v=='_': vals.append(None); flags.append(False); continue
    unc=v.endswith('?'); vals.append(int(v.rstrip('?'))); flags.append(unc)
  ws.append([p+1, code if (code!=last or row[0]=='Q' and False) else code, label]+vals)
  last=code
  rr=ws.max_row
  if row[0]=='A':
    for k,f in enumerate(flags):
      if f: ws.cell(rr,4+k).fill=orange; nflag+=1
  else:
    for k in range(3,12): ws.cell(rr,k).font=Font(color='666666')
  for k in range(1,12): ws.cell(rr,k).border=Border(top=thin,bottom=thin,left=thin,right=thin)
ws.freeze_panes='D2'
ws.column_dimensions['A'].width=6; ws.column_dimensions['B'].width=8; ws.column_dimensions['C'].width=11
for col in 'DEFGHIJK': ws.column_dimensions[col].width=6
# summary sheet
ws2=wb.create_sheet('Розділи')
ws2.append(['Розділ','Назва','Питань у PDF','Прочитано відповідей'])
for c in ws2[1]: c.font=Font(bold=True)
A=json.load(open('/tmp/work/answers.json'))
for s,a in zip(S,A):
  ws2.append([s['code'],s['title'],len(s['questions']),len(a['answers'])])
ws2.column_dimensions['B'].width=70
ws3=wb.create_sheet('Як перевіряти')
for line in ['Аркуш «Відповіді» повторює таблицю з PDF: ті самі рядки «Питання» / «Відповідь» і ті самі порожні клітинки.',
 'Стовпець «Стор.» — сторінка PDF з відповідями (Numer_-vidpovidej-do-nakazu.pdf).',
 'Помаранчеві клітинки — бліді місця на останній сторінці, які важко прочитати. Перевірте їх особливо уважно.',
 'Якщо відповідь неправильна — просто виправте число в клітинці. Нічого більше міняти не треба.',
 'Автоматична перевірка: кількість питань у кожному розділі збігається з PDF питань, і кожна відповідь не більша за кількість варіантів у питанні.']:
  ws3.append([line])
ws3.column_dimensions['A'].width=120
wb.save('/mnt/project-files/answers-review/pdr-answers-review.xlsx')
print('rows',ws.max_row,'flagged',nflag)
