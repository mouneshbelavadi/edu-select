"""Extract official NMC JSON and NCISM/NCH PDF table evidence."""
import json, re, logging
from datetime import datetime, timezone
from pathlib import Path
import pdfplumber
from scripts.ingest.shared.official import normalize_official
logging.getLogger('pdfminer').setLevel(logging.ERROR)
ROOT=Path(__file__).resolve().parents[3]
RAW=ROOT/'data-staging/medical/raw'
def clean(s): return re.sub(r"\s+",' ',s or '').strip()
def extract():
    records=[]
    for p in sorted(RAW.glob('nmc-api-*.json')):
        data=json.loads(p.read_text(encoding='utf-8'))
        if not data.get('success'): raise ValueError('NMC failed '+str(p))
        for r in data['data']:
            url='https://nmc.org.in/information-desk-college-and-course-search/search?course_name=M.B.B.S.&per_page=100&page='+p.stem.split('-')[-1]
            seats=r.get('approved_seat')
            records.append(dict(name=r['college_name'],state=r['state_name'],type=r['management_type'],affiliation=r['university_name'],establishedYear=r.get('year_of_inception_of_college'),nmcId=r['college_code'],officialRecordId=str(r['college_id']),course='MBBS',coursesOffered=['MBBS'],discipline='Medical',totalApprovedSeats=seats if isinstance(seats,int) and seats>0 else None,seatCountVerified=isinstance(seats,int) and seats>0,seatSourceUrl=url,seatAcademicYear='2026-27' if '2026-27' in (r.get('recognition_status') or '') else None,source='NMC public college search',sourceUrl=url,fetchedAt=datetime.fromtimestamp(p.stat().st_mtime,timezone.utc).isoformat()))
    for kind in ['ncism-ayurveda','nch','ncism-unani','ncism-siddha']:
        filename='ncism-ayurveda-november' if kind=='ncism-ayurveda' and (RAW/'ncism-ayurveda-november.pdf').exists() else kind
        p=RAW/(filename+'.pdf');meta=json.loads((RAW/(filename+'.source.json')).read_text(encoding='utf-8'))
        with pdfplumber.open(p) as pdf:
            for page_no,page in enumerate(pdf.pages,1):
                for table in page.extract_tables():
                    for row in table:
                        row=[clean(x) for x in row]
                        if not row[0].isdigit():continue
                        if kind=='ncism-ayurveda':
                            if len(row)!=11 or not row[1].startswith('AYU'):continue
                            ident,state,address,district,typ=row[1:6];seat=row[9];course='BAMS';status='Permission'
                        elif kind in ['ncism-unani','ncism-siddha']:
                            if len(row)!=11 or not row[1].startswith(('UNI','SID')):continue
                            ident,state,address,typ=row[1:5];district=None;course='BUMS' if kind=='ncism-unani' else 'BSMS';status=row[10]
                            seat=row[8] if row[8].isdigit() and int(row[8])>0 else row[6]
                        else:
                            if len(row)!=13:continue
                            address,state,ident,typ=row[1:5];district=None;seat=row[6];course='BHMS';status=row[12]
                            if 'permission' not in status.lower() or 'denial' in status.lower():continue
                        emails=re.findall(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}',address)
                        name=re.sub(r'[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}','',address).strip(' ,.')
                        # Preserve the complete official name/address cell; never infer a city.
                        pins=re.findall(r'(?<!\d)[1-9]\d{5}(?!\d)',address)
                        seats=int(seat) if seat.isdigit() and int(seat)>0 else None
                        if seats is None: course=None
                        records.append(dict(name=name,address=address,state=state,district=district,type=typ,pincode=pins[0] if len(set(pins))==1 else None,email=emails[0] if len(emails)==1 else None,officialRecordId=ident,course=course,coursesOffered=[course] if course else [],discipline='AYUSH',totalApprovedSeats=seats,seatCountVerified=seats is not None,seatSourceUrl=meta['url'],seatAcademicYear='2025-26' if kind in ['ncism-unani','ncism-siddha'] else '2026-27',source=kind.upper()+' official permission list',sourceUrl=meta['url'],fetchedAt=meta['fetchedAt'],sourcePage=page_no,permissionStatus=status))
    from bs4 import BeautifulSoup
    p=RAW/'dci-search.html'
    if p.exists():
        soup=BeautifulSoup(p.read_text(encoding='utf-8'),'html.parser')
        table=soup.find('table',id='gvSearchCollegelist')
        source_links=json.loads((RAW/'dci-search-links.json').read_text(encoding='utf-8'))
        url=next(x['url'].split('#')[0] for x in source_links if '/CollegeSearch.aspx?' in x['url'])
        rows=table.find_all('tr',recursive=False) or table.find('tbody').find_all('tr',recursive=False)
        for row in rows:
            cells=row.find_all('td',recursive=False)
            if len(cells)!=8:continue
            vals=[clean(c.get_text(' ',strip=True)) for c in cells]
            courses=[];seats=None
            for cr in cells[5].find_all('tr'):
                cv=[clean(c.get_text()) for c in cr.find_all('td')]
                if len(cv)==3 and cv[2].isdigit() and int(cv[2])>0:
                    if cv[0] not in courses:courses.append(cv[0])
                    if cv[0]=='BDS':seats=int(cv[2])
            if not courses:continue
            records.append(dict(name=vals[1],state=vals[2],type=vals[4],establishedYear=vals[3],officialRecordId=vals[1],course='BDS' if 'BDS' in courses else None,coursesOffered=courses,discipline='Dental',totalApprovedSeats=seats,seatCountVerified=seats is not None,seatSourceUrl=url,seatAcademicYear='2025-26',source='DCI official college directory',sourceUrl=url,fetchedAt=datetime.fromtimestamp(p.stat().st_mtime,timezone.utc).isoformat()))
    (RAW/'official-records.json').write_text(json.dumps(records,ensure_ascii=False,indent=2),encoding='utf-8')
    normalize_official('medical',records)
