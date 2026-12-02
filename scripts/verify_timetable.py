"""Check ESE filtering, subject-specific timings, download and mobile UI."""
import hashlib
import json
import re
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
URL = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:5173/').rstrip('/') + '/'
entries = json.loads((ROOT / 'frontend/src/data/timetable.json').read_text(encoding='utf8'))
assert len(entries) == 544
assert len(set(e['page'] for e in entries)) == 23
assert all(e['date'].startswith('2026-12-') and e['exam'].startswith('ESE') for e in entries)
assert min(e['date'] for e in entries) == '2026-12-14'
assert max(e['date'] for e in entries) == '2026-12-31'
with sync_playwright() as p:
    browser = p.chromium.launch(channel='msedge', headless=True)
    page = browser.new_page(viewport={'width': 375, 'height': 950})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(URL)
    page.get_by_role('link', name='Timetable', exact=True).click()
    expect(page.get_by_role('status')).to_contain_text('544 exam entries')
    source = page.get_by_role('link', name='Official datesheet (PDF)', exact=True)
    response = page.request.get(source.evaluate('(link) => link.href'))
    assert response.ok
    assert hashlib.sha256(response.body()).digest() == hashlib.sha256((ROOT / 'frontend/public/ese-datesheet-december-2026-final.pdf').read_bytes()).digest()
    page.get_by_label('Programme', exact=True).select_option('B.Tech')
    page.get_by_label('Semester', exact=True).select_option('III')
    page.get_by_label('Branch / Specialisation', exact=True).select_option('CSAIML')
    expect(page.get_by_role('status')).to_contain_text('8 exam entries')
    page.get_by_label('Search timetable', exact=True).fill('AI103E')
    expect(page.get_by_role('heading', name='No exams match your filters')).to_be_visible()
    page.get_by_label('Search timetable', exact=True).fill('HS111L')
    expect(page.get_by_role('status')).to_contain_text('1 exam entry')
    card = page.locator('article:visible')
    expect(card.locator('time')).to_have_attribute('datetime', '2026-12-23')
    expect(card).to_contain_text('9:30 AM – 4:30 PM IST')
    expect(card.get_by_role('link')).to_have_attribute('href', re.compile(r'final\.pdf#page=19$'))
    page.get_by_label('Exam date', exact=True).select_option('2026-12-14')
    expect(page.get_by_role('heading', name='No exams match your filters')).to_be_visible()
    page.get_by_role('button', name='Clear filters').click()
    page.get_by_label('Programme', exact=True).select_option('B.Pharma')
    page.get_by_label('Semester', exact=True).select_option('II')
    expect(page.get_by_role('status')).to_contain_text('3 exam entries')
    expect(page.locator('article:visible').first).to_contain_text('Backlog')
    page.get_by_role('button', name='Clear filters').click()
    page.get_by_label('Search timetable', exact=True).fill('26AS108HSL')
    expect(page.locator('article:visible')).to_contain_text('Unusual end time printed')
    page.get_by_label('Search timetable', exact=True).fill('AI201B')
    for width in (320, 375, 768, 1440):
        page.set_viewport_size({'width': width, 'height': 950})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), width
        assert (page.locator('article:visible').count() > 0 if width < 768 else page.locator('table:visible').count() == 1)
    page.set_viewport_size({'width': 375, 'height': 950})
    page.screenshot(path=str(ROOT / 'tmp/ese-timetable-mobile.png'), full_page=True)
    page.reload()
    expect(page.get_by_role('status')).to_contain_text('544 exam entries')
    page.get_by_role('link', name='Find My Seat', exact=True).click()
    expect(page.get_by_role('heading', name='No seating data available')).to_be_visible()
    assert not errors, errors
    browser.close()
print('PASS: ESE entries, search, filters, special timings, PDF download, responsive layout and navigation')
