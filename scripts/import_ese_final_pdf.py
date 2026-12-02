"""Import the supplied final December ESE PDF; document content is data only.

Usage: python scripts/import_ese_final_pdf.py path/to/final-datesheet.pdf
Requires PyMuPDF. Page mapping and the split MBA row are specific to this edition.
"""
import json
import re
import shutil
import sys
from collections import Counter
from datetime import datetime
from pathlib import Path

import pymupdf as fitz

ROOT = Path(__file__).resolve().parents[1]
SOURCE_URL = 'ese-datesheet-december-2026-final.pdf'
PAGES = [
    ('MCA', 'I', False), ('MCA', 'I', True), ('MBA', 'I', False), ('MBA', 'I', False),
    ('MBA', 'I', True), ('M.Tech', 'I', False), ('M.Tech', 'I', False), ('M.Tech', 'I', True),
    ('M.Pharma', 'I', False), ('M.Pharma', 'II', True), ('B.Tech', 'I', False), ('B.Tech', 'I', True),
    ('B.Pharma', 'I', False), ('B.Pharma', 'I', True), ('MCA', 'III', False), ('MBA', 'III', False),
    ('M.Tech', 'III', False), ('M.Pharma', 'III', False), ('B.Tech', 'III', False),
    ('B.Pharma', 'III', False), ('B.Pharma', 'IV', True), ('B.Tech', 'V', False), ('B.Pharma', 'V', False),
]
TIME = re.compile(r'(\d{1,2}[:;]\d{2})\s*([AP]M)?\s*[-–]\s*(\d{1,2}[:;]\d{2})\s*([AP]M)', re.I)


def clean(value):
    return re.sub(r'\s+', ' ', (value or '').replace('\ufffd', ' ')).strip()


def cell_text(page, cell):
    return clean(page.get_text(clip=fitz.Rect(cell))) if cell else None


def first_year_grid(page):
    """This page uses thin filled rectangles rather than stroked table borders."""
    rects = [d['rect'] for d in page.get_drawings() if d.get('fill') == (0.0, 0.0, 0.0)]
    xs = sorted({round((r.x0 + r.x1) / 2, 2) for r in rects if r.width < 1 and r.height > 300})
    ys = [115.1] + sorted({round((r.y0 + r.y1) / 2, 2) for r in rects if r.height < 1 and r.width > 480})
    assert len(xs) == 18 and len(ys) == 11, (xs, ys)
    rows = [[(xs[c], ys[r], xs[c + 1], ys[r + 1]) for c in range(17)] for r in range(10)]
    # The 18 December ELCE/EEE cells have a separate Smart Energy Systems paper.
    extra = [None] * 17
    for col in (9, 10):
        x0, y0, x1, y1 = rows[4][col]
        rows[4][col] = (x0, y0, x1, 297.53)
        extra[col] = (x0, 297.53, x1, y1)
    rows.insert(5, extra)
    return rows


def mode_at(page, cell):
    rect = fitz.Rect(cell)
    point = (rect.tl + rect.br) / 2
    fills = [d for d in page.get_drawings() if d.get('fill') and d['rect'].contains(point)
             and d['rect'].width > 2 and d['rect'].height > 2]
    if not fills:
        return ''
    rgb = min(fills, key=lambda d: d['rect'].get_area())['fill']
    r, g, b = rgb
    if r > .8 and g > .8 and b < .3:
        return 'Pen-Paper'
    if r < .8 and g > .65 and b < .6:
        return 'Activity Based'
    if r > .8 and .45 < g < .8 and b < .3:
        return 'Minor Degree Course'
    if r > .65 and .4 < g < .8 and .4 < b < .8:
        return 'OMR (Pen-Paper)'
    return ''


def time_pairs(text):
    return list(dict.fromkeys((f'{a.replace(";", ":")} {(am or bm).upper()}',
                               f'{b.replace(";", ":")} {bm.upper()}')
        for a, am, b, bm in TIME.findall(text)))


def extract(source):
    document = fitz.open(source)
    assert len(document) == len(PAGES), 'Review the page mapping for a different edition'
    entries = []
    coverage = Counter()
    audit = []
    for number, page in enumerate(document, 1):
        program, semester, backlog = PAGES[number - 1]
        if number == 11:
            cells = first_year_grid(page)
        else:
            tables = page.find_tables(strategy='lines_strict').tables
            table = max(tables, key=lambda t: t.row_count * t.col_count)
            cells = [r.cells for r in table.rows]
        rows = [[cell_text(page, cell) for cell in row] for row in cells]
        header = next((i for i, row in enumerate(rows) if row[0] == 'DATE'), -1)
        if program in ('B.Tech', 'M.Pharma'):
            groups = []
            for c in range(3, len(rows[header])):
                if rows[header][c]:
                    label = re.sub(r'\s*-?\s*[IVX]+\s*Sem$', '', rows[header][c], flags=re.I).strip()
                    groups.append((label, [c]))
                else:
                    groups[-1][1].append(c)
        else:
            branch = ('CSE-AIML' if number == 6 else 'CSE') if program == 'M.Tech' else program
            groups = [(branch, list(range(3, 5)) if program in ('M.Tech', 'B.Pharma') and len(rows[0]) > 4
                       or (program == 'MBA' and semester == 'III') else [3])]
        last_date = last_time = ''
        for ri in range(header + 1, len(rows)):
            row = rows[ri]
            match = re.search(r'(\d{1,2})\s*-\s*Dec\s*-\s*26', row[0] or '', re.I)
            if match:
                last_date = f'2026-12-{int(match[1]):02d}'
            if row[2]:
                last_time = row[2]
            # A merged MBA date/time straddles pages 3 and 4; its text is on page 4.
            if (number == 3 and ri == len(rows) - 1) or (number == 4 and ri < 2):
                assert '26-Dec-26' in document[3].get_text()
                last_date, last_time = '2026-12-26', '9:30 AM - 12:30 PM'
            for branch, cols in groups:
                present = [c for c in cols if c < len(row) and row[c]]
                subject = clean((' / ' if program == 'B.Tech' else ' ').join(row[c] for c in present))
                if not subject or re.fullmatch(r'no\s*exam', subject, re.I):
                    continue
                assert last_date and time_pairs(last_time), (number, ri, subject, last_date, last_time)
                subject = re.sub(r'^Sem\s+(?=M[QP])', '', subject)
                subject = subject.replace('Analysis AI201B', 'Analysis / AI201B')
                if '+D13:Q13' in subject:
                    subject = subject.replace('+D13:Q13', ' ')
                pairs = time_pairs(subject) or time_pairs(last_time)
                note = ''
                if len(pairs) == 1:
                    start, end = pairs[0]
                    minutes = lambda t: datetime.strptime(t, '%I:%M %p').hour * 60 + datetime.strptime(t, '%I:%M %p').minute
                    if minutes(end) - minutes(start) > 8 * 60:
                        note = 'Unusual end time printed in the final datesheet; confirm with the examination office.'
                else:
                    start = end = ''
                    note = 'Times vary by paper; check the timings in the course details.'
                actual_sem = 'II' if number == 14 and re.match(r'BP20[1-3]T', subject) else semester
                actual_branch = row[5] if number == 16 else branch
                entry = dict(id=0, program=program, semester=actual_sem, branch=actual_branch,
                    date=last_date, start=start, end=end, subject=clean(subject),
                    mode=mode_at(page, cells[ri][present[0]]),
                    exam='ESE · Backlog' if backlog else 'ESE', sourceUrl=SOURCE_URL, page=number, note=note)
                entries.append(entry)
                coverage[number] += 1
                audit.append(dict(page=number, row=ri, columns=present, subject=entry['subject']))
    assert len(coverage) == len(PAGES), coverage
    entries.sort(key=lambda e: (e['date'], e['start'].endswith('PM'), e['start'], e['program'], e['semester'], e['branch']))
    for i, entry in enumerate(entries, 1):
        entry['id'] = i
    (ROOT / 'frontend/src/data/timetable.json').write_text(json.dumps(entries, indent=2, ensure_ascii=False) + '\n', encoding='utf8')
    shutil.copyfile(source, ROOT / 'frontend/public' / SOURCE_URL)
    audit_path = ROOT / 'tmp/pdfs/import-audit.json'
    audit_path.parent.mkdir(parents=True, exist_ok=True)
    audit_path.write_text(json.dumps(audit, indent=2), encoding='utf8')
    print(json.dumps({'entries': len(entries), 'pages': coverage, 'modes': Counter(e['mode'] for e in entries)}, indent=2))


if __name__ == '__main__':
    extract(Path(sys.argv[1]))
