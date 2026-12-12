"""Import explicit ESE seats using printed C-/R- labels; never expand ranges."""
import json,re,shutil
from pathlib import Path
from collections import Counter
import pymupdf
ROOT=Path(__file__).resolve().parents[1]
PUB=ROOT/'frontend/public/seating-plans'
def clean(t): return re.sub(r'\s+',' ',t).strip()
def parse(path):
 doc=pymupdf.open(path); text=clean(doc[0].get_text())
 match=re.search(r'(\d{1,2})\s+DECEMBER\s+2026',text,re.I)
 assert match,(path,'date')
 date=f'2026-12-{int(match[1]):02d}'
 shift='Morning' if 'MORNING' in text.upper() else 'Evening'
 return doc,date,shift

def import_all(source):
 existing=json.loads((ROOT/'frontend/src/data/seating-plans.json').read_text())
 entries=[]; indexes={}
 for i in range(44):
  path=source/f'ese-{i}.pdf'; doc,date,shift=parse(path)
  kind='roomwise' if i<22 else 'consolidated'
  slug=f'ese-{date}-{shift.lower()}-{kind}'
  entry=dict(id=slug,date=date,shift=shift,kind=kind,exam='ESE',start='9:30 AM' if shift=='Morning' else '1:30 PM',end='12:30 PM' if shift=='Morning' else '4:30 PM',url=f'seating-plans/{slug}.pdf',pages=len(doc))
  if kind=='roomwise':
   rooms=[];seats=[]
   for pn,page in enumerate(doc,1):
    text=clean(page.get_text()); assert f'{int(date[-2:])}-12-2026' in text,(slug,pn,'date differs')
    room=re.search(r'Room name\s*:\s*([A-Z]+-\d+[A-Z]?)',text,re.I)[1]
    floor=re.search(r'Floor Name\s*:\s*(.*?)\s*Room name',text,re.I)[1]
    rooms.append(dict(room=room,building=room.split('-')[0],floor=floor,page=pn))
    words=page.get_text('words')
    cols=[w for w in words if re.fullmatch(r'C-\d+',w[4])]
    rows=[w for w in words if re.fullmatch(r'R-\d+',w[4])]
    ids=[w for w in words if re.fullmatch(r'20[A-Z0-9]{13,14}',w[4])]
    assert cols and rows and ids,(slug,pn,'labels or IDs missing')
    before=len(seats);occupied=set()
    for w in ids:
     x=(w[0]+w[2])/2;y=(w[1]+w[3])/2
     above=[c for c in cols if c[3]<y]
     header=max(c[1] for c in above)
     candidates=[c for c in above if abs(c[1]-header)<2]
     c=min(candidates,key=lambda c:abs((c[0]+c[2])/2-x))
     r=min(rows,key=lambda r:abs((r[1]+r[3])/2-y))
     assert abs((r[1]+r[3])/2-y)<3,(slug,pn,w,'row alignment')
     row=int(r[4][2:]);col=int(c[4][2:]);assert (row,col) not in occupied,(slug,pn,row,col)
     occupied.add((row,col));seats.append([w[4],pn-1,row,col])
    assert Counter(s[0] for s in seats[before:])==Counter(w[4] for w in ids)
    # Every identifier-like token must be accounted for.
    assert len(ids)==len(re.findall(r'\b20[A-Z0-9]{13,14}\b',page.get_text())),(slug,pn,'coverage')
   counts=Counter(s[0] for s in seats)
   assert max(counts.values())==1,(slug,'duplicate registration',[(k,v) for k,v in counts.items() if v>1][:5])
   indexes[slug]=dict(rooms=rooms,seats=seats)
   entry.update(indexUrl=f'seating-plans/{slug}.json',seatCount=len(seats))
   print(slug,len(seats),len(rooms),flush=True)
  entries.append(entry)
 # Validate everything before writing any public assets.
 assert len({e['id'] for e in entries})==44
 for i,entry in enumerate(entries):
  shutil.copyfile(source/f'ese-{i}.pdf',PUB/(entry['id']+'.pdf'))
  if entry['id'] in indexes:(PUB/(entry['id']+'.json')).write_text(json.dumps(indexes[entry['id']],separators=(',',':'))+'\n')
 merged=[e for e in existing if e['id'] not in {x['id'] for x in entries}]+entries
 merged.sort(key=lambda e:(e['date'],e['shift'],e['id']))
 (ROOT/'frontend/src/data/seating-plans.json').write_text(json.dumps(merged,separators=(',',':'))+'\n')
 print('Imported',len(entries),'documents,',sum(e.get('seatCount',0) for e in entries),'assignments')
if __name__=='__main__':
 import sys
 import_all(Path(sys.argv[1]))

