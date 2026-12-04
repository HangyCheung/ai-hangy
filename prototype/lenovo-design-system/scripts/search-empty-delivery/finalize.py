from pathlib import Path
import sys,json,hashlib,zipfile,subprocess,re
release=Path(sys.argv[1]).resolve();code='v2_search_empty_feedback';p=release/code
def sha(f):return hashlib.sha256(f.read_bytes()).hexdigest()
report=json.loads((p/'docs/OFFLINE_VALIDATION.json').read_text());report['staticClosure']='passed'
for f in (p/'demo').glob('*.html'):
 s=f.read_text();assert not re.search(r'<script[^>]+src=|<link[^>]+href=',s)
 assert not re.search(r'url\(["\']?(?:https?:|/)',s)
 js=re.search(r'<script>([\s\S]*?)</script>',s)[1];temp=release/'syntax-check.js';temp.write_text(js);subprocess.run(['node','--check',str(temp)],check=True);temp.unlink()
 assert report['htmlSHA256'][f.name]==sha(f)
(p/'docs/OFFLINE_VALIDATION.json').write_text(json.dumps(report,ensure_ascii=False,indent=2)+'\n')
for f in p.rglob('*'):
 if f.is_file() and f.suffix in ['.md','.json','.xml','.html','.java']:
  assert not (set(re.findall(r'\b(?:v2_|minigame_)[a-z0-9_]+',f.read_text()))-{code}),f
files=[{'path':str(f.relative_to(p)),'bytes':f.stat().st_size,'sha256':sha(f)} for f in sorted(p.rglob('*')) if f.is_file() and f.name!='DELIVERY_MANIFEST.json']
(p/'DELIVERY_MANIFEST.json').write_text(json.dumps({'group_type_code':code,'group_type_name':'V2-搜索缺省反馈','version':'1.0.0','files':files+[{'path':'DELIVERY_MANIFEST.json','sha256':None,'note':'self-reference excluded'}]},ensure_ascii=False,indent=2)+'\n')
archive=release/(code+'.zip')
with zipfile.ZipFile(archive,'w',zipfile.ZIP_DEFLATED) as z:
 for f in sorted(p.rglob('*')):
  if f.is_file():z.write(f,code+'/'+str(f.relative_to(p)))
with zipfile.ZipFile(archive) as z:
 assert z.testzip() is None
 for f in files:assert hashlib.sha256(z.read(code+'/'+f['path'])).hexdigest()==f['sha256']
subprocess.run(['unzip','-tq',str(archive)],check=True)
(release/'SHA256SUMS.txt').write_text(''.join(sha(f)+'  '+f.name+'\n' for f in sorted(release.glob('*.zip'))))
(release/'README.md').write_text('''# 搜索交付 · 范围修正 · 2026-11-24

1. v2_search_page.zip：搜索入口、搜索前、搜索中、搜索结果，以及当前底部状态控件。
2. v2_search_empty_feedback.zip：普通未找到、暂停维护、敏感应用三个缺省状态。

不包含“去反馈”弹窗表单包。现有去反馈按钮只留宿主接入回调。历史目录里的旧反馈表单ZIP不属于本次交付。

两包均含Demo、Android XML/Java、Tokens、规范、文件指纹与验证记录。资源编译链接与Java编译通过；Android设备视觉和宿主字体未验收。file协议直接打开受浏览器安全策略限制，已分别记录静态自包含与本地HTTP功能检查，不能互相替代。
''')
print(archive,archive.stat().st_size,'bytes',len(files)+1,'files')
