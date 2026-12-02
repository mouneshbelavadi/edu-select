"""Write the final expansion counts, fill rates, source manifests and guardrail checks."""
import hashlib,json,re
from collections import Counter
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
REPORTS=ROOT/'data-staging/reports'
def read_items(p):
 d=json.loads(p.read_text(encoding='utf-8'));return d if isinstance(d,list) else d.get('items',[])
def main():
 baseline=json.loads((REPORTS/'expansion-before.json').read_text(encoding='utf-8'))
 rows=[];records=[];ka={};states=set();clashes=[]
 for p in sorted((ROOT/'src/data/institutions').glob('*/*.json')):
  if p.name.startswith('_'):continue
  items=read_items(p);states.add(p.stem)
  if p.stem=='karnataka':
   ka[p.relative_to(ROOT).as_posix()]=hashlib.sha256(p.read_bytes()).hexdigest();continue
  key=p.parent.name+'/'+p.stem;old=baseline['counts'].get(key,0)
  rows.append(dict(state=p.stem,category=p.parent.name,before=old,after=len(items),added=len(items)-old));records.extend(items)
  if p.parent.name=='bba':
   for r in items:
    if not re.search(r'\b(bba|bms|bbm|management|business administration)\b',r['name']+' '+str(r.get('coursesOffered',[])),re.I):clashes.append(r['id'])
 before=sum(x['before'] for x in rows);after=len(records)
 fields={}
 for key in ['website','pincode','phone','email','verifiedSeats']:
  b=baseline['filledFields'][key]
  a=sum((r.get('seatCountVerified') is True and isinstance(r.get('totalApprovedSeats'),int) and r['totalApprovedSeats']>0) if key=='verifiedSeats' else bool(r.get(key)) for r in records)
  fields[key]=dict(before=b,after=a,beforePercent=round(b/before*100,2),afterPercent=round(a/after*100,2))
 category_totals={c:{k:sum(r[k] for r in rows if r['category']==c) for k in ['before','after','added']} for c in sorted({r['category'] for r in rows})}
 result=dict(scope='All 27 non-Karnataka states; template examples excluded',beforeTotal=before,afterTotal=after,categoryTotals=category_totals,counts=rows,fieldFill=fields,karnatakaUnchanged=ka==baseline['karnatakaHashes'],liveStateCount=len(states),crossCategoryBbaClashes=clashes,knownProtectedKarnatakaBranchErrors=730,reviewCandidates='See match-decisions.csv; fuzzy-only matches are not enriched automatically.')
 assert result['karnatakaUnchanged'];assert len(states)==28;assert not clashes
 (REPORTS/'expansion-results.json').write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
 manifest=[]
 for cat in ['medical','agriculture-veterinary','puc']:
  for p in (ROOT/'data-staging'/cat/'raw').glob('*'):
   if p.is_file() and p.suffix in ['.html','.pdf','.json']:manifest.append(dict(path=p.relative_to(ROOT).as_posix(),sha256=hashlib.sha256(p.read_bytes()).hexdigest(),bytes=p.stat().st_size))
 (REPORTS/'official-raw-manifest.json').write_text(json.dumps(manifest,indent=2),encoding='utf-8')
 print(json.dumps({k:result[k] for k in ['beforeTotal','afterTotal','categoryTotals','fieldFill','karnatakaUnchanged','liveStateCount']},indent=2))
if __name__=='__main__':main()
