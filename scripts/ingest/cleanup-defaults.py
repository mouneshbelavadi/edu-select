"""Remove only old merge defaults provably absent in the original staged row."""
import json
from pathlib import Path
ROOT=Path(__file__).resolve().parents[2]
changes=[]
def items(d):return d if isinstance(d,list) else d.get('items',[])
for p in (ROOT/'src/data/institutions').glob('*/*.json'):
    if p.stem=='karnataka':continue
    category=p.parent.name
    stage=ROOT/'data-staging'/category/'normalized'/p.name
    if not stage.exists():continue
    candidates={r['id']:r for r in items(json.loads(stage.read_text(encoding='utf-8')))}
    data=json.loads(p.read_text(encoding='utf-8'));changed=False
    for r in items(data):
        c=candidates.get(r.get('id'))
        if not c or '-stg-' not in r.get('id','') or r.get('sourceUrl')!=c.get('sourceUrl'):continue
        updates={}
        if not c.get('type'):
            for k in ['type','management','managementType']:
                if r.get(k) in ['Private','PRIVATE','Government','GOVERNMENT']:updates[k]=None
        # The old shaper unconditionally generated these exact engineering values.
        if category=='engineering':
            courses=r.get('courses',[])
            if len(courses)==4 and all(x.get('id')==r['id']+'-c'+str(i+1) for i,x in enumerate(courses)) and not c.get('courses'):updates['courses']=[]
            if r.get('entranceExams')==[{'exam':'JEE Main / State CET','code':'Accepted'}] and not c.get('entranceExams'):updates['entranceExams']=[]
            if r.get('ratingDisplay')=='Not in NIRF 2025 top 100':updates['ratingDisplay']=None
        if not c.get('coursesOffered') and r.get('coursesOffered'):updates['coursesOffered']=[]
        if category in ['medical','architecture','agriculture-veterinary']:
            for k in ['course','discipline','entranceExam']:
                if not c.get(k) and r.get(k):updates[k]=None
        if category=='puc' and r.get('streams')==['Science','Commerce','Arts'] and not c.get('streams'):updates['streams']=[]
        for k in ['city','district']:
            if not c.get(k) and r.get(k) in [c.get('state'),c.get('city'),c.get('district')]:updates[k]=None
        if updates:
            changes.append({'file':str(p.relative_to(ROOT)),'id':r['id'],'before':{k:r.get(k) for k in updates},'after':updates})
            r.update(updates);changed=True
    if changed:p.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
(ROOT/'data-staging/reports/default-cleanup.json').write_text(json.dumps(changes,ensure_ascii=False,indent=2),encoding='utf-8')
print('Cleaned proven defaults on',len(changes),'records; Karnataka excluded')
