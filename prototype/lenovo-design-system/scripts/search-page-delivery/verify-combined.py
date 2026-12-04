from pathlib import Path
import tempfile,sys,shutil,hashlib,json,os,subprocess
release=Path(sys.argv[1]).resolve();a=release/'v2_search_page';b=release/('v2_search_empty_feedback' if (release/'v2_search_empty_feedback').exists() else 'v2_search_feedback');extra='com.lenovo.delivery.searchempty' if b.name=='v2_search_empty_feedback' else 'com.lenovo.delivery.searchfeedback'
def run(args):
 r=subprocess.run(args,text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
 if r.returncode:raise RuntimeError(r.stdout)
 return r.stdout
with tempfile.TemporaryDirectory() as folder:
 t=Path(folder);res=t/'res';res.mkdir();shared=[]
 for source in [a,b]:
  for f in (source/'android/res').rglob('*'):
   if not f.is_file():continue
   relative=f.relative_to(source/'android/res');dest=res/relative;dest.parent.mkdir(parents=True,exist_ok=True)
   if dest.exists():
    if dest.read_bytes()==f.read_bytes():shared.append(str(relative));continue
    if relative.parts[0].startswith('values'):dest=dest.with_name(source.name+'_'+dest.name)
    else:raise RuntimeError('Conflicting resource: '+str(relative))
   shutil.copyfile(f,dest)
 manifest=t/'AndroidManifest.xml';manifest.write_text('<manifest xmlns:android="http://schemas.android.com/apk/res/android" package="com.lenovo.delivery.searchpage"><uses-sdk android:minSdkVersion="23" android:targetSdkVersion="35"/></manifest>')
 aapt=os.environ['DOWNLOAD_AAPT2'];jar=os.environ['DOWNLOAD_ANDROID_JAR'];javac=str(Path(os.environ['DOWNLOAD_JAVA_HOME'])/'bin/javac')
 run([aapt,'compile','--dir',str(res),'-o',str(t/'res.zip')]);run([aapt,'link','-I',jar,'--manifest',str(manifest),'--java',str(t/'r'),'--extra-packages',extra,'-o',str(t/'resources.apk'),str(t/'res.zip')])
 run([javac,'--release','8','-encoding','UTF-8','-cp',jar,'-d',str(t/'classes'),*map(str,(t/'r').rglob('*.java')),*map(str,(a/'android/java').rglob('*.java')),*map(str,(b/'android/java').rglob('*.java'))])
 report={'combinedResourceCompile':'passed','combinedResourceLink':'passed','combinedJavaCompile':'passed','duplicateLayouts':'identical content; safely deduplicated','sharedLayouts':shared,'runtimeVisual':'not_run'}
 for p in [a,b]:(p/'docs/COMBINED_NATIVE_VALIDATION.json').write_text(json.dumps(report,indent=2)+'\n')
 print('Combined resources and Java compile passed')
