import os
from pathlib import Path
import subprocess,tempfile,json,os
p=Path(os.environ.get("SEARCH_FEEDBACK_OUT",str(Path(__file__).resolve().parents[4]/"output/search-feedback-delivery/v2_search_feedback")))
aapt=os.environ.get("DOWNLOAD_AAPT2","aapt2")
jar=os.environ.get("DOWNLOAD_ANDROID_JAR")
if not jar:
 raise SystemExit("Set DOWNLOAD_ANDROID_JAR to the Android SDK platform android.jar")
java_home=os.environ.get("DOWNLOAD_JAVA_HOME") or os.environ.get("JAVA_HOME")
javac=str(Path(java_home)/"bin/javac") if java_home else "javac"
def run(a):
 r=subprocess.run(a,text=True,stdout=subprocess.PIPE,stderr=subprocess.STDOUT)
 if r.returncode:raise RuntimeError(r.stdout)
 return r.stdout
with tempfile.TemporaryDirectory() as t:
 t=Path(t);native=p/"android"
 run(["xmllint","--noout",*map(str,native.rglob("*.xml"))])
 run([aapt,"compile","--dir",str(native/"res"),"-o",str(t/"res.zip")])
 (t/"AndroidManifest.xml").write_text((native/"AndroidManifest.xml").read_text().replace("<manifest ",'<manifest package="com.lenovo.delivery.searchfeedback" '))
 run([aapt,"link","-I",jar,"--manifest",str(t/"AndroidManifest.xml"),"--java",str(t/"r"),"-o",str(t/"res.apk"),str(t/"res.zip")])
 run([javac,"--release","8","-encoding","UTF-8","-cp",jar,"-d",str(t/"classes"),*map(str,(t/"r").rglob("*.java")),*map(str,native.rglob("*.java"))])
 (p/"docs").mkdir(exist_ok=True)
 (p/"docs/NATIVE_VALIDATION.json").write_text(json.dumps({"xmlSyntax":"passed","resourceCompile":"passed","resourceLinkAndMissingReferences":"passed","javaCompile":"passed","gradleAarBuild":"not_run","androidDeviceVisual":"not_run"},indent=2))
 print("XML, AAPT2 compile/link, generated R and Java compilation passed")
