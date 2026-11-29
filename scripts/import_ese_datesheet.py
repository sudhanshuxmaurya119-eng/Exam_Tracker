"""Import the December 2026 ESE workbook, preserving sheet/cell provenance.

Usage: python scripts/import_ese_datesheet.py path/to/datesheet.xlsx
Requires openpyxl. Workbook content is read only as exam data.
"""
import json
import re
import shutil
import sys
from collections import Counter
from datetime import datetime
from pathlib import Path

import openpyxl

ROOT = Path(__file__).resolve().parents[1]
SOURCE_URL = 'ese-datesheet-december-2026.xlsx'
TIME = re.compile(r'(\d{1,2}[:;]\d{2}\s*[AP]M)\s*[-–]\s*(\d{1,2}[:;]\d{2}\s*[AP]M)', re.I)


def clean(value):
    return re.sub(r'\s+', ' ', str(value or '').replace('\ufffd', ' ')).strip()


def merged_value(sheet, row, column):
    value = sheet.cell(row, column).value
    if value is None:
        for area in sheet.merged_cells.ranges:
            if area.min_row <= row <= area.max_row and area.min_col <= column <= area.max_col:
                return sheet.cell(area.min_row, area.min_col).value
    return value


def color(cell):
    return (cell.fill.fgColor.type, cell.fill.fgColor.index)


def extract(source):
    workbook = openpyxl.load_workbook(source, data_only=True)
    result = []
    coverage = Counter()
    for sheet in workbook:
        name = sheet.title.strip()
        program = next(p for prefix, p in [('B.TECH', 'B.Tech'), ('M.Tech', 'M.Tech'),
            ('B.PHARMA', 'B.Pharma'), ('M.PHARMA', 'M.Pharma'), ('MBA', 'MBA'), ('MCA', 'MCA')]
            if name.startswith(prefix))
        semester = re.search(r'\b([IVX]+)\s*SEM', name, re.I)[1].upper()
        backlog = 'BACK' in name.upper()
        header = next(r for r in range(7, 10) if clean(sheet.cell(r, 1).value) == 'DATE')
        modes = {color(sheet.cell(5, c)): clean(sheet.cell(6, c).value)
            for c in range(1, sheet.max_column + 1) if sheet.cell(6, c).value}
        groups = []
        if program in ('B.Tech', 'M.Pharma'):
            for col in range(4, sheet.max_column + 1):
                label = clean(sheet.cell(header, col).value)
                if label:
                    end = col
                    for area in sheet.merged_cells.ranges:
                        if area.min_row == header and area.min_col == col:
                            end = area.max_col
                    groups.append((re.sub(r'\s*-?\s*[IVX]+\s*Sem$', '', label, flags=re.I).strip(), list(range(col, end + 1))))
        else:
            branch = ('CSE-AIML' if 'AIML' in name else 'CSE') if program == 'M.Tech' else program
            groups = [(branch, list(range(4, 6)) if program in ('M.Tech', 'B.Pharma') or (program == 'MBA' and semester == 'III') else [4])]

        for row in range(header + 1, sheet.max_row + 1):
            date = merged_value(sheet, row, 1)
            if not isinstance(date, datetime):
                continue
            row_time = clean(merged_value(sheet, row, 3))
            if not TIME.search(row_time):
                continue  # GAP rows contain no exams.
            for branch, cols in groups:
                cells = [sheet.cell(row, c) for c in cols if sheet.cell(row, c).value is not None]
                subject = clean((' / ' if program == 'B.Tech' else ' ').join(str(c.value) for c in cells))
                if not subject or re.fullmatch(r'no\s*exam', subject, re.I):
                    continue
                entry_semester = semester
                if name == 'B.PHARMA I Sem & II SEM BACKLOG':
                    entry_semester = 'II' if re.match(r'BP20[1-3]T', subject) else 'I'
                entry_branch = clean(sheet.cell(row, 6).value) if program == 'MBA' and semester == 'III' else branch
                entry_branch = entry_branch or branch
                own_times = list(dict.fromkeys(TIME.findall(subject)))
                times = own_times if own_times else TIME.findall(row_time)
                note = ''
                if len(times) == 1:
                    start, end = [clean(t).replace(';', ':').upper() for t in times[0]]
                    minutes = lambda t: datetime.strptime(t, '%I:%M %p').hour * 60 + datetime.strptime(t, '%I:%M %p').minute
                    if minutes(end) - minutes(start) > 8 * 60:
                        note = 'Unusual end time printed in the datesheet; confirm with the examination office.'
                else:
                    start = end = ''
                    note = 'Times vary by paper; check the timings in the course details.'
                if '+F15' in subject:
                    subject = subject.split(' (SECTION')[0]
                    note = 'Section/slot text is unclear in the datesheet; confirm your slot with the examination office.'
                result.append(dict(id=0, program=program, semester=entry_semester, branch=entry_branch,
                    date=date.date().isoformat(), start=start, end=end, subject=subject,
                    mode=modes.get(color(cells[0]), ''), exam='ESE · Backlog' if backlog else 'ESE',
                    sourceUrl=SOURCE_URL, sourceSheet=sheet.title,
                    sourceCell=(cells[0].coordinate if len(cells) == 1 else f'{cells[0].coordinate}:{cells[-1].coordinate}'), note=note))
                coverage[sheet.title] += 1
    assert len(coverage) == len(workbook.sheetnames), 'A worksheet was not imported'
    result.sort(key=lambda e: (e['date'], e['start'].endswith('PM'), e['start'], e['program'], e['semester'], e['branch']))
    for index, entry in enumerate(result, 1):
        entry['id'] = index
    (ROOT / 'frontend/src/data/timetable.json').write_text(json.dumps(result, ensure_ascii=False, indent=2) + '\n', encoding='utf-8')
    shutil.copyfile(source, ROOT / 'frontend/public' / SOURCE_URL)
    print(json.dumps({'entries': len(result), 'worksheets': coverage, 'dates': sorted(set(e['date'] for e in result)),
        'notes': [(e['sourceSheet'], e['sourceCell'], e['note']) for e in result if e['note']]}, indent=2))


if __name__ == '__main__':
    extract(Path(sys.argv[1]))
