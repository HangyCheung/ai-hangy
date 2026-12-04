from pathlib import Path
import os,sys,subprocess,tempfile,json,hashlib
p=Path(sys.argv[1]);package=sys.argv[2];native=p/'android'
aapt=os.environ['DOWNLOAD_AAPT2'];jar=os.environ['DOWNLOAD_ANDROID_JAR'];javac=str(Path(os.environ['DOWNLOAD_JAVA_HOME'])/'bin/javac')
def run(args):
 r=subprocess.run(args,text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
 if r.returncode:raise RuntimeError(r.stdout)
 return r.stdout
with tempfile.TemporaryDirectory() as folder:
 t=Path(folder);xml=list(native.rglob('*.xml'));run(['xmllint','--noout',*map(str,xml)])
 run([aapt,'compile','--dir',str(native/'res'),'-o',str(t/'res.zip')]);(t/'AndroidManifest.xml').write_text((native/'AndroidManifest.xml').read_text().replace('<manifest ','<manifest package="'+package+'" '))
 run([aapt,'link','-I',jar,'--manifest',str(t/'AndroidManifest.xml'),'--java',str(t/'r'),'-o',str(t/'resources.apk'),str(t/'res.zip')])
 run([javac,'--release','8','-encoding','UTF-8','-cp',jar,'-d',str(t/'classes'),*map(str,(t/'r').rglob('*.java')),*map(str,(native/'java').rglob('*.java'))])
 report={'xmlSyntax':'passed','resourceCompile':'passed','resourceLinkAndMissingReferences':'passed','javaCompile':'passed','gradleAarBuild':'not_run','androidDeviceVisual':'not_run','platformJarSHA256':hashlib.sha256(Path(jar).read_bytes()).hexdigest(),'javaTool':javac,'xmlFiles':len(xml)}
 (p/'docs').mkdir(exist_ok=True);(p/'docs/NATIVE_VALIDATION.json').write_text(json.dumps(report,indent=2)+'\n');print(package+': XML, AAPT2 compile/link and Java compile passed')
