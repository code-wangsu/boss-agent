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
for name in ['interface-polish.js','interface-polish.css']:
    previous=brand/name
    if previous.exists():shutil.copy2(previous,backup/name)
    shutil.copy2(source/name,previous)
text=re.sub(r'interface-polish\.js\?v=[0-9-]+','interface-polish.js?v=20261205-2',text)
destination=brand/'desktop'
destination.mkdir(exist_ok=True)
for name in ['index.html','releases.js']:shutil.copy2(source/name,destination/name)
shutil.copy2(source/'desktop-entry.js',brand/'desktop-entry.js')
loader.write_text(text)
subprocess.check_call(['docker','cp',str(loader),'sdd-workstation-webui-1:/app/backend/open_webui/static/loader.js'])
backend=root/'dispatcher/sdd_local.py'
code=backend.read_text()
anchor="                tools=value.get('tools') or []\n"
if 'A clarification is a valid completed turn' not in code:
    assert anchor in code
    shutil.copy2(backend,backup/'sdd_local.py')
    code=code.replace(anchor,anchor+"                # A clarification is a valid completed turn; wait for the user's next requirement.\n                if not tools and note:\n                    data['summary']=note;update(run_id,'complete',data);return\n",1)
    compile(code,str(backend),'exec')
    backend.write_text(code)
    subprocess.check_call(['docker','restart','sdd-workstation-dispatcher-1'])
print('DESKTOP_DOWNLOAD_ENTRY_INSTALLED',str(backup))
