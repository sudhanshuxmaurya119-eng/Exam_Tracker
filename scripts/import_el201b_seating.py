"""Import the verified EL201B roster layout without inventing seat coordinates."""
import hashlib
import json
import re
import shutil
import sys
from collections import Counter
from pathlib import Path
import pymupdf as fitz

ROOT = Path(__file__).resolve().parents[1]


def extract(source):
    doc = fitz.open(source)
    text = ' '.join(doc[0].get_text().split())
    assert len(doc) == 2 and 'EL201B' in text and 'END SEMESTER EXAMINATION' in text
    assert re.search(r'Exam Date:\s*14/12/2026', text)
    assert re.search(r'Exam Time:\s*01:30 PM to 04:30 PM', text)
    assert re.search(r'Reporting Time\s*-\s*01:00 PM', text)
    rooms, seats, serials = [], [], []
    venue = ''
    for number, page in enumerate(doc, 1):
        table = max(page.find_tables().tables, key=lambda t: t.row_count)
        for row in table.rows:
            values = [' '.join(page.get_text(clip=fitz.Rect(c)).split()) if c else '' for c in row.cells]
            if not re.fullmatch(r'\d+', values[0]):
                continue
            serial, uid = int(values[0]), values[1]
            assert re.fullmatch(r'\d{15}', uid) and values[3] == 'ELCE' and values[4] == 'A'
            if len(values) > 5 and values[5]:
                venue = re.sub(r'\s+', '', values[5])
            assert venue in ('C-111', 'C-214'), (number, serial, venue)
            # A merged C-214 venue continues onto page 2; page-specific room
            # entries preserve the correct source link for each student.
            room = dict(room=venue, building='C', floor='', page=number)
            if room not in rooms:
                rooms.append(room)
            seats.append([uid, rooms.index(room), None, None])
            serials.append(serial)
    assert serials == list(range(1, 56))
    assert len(set(s[0] for s in seats)) == 55
    assert Counter(re.findall(r'\b\d{15}\b', ''.join(p.get_text() for p in doc))) == Counter(s[0] for s in seats)
    assert Counter(rooms[s[1]]['room'] for s in seats) == {'C-111': 27, 'C-214': 28}
    slug = 'ese-2026-12-14-evening-el201b'
    public = ROOT / 'frontend/public/seating-plans'
    public.mkdir(parents=True, exist_ok=True)
    (public / f'{slug}.json').write_text(json.dumps(dict(rooms=rooms, seats=seats), separators=(',', ':'))+'\n')
    shutil.copyfile(source, public / f'{slug}.pdf')
    manifest_path = ROOT / 'frontend/src/data/seating-plans.json'
    manifest = json.loads(manifest_path.read_text())
    plan = dict(id=slug, date='2026-12-14', shift='Evening', kind='roomwise',
        url=f'seating-plans/{slug}.pdf', pages=2, indexUrl=f'seating-plans/{slug}.json',
        seatCount=55, exam='ESE', subject='EL201B · Advance Data Structures and Applications · ELCE',
        start='1:30 PM', end='4:30 PM', reportingTime='1:00 PM')
    manifest = [p for p in manifest if p['id'] != slug] + [plan]
    manifest.sort(key=lambda p: (p['date'], p['shift'], p['id']))
    manifest_path.write_text(json.dumps(manifest, indent=2)+'\n')
    print(json.dumps({'records': len(seats), 'rooms': ['C-111', 'C-214'], 'sha256': hashlib.sha256(source.read_bytes()).hexdigest()}))


if __name__ == '__main__':
    extract(Path(sys.argv[1]))
