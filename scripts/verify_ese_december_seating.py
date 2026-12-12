"""Browser checks for each imported December ESE session."""
import json,sys,hashlib,re
from pathlib import Path
from playwright.sync_api import sync_playwright,expect
R=Path(__file__).resolve().parents[1];base=(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:5191/').rstrip('/')+'/'
plans=[p for p in json.loads((R/'frontend/src/data/seating-plans.json').read_text()) if p['id'].endswith('-roomwise')]
assert len(plans)==22 and sum(p['seatCount'] for p in plans)==25630
with sync_playwright() as pw:
 b=pw.chromium.launch(channel='msedge',headless=True);page=b.new_page(viewport={'width':375,'height':950});page.goto(base)
 for p in plans:
  idx=json.loads((R/'frontend/public'/p['indexUrl']).read_text());s=idx['seats'][0];room=idx['rooms'][s[1]]
  page.locator('#exam-filter').select_option(p['date']);page.locator('#shift-filter').select_option(p['shift']);page.locator('#roll-number-input').fill(s[0]);page.get_by_role('button',name='Find My Seat',exact=True).click()
  card=page.locator('article').filter(has=page.locator(f'a[href*="{p["id"]}.pdf"]'))
  expect(card).to_be_visible();expect(card).to_contain_text(room['room']);expect(card).to_contain_text(f'Row {s[2]}, Column {s[3]}');expect(card.get_by_role('link')).to_have_attribute('href',re.compile(rf'#page={room["page"]}$'))
  response=page.request.get(base+p['url']);assert response.ok and hashlib.sha256(response.body()).digest()==hashlib.sha256((R/'frontend/public'/p['url']).read_bytes()).digest()
  assert page.evaluate('document.documentElement.scrollWidth<=innerWidth')
 page.screenshot(path=str(R/'tmp/email-seating-sync/ese-mobile.png'),full_page=True)
 b.close()
print('PASS: all 22 ESE sessions, exact seats, PDF hashes/pages and mobile layout')
