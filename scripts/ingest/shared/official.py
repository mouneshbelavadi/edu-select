"""Normalize captured official evidence without fetching secondary-source substitutes."""
import json, hashlib
from pathlib import Path
from datetime import datetime, timezone
from .normalizer import normalize_record
from .validator import validate_record
ROOT = Path(__file__).resolve().parents[3]
EXTRA = ['course','discipline','totalApprovedSeats','seatCountVerified','seatSourceUrl','seatAcademicYear','courses','entranceExams','entranceExam','streams','board','officialRecordId','sourcePage','address','permissionStatus','nirfRank2025','nirfBand2025','enrichOnly']
def normalize_official(category, records):
    out = ROOT/'data-staging'/category/'normalized'
    out.mkdir(parents=True,exist_ok=True)
    grouped={}
    for raw in records:
        raw['id']=raw.get('id') or category+'-official-'+hashlib.sha256((raw['source']+':'+str(raw.get('officialRecordId') or raw['name'])+':'+raw['state']).encode()).hexdigest()[:18]
        rec=normalize_record(raw,category,raw['state'],1,raw['source'],raw['sourceUrl'],raw['fetchedAt'])
        if rec is None: raise ValueError('Unrecognized state: '+str(raw))
        rec.update({k:raw[k] for k in EXTRA if k in raw})
        rec['officialEvidence']=True
        errors=validate_record(rec)
        if errors: raise ValueError(errors)
        grouped.setdefault(rec['stateSlug'],[]).append(rec)
    for state,items in grouped.items():
        path=out/(state+'.json')
        old=json.loads(path.read_text(encoding='utf-8')) if path.exists() else []
        old=old if isinstance(old,list) else old.get('items',[])
        # Retain historical candidates for review; merge only accepts officialEvidence.
        old=[r for r in old if not r.get('officialEvidence')]
        unique={r['id']:r for r in items}
        path.write_text(json.dumps({'items':old+list(unique.values())},ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    print(category, 'official records:',len(records),'states/UTs:',len(grouped))
