"""Import explicit HS109L seat-grid cells, never the summary roll ranges."""
import json
import re
import shutil
import sys
from collections import Counter
from pathlib import Path
import openpyxl

ROOT = Path(__file__).resolve().parents[1]


def identifier(value):
    if isinstance(value, (int, float)):
        assert int(value) == value
        return str(int(value))
    return str(value or '').strip().upper()


def extract(source):
    workbook = openpyxl.load_workbook(source, data_only=True)
    assert workbook.sheetnames == ['AI', 'AIML']
    manifest_path = ROOT / 'frontend/src/data/seating-plans.json'
    manifest = json.loads(manifest_path.read_text())
    public = ROOT / 'frontend/public/seating-plans'
    public.mkdir(parents=True, exist_ok=True)
    source_name = 'ese-2026-12-09-hs109l.xlsx'
    shutil.copyfile(source, public / source_name)
    for sheet in workbook:
        assert sheet['A4'].value == 'DATE: 09/12/2026'
        times = re.findall(r'\d{2}:\d{2} [AP]M', sheet['A5'].value)
        assert len(times) == 2
        rooms, seats, expected = [], [], []
        current = first_row = None
        for row in sheet:
            heading = row[1].value
            if isinstance(heading, str) and re.match(r'H-\d+\s+', heading):
                if current is not None:
                    assert sum(s[1] == current for s in seats) == expected[-1], (sheet.title, rooms[current])
                room = re.match(r'H-\d+', heading)[0]
                assert room not in [r['room'] for r in rooms]
                expected.append(sum(map(int, re.findall(r'\((\d+)\)', heading))))
                rooms.append(dict(room=room, building='H', floor='', page=0))
                current, first_row = len(rooms)-1, None
                continue
            if current is None:
                continue
            populated = [(cell.column, identifier(cell.value)) for cell in row if cell.value is not None]
            if not populated:
                continue
            assert all(re.fullmatch(r'20[0-9A-Z]{11,16}', uid) for _, uid in populated), (sheet.title, row[0].row, populated)
            assert all(c in (2, 4, 7, 9, 11, 13) for c, _ in populated)
            if first_row is None:
                first_row = row[0].row
            for col, uid in populated:
                seats.append([uid, current, row[0].row-first_row+1, (2, 4, 7, 9, 11, 13).index(col)+1])
        assert sum(s[1] == current for s in seats) == expected[-1]
        assert len(seats) == (295 if sheet.title == 'AI' else 389)
        assert not [uid for uid,n in Counter(s[0] for s in seats).items() if n > 1]
        slug = f'ese-2026-12-09-hs109l-{sheet.title.lower()}'
        (public / f'{slug}.json').write_text(json.dumps(dict(rooms=rooms,seats=seats),separators=(',',':'))+'\n')
        plan = dict(id=slug,date='2026-12-09',shift='Evening',kind='roomwise',url=f'seating-plans/{source_name}',
            pages=0,indexUrl=f'seating-plans/{slug}.json',seatCount=len(seats),exam='ESE',
            subject=f'HS109L · Constitution of India · CSE-{sheet.title}',start=times[0].lstrip('0'),end=times[1].lstrip('0'),sourceSheet=sheet.title)
        manifest = [p for p in manifest if p['id'] != slug] + [plan]
        print(sheet.title,len(seats),'explicit seats in',len(rooms),'rooms')
    manifest.sort(key=lambda p:(p['date'],p['start'],p['id']))
    manifest_path.write_text(json.dumps(manifest,indent=2,ensure_ascii=False)+'\n',encoding='utf8')


if __name__ == '__main__':
    extract(Path(sys.argv[1]))
