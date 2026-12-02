"""Parse Kerala's public HSCAP district school directory."""
import json,re
from pathlib import Path
from datetime import datetime,timezone
from bs4 import BeautifulSoup
from scripts.ingest.shared.official import normalize_official
ROOT=Path(__file__).resolve().parents[3]
RAW=ROOT/'data-staging/puc/raw'
def extract():
    records=[]
    for p in sorted(RAW.glob('hscap-district-*.html')):
        soup=BeautifulSoup(p.read_text(encoding='utf-8'),'html.parser')
        district=soup.select_one('select[name=cmbdist] option[selected]').get_text(strip=True)
        for row in soup.find_all('tr'):
            cells=row.find_all('td',recursive=False)
            if len(cells)!=9 or not cells[0].get_text(strip=True).isdigit():continue
            values=[c.get_text(' ',strip=True) for c in cells]
            if values[2] not in ['Government','Aided Minority','Aided General','Aided Backward']:continue
            detail=values[1]
            def field(pattern):
                match=re.search(pattern,detail)
                return match.group(1).strip() if match else None
            name=detail.split('Pin:')[0].strip()
            records.append(dict(name=name,state='Kerala',district=district,type=values[2],officialRecordId=values[0],pincode=field(r'Pin:\s*(\d{6})'),phone=field(r'Phone No:\s*(.*?)\s*Email ID:'),email=field(r'Email ID:\s*(\S+)'),coursesOffered=[x.strip() for x in cells[6].get('title','').splitlines() if x.strip()],source='Kerala HSCAP public school directory',sourceUrl='https://hscap.kerala.gov.in/school.php',fetchedAt=datetime.fromtimestamp(p.stat().st_mtime,timezone.utc).isoformat()))
    (RAW/'official-records.json').write_text(json.dumps(records,ensure_ascii=False,indent=2),encoding='utf-8')
    normalize_official('puc',records)
