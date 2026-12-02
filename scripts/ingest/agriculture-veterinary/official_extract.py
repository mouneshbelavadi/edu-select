"""Parse official VCI recognized/provisionally recognized college tables."""
import json,re,logging
from pathlib import Path
import pdfplumber
from scripts.ingest.shared.official import normalize_official
logging.getLogger('pdfminer').setLevel(logging.ERROR)
ROOT=Path(__file__).resolve().parents[3]
RAW=ROOT/'data-staging/agriculture-veterinary/raw'
def clean(s):return re.sub(r"\s+",' ',s or '').strip()
def extract():
    records=[]
    for n in [0,1]:
        p=RAW/('vci-'+str(n)+'.pdf');meta=json.loads(p.with_suffix('.source.json').read_text(encoding='utf-8'))
        state=university=None
        with pdfplumber.open(p) as pdf:
            for pn,page in enumerate(pdf.pages,1):
                for table in page.extract_tables():
                    for row in table:
                        row=[clean(x) for x in row]
                        if n==1:
                            if len(row)!=6 or not re.fullmatch(r'\d+\.',row[4]):continue
                            state=row[1] or state;university=row[3] or university;name=row[5];ident=row[4]
                        else:
                            if len(row)!=4 or not re.fullmatch(r'\d+\.',row[1]):continue
                            state=row[0] or state;university=row[3] or university;name=re.sub(r'^([A-Z]) ([a-z])',r'\1\2',row[2]);ident=row[1]
                        records.append(dict(name=name,state=state,affiliation=university,officialRecordId=str(n)+'-'+ident,course='B.V.Sc & A.H.',coursesOffered=['B.V.Sc & A.H.'],discipline='Veterinary',source='VCI '+('recognized' if n==1 else 'provisionally recognized')+' colleges',sourceUrl=meta['url'],fetchedAt=meta['fetchedAt'],sourcePage=pn))
    (RAW/'official-records.json').write_text(json.dumps(records,ensure_ascii=False,indent=2),encoding='utf-8')
    normalize_official('agriculture-veterinary',records)
