"""Validate the Android version or prepare a new release locally."""
from pathlib import Path
import xml.etree.ElementTree as ET
import json, re, sys, os

os.chdir(Path(__file__).resolve().parents[1])
manifest = Path('android/AndroidManifest.xml')
text = manifest.read_text()
root = ET.fromstring(text)
ns = '{http://schemas.android.com/apk/res/android}'
name = root.attrib[ns+'versionName']
code = int(root.attrib[ns+'versionCode'])

def parts(version):
    if not re.fullmatch(r'(?:0|[1-9][0-9]{0,5})(?:\.(?:0|[1-9][0-9]{0,5})){2}', version):
        raise SystemExit('Se requiere una versión X.Y.Z')
    return tuple(map(int,version.split('.')))

parts(name)
if root.attrib['package'] != 'com.cocinastudio.studio2' or code < 8:
    raise SystemExit('Identificador o código de versión no válido')
if len(sys.argv)==2:
    new = sys.argv[1]
    if parts(new)<=parts(name):
        raise SystemExit('La versión debe aumentar')
    changes = {}
    for path in map(Path,['package.json','package-lock.json']):
        obj=json.loads(path.read_text())
        obj['version']=new
        if 'packages' in obj:
            obj['packages']['']['version']=new
        changes[path]=json.dumps(obj,indent=2,ensure_ascii=False)+'\n'
    for path in map(Path,['web/main.js','README.md']):
        changes[path]=path.read_text().replace(name,new)
    changes[manifest]=text.replace('versionName="'+name+'"','versionName="'+new+'"').replace('versionCode="'+str(code)+'"','versionCode="'+str(code+1)+'"')
    for path,data in changes.items():
        path.write_text(data)
    name=new
if json.loads(Path('package.json').read_text())['version']!=name or 'Cocina Studio '+name+' · GitHub' not in Path('web/main.js').read_text():
    raise SystemExit('Las versiones de Android y del editor no coinciden')
print(name)
