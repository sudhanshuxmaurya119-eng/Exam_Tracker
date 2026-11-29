"""Verify the cleared timetable through the normal navigation entry point."""
import sys
from playwright.sync_api import sync_playwright, expect

URL = (sys.argv[1] if len(sys.argv) > 1 else 'http://127.0.0.1:5173/').rstrip('/') + '/'
with sync_playwright() as p:
    browser = p.chromium.launch(channel='msedge', headless=True)
    page = browser.new_page(viewport={'width': 375, 'height': 950})
    errors = []
    page.on('pageerror', lambda error: errors.append(str(error)))
    page.goto(URL)
    page.get_by_role('link', name='Timetable', exact=True).click()
    expect(page.get_by_role('heading', name='No exam timetable available')).to_be_visible()
    assert page.locator('table, article').count() == 0
    assert page.get_by_role('link', name='Official datesheet (PDF)').count() == 0
    assert page.locator('#timetable-search').count() == 0
    assert 'November 2026' not in page.locator('body').inner_text()
    page.reload()
    expect(page.get_by_role('heading', name='No exam timetable available')).to_be_visible()
    page.get_by_role('link', name='Find My Seat', exact=True).click()
    expect(page.get_by_role('heading', name='No seating data available')).to_be_visible()
    assert page.evaluate('document.documentElement.scrollWidth <= innerWidth')
    assert not errors, errors
    browser.close()
print('PASS: empty timetable, previous datesheet removed, navigation and refresh verified')
