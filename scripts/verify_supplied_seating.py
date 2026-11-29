"""Verify the cleared seating page. Pass a local or deployed website URL."""
import json
import sys
from pathlib import Path
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]
URL = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:5173/').rstrip('/') + '/'
assert json.loads((ROOT / 'frontend/src/data/seating-plans.json').read_text()) == []
assert json.loads((ROOT / 'frontend/src/data/timetable.json').read_text()) == []
assert not list((ROOT / 'frontend/public').rglob('*.pdf'))
assert not list((ROOT / 'frontend/public').rglob('*.zip'))
assert not list((ROOT / 'frontend/public').rglob('*.json'))

with sync_playwright() as p:
    browser = p.chromium.launch(channel='msedge', headless=True)
    page = browser.new_page()
    errors = []
    requests = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.on('request', lambda request: requests.append(request.url))
    page.goto(URL)
    expect(page.get_by_role('heading', name='No seating data available')).to_be_visible()
    expect(page.locator('#roll-number-input')).to_be_disabled()
    expect(page.locator('#exam-filter')).to_be_disabled()
    assert page.locator('#exam-filter option').count() == 1
    expect(page.get_by_role('button', name='Find My Seat', exact=True)).to_be_disabled()
    assert page.get_by_role('navigation', name='Main navigation').get_by_role('link').count() == 2
    expect(page.locator('footer')).to_contain_text('Made By Sudhanshu')
    assert not any('/api/v1/' in request for request in requests)
    for width in (320, 375, 768, 1440):
        page.set_viewport_size({'width': width, 'height': 950})
        assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors, errors
    browser.close()
print('PASS: records and documents removed, lookup disabled, date list empty, navigation and responsive layout verified')
