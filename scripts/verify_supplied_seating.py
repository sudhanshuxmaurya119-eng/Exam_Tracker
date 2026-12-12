"""Verify ESE room allocations, source links, filters, errors and mobile layout."""
import hashlib
import json
import re
import sys
from pathlib import Path
from urllib.parse import urljoin
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
URL = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:5173/').rstrip('/') + '/'
plans = json.loads((ROOT / 'frontend/src/data/seating-plans.json').read_text())
plan = next(p for p in plans if p['id'] == 'ese-2026-12-14-evening-el201b')
index = json.loads((ROOT / 'frontend/public' / plan['indexUrl']).read_text())
assert len(index['seats']) == 55
assert all(s[2:] == [None, None] for s in index['seats'])
with sync_playwright() as p:
    browser = p.chromium.launch(channel='msedge', headless=True)
    page = browser.new_page(viewport={'width': 375, 'height': 950})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(URL)
    expect(page.locator('#roll-number-input')).to_be_enabled()
    assert page.locator('#exam-filter option').count() == 1 + len({p['date'] for p in plans})
    page.locator('#exam-filter').select_option('2026-12-14')
    page.locator('#shift-filter').select_option('Evening')
    def search(uid):
        page.locator('#roll-number-input').fill(uid)
        page.get_by_role('button', name='Find My Seat', exact=True).click()
    for uid, room, pdfpage in [('202501100800001','C-111',1), ('202501100800024','C-111',1), ('202501100800027','C-214',1), ('202501100800066','C-214',2)]:
        search(uid)
        expect(page.get_by_role('heading', name='Your examination seats')).to_be_visible()
        card = page.locator('article').filter(has_text='EL201B')
        expect(card).to_contain_text(room)
        expect(card).to_contain_text('1:30 PM – 4:30 PM IST · ESE')
        expect(card).to_contain_text('Reporting time: 1:00 PM IST')
        expect(card).to_contain_text('EL201B')
        expect(card).to_contain_text('Not assigned in this plan')
        expect(card).not_to_contain_text('MSE')
        assert card.locator('figure').count() == 0
        expect(card.get_by_role('link')).to_have_attribute('href', re.compile(rf'\.pdf#page={pdfpage}$'))
    response = page.request.get(urljoin(URL, plan['url']))
    assert response.ok
    assert hashlib.sha256(response.body()).digest() == hashlib.sha256((ROOT / 'frontend/public' / plan['url']).read_bytes()).digest()
    search('209999999999999')
    expect(page.get_by_role('heading', name='No matching seat found')).to_be_visible()
    page.locator('#shift-filter').select_option('Morning')
    search('209999999999999')
    expect(page.get_by_role('heading', name='No matching seat found')).to_be_visible()
    page.locator('#shift-filter').select_option('Evening')
    page.locator('#exam-filter').select_option('2026-12-14')
    search(' 202501100800001 ')
    expect(page.get_by_role('heading', name='Your examination seats')).to_be_visible()
    for width in (320, 375, 768, 1440):
        page.set_viewport_size({'width': width, 'height': 950})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), width
    page.set_viewport_size({'width': 375, 'height': 950})
    page.screenshot(path=str(ROOT / 'tmp/email-seating-sync/result-mobile.png'), full_page=True)
    page.locator('#exam-filter').select_option('2026-12-09')
    for uid, room, timing, position in [('202501100300001','H-303','3:30 PM – 4:20 PM','Row 1, Column 1'), ('202501100400001','H-303','12:30 PM – 1:20 PM','Row 1, Column 1'), ('2026D00411C01006','H-306','12:30 PM – 1:20 PM','Row 6, Column 1')]:
        search(uid.lower())
        expect(page.get_by_role('heading', name='Your examination seats')).to_be_visible()
        card = page.locator('article')
        expect(card).to_contain_text(room)
        expect(card).to_contain_text(timing)
        expect(card).to_contain_text(position)
        expect(card.get_by_role('link')).to_have_attribute('href', re.compile(r'hs109l\.xlsx$'))
    search('202501100400326')
    card = page.locator('article')
    expect(card).to_contain_text('Floor 7')
    expect(card).to_contain_text('Row 8, Column 1')
    diagram = card.get_by_role('img', name='Seat map for H-703: row 8, column 1 highlighted', exact=True)
    expect(diagram).to_be_visible()
    expect(diagram.get_by_role("img", name="Smart board at the front of the classroom")).to_be_visible()
    assert diagram.locator('[data-selected="true"]').count() == 1
    expect(diagram.locator('[data-selected="true"] title')).to_have_text('Row 8, Column 1 — Your seat')
    assert diagram.locator('[data-seat]').count() == 36
    assert diagram.locator('rect[stroke-dasharray]').count() == 0
    for width in (320, 375, 768, 1440):
        page.set_viewport_size({'width': width, 'height': 950})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth'), width
        geometry = diagram.evaluate('''(svg) => {
          const vb = svg.viewBox.baseVal;
          const boxes = [...svg.querySelectorAll('[data-seat]')].map(g => {
            const b = g.getBBox(), t = g.transform.baseVal.consolidate().matrix;
            return {x: b.x + t.e, y: b.y + t.f, w: b.width, h: b.height};
          });
          return {
            clipped: boxes.some(b => b.x < 0 || b.y < 0 || b.x + b.w > vb.width || b.y + b.h > vb.height),
            overlap: boxes.some((a, i) => boxes.slice(i + 1).some(b =>
              a.x < b.x + b.w && b.x < a.x + a.w && a.y < b.y + b.h && b.y < a.y + a.h)),
            faces: svg.querySelectorAll('[data-furniture] polygon').length
          };
        }''')
        assert not geometry['clipped'] and not geometry['overlap'], (width, geometry)
        assert geometry['faces'] == 0
    page.set_viewport_size({'width': 375, 'height': 950})
    card.screenshot(path=str(ROOT / 'tmp/email-seating-sync/seat-map-mobile.png'))
    page.locator('#exam-filter').select_option('2026-12-14')
    search('202501100800001')
    page.reload()
    page.route('**/seating-plans/*.json', lambda route: route.abort())
    search('202501100800001')
    expect(page.get_by_text('The seating plans could not be loaded. Please try again.', exact=True)).to_be_visible()
    assert not errors, errors
    browser.close()
print('PASS: 55 explicit room assignments, unsorted IDs, venue boundary, source pages, timings, no match, filters, errors and responsive UI')
