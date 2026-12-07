import openpyxl,json,re,sys,pathlib
p=pathlib.Path(sys.argv[1] if len(sys.argv)>1 else 'SuperManagerACB.xlsx');w=openpyxl.load_workbook(p,read_only=True,data_only=True)
def parse(sheet):
 rows=iter(sheet.iter_rows(values_only=True));headers=next(rows);
 while not (headers and str(headers[0]).strip().lower()=="usuario"):
  headers=next(rows)
 cols=[]
 for i,h in enumerate(headers):
  m=re.fullmatch(r'J\s*(\d+)',str(h or '').strip(),re.I)
  if m and 1<=int(m.group(1))<=34:cols.append((i,int(m.group(1))))
 cols.sort(key=lambda x:x[1]);players=[]
 for r in rows:
  if not r[0] or not r[1]:continue
  players.append({'user':str(r[0]),'team':str(r[1]),'scores':{str(j):round(float(r[i]),2) if i<len(r) and isinstance(r[i],(int,float)) else None for i,j in cols}})
 return {'players':players,'rounds':[j for _,j in cols]}
scoring=parse(w.worksheets[0]);broker=None
for sheet in w.worksheets[1:]:
 if re.search('broker',sheet.title,re.I):broker=parse(sheet);break
out={'maxRounds':34,'scoring':scoring,'broker':broker}
pathlib.Path(__file__).with_name('data.json').write_text(json.dumps(out,ensure_ascii=False,indent=2),encoding='utf-8')
print('Puntuaciones:',len(scoring['players']),'Broker:',len(broker['players']) if broker else 'sin datos')
