from pathlib import Path
import hashlib
import json
import re
import subprocess
import sys
import tempfile
import zipfile

out = Path(sys.argv[1]).resolve()
spec = json.loads((out / 'spec.json').read_text())
code = spec['group_type_code']
html = (out / 'demo/index.html').read_text()
with tempfile.TemporaryDirectory() as directory:
    js = Path(directory) / 'demo.js'
    js.write_text(re.search(r'<script>([\s\S]*?)</script>', html)[1])
    subprocess.run(['node', '--check', js], check=True)

def sha(data):
    return hashlib.sha256(data).hexdigest()

files = []
for f in sorted(out.rglob('*')):
    if not f.is_file() or f.name == 'DELIVERY_MANIFEST.json':
        continue
    data = f.read_bytes()
    if f.suffix in ('.json', '.md', '.html', '.xml', '.css', '.java'):
        assert set(re.findall(r'\b(?:v2_|minigame_)[a-z0-9_]+', data.decode())) <= {code}, f
    files.append({'path': f.relative_to(out).as_posix(), 'bytes': len(data), 'sha256': sha(data)})
manifest = dict(version=spec['version'], group_type_code=code, group_type_name=spec['group_type_name'],
                files=files+[{'path': 'DELIVERY_MANIFEST.json', 'sha256': None}])
(out / 'DELIVERY_MANIFEST.json').write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + '\n')
zip_path = out.parent / (code + '.zip')
with zipfile.ZipFile(zip_path, 'w', zipfile.ZIP_DEFLATED) as archive:
    for f in manifest['files']:
        archive.write(out / f['path'], code + '/' + f['path'])
with zipfile.ZipFile(zip_path) as archive:
    assert set(archive.namelist()) == {code + '/' + f['path'] for f in manifest['files']}
    for f in files:
        assert sha(archive.read(code + '/' + f['path'])) == f['sha256']
subprocess.run(['unzip', '-tq', zip_path], check=True)
checksum = out.parent / 'SHA256SUMS.txt'
checksum.write_text(''.join(sha(f.read_bytes()) + '  ' + f.name + '\n' for f in sorted(out.parent.glob('*.zip'))))
print(zip_path)
