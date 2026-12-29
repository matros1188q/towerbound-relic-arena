from playwright.sync_api import sync_playwright
from pathlib import Path
import sys
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=sys.argv[1],headless=True,args=['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']);page=browser.new_page(viewport={'width':440,'height':956},is_mobile=True,has_touch=True);page.set_content('<!doctype html><html lang="ru"><head><title>Fixture</title></head><body><button></button></body></html>');page.add_script_tag(path=str(Path('axe-for-browser.js').resolve()));r=page.evaluate('async()=>await axe.run(document,{runOnly:["button-name"]})');assert any(v['id']=='button-name' for v in r['violations']);page.get_by_role('button').evaluate('(b)=>b.textContent="Начать бой"');r=page.evaluate('async()=>await axe.run(document,{runOnly:["button-name"]})');assert not r['violations'];print('PASS Axe real Chromium catches and clears missing button name at mobile viewport');browser.close()
