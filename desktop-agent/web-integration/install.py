from pathlib import Path
from datetime import datetime
import shutil,re,subprocess
root=Path('/opt/sdd-workstation')
source=Path(__file__).resolve().parent
brand=root/'webui-style/brand'
backup=root/'backups'/('desktop-entry-'+datetime.now().strftime('%Y%m%d-%H%M%S'))
backup.mkdir(parents=True)
loader=root/'webui-style/loader.js'
shutil.copy2(loader,backup/'loader.js')
text=loader.read_text()
text=re.sub(r"\s*if\(!document.getElementById\('wangsu-local-code-script'\)\)\{[^\n]*\}\s*",'\n',text)
if 'wangsu-desktop-entry-script' not in text:
    anchor='    rebrand();'
    assert anchor in text
    hook="\n    if(!document.getElementById('wangsu-desktop-entry-script')){const desktop=document.createElement('script');desktop.id='wangsu-desktop-entry-script';desktop.src='/static/wangsu/desktop-entry.js?v=20261205-1';document.head.append(desktop);}\n"
    text=text.replace(anchor,anchor+hook,1)
assert 'local-code.js' not in text, 'Unexpected local script loader; inspect before applying'
destination=brand/'desktop'
destination.mkdir(exist_ok=True)
for name in ['index.html','releases.js']:shutil.copy2(source/name,destination/name)
shutil.copy2(source/'desktop-entry.js',brand/'desktop-entry.js')
loader.write_text(text)
subprocess.check_call(['docker','cp',str(loader),'sdd-workstation-webui-1:/app/backend/open_webui/static/loader.js'])
print('DESKTOP_DOWNLOAD_ENTRY_INSTALLED',str(backup))
