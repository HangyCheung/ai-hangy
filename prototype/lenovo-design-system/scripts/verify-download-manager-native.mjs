#!/usr/bin/env node
// 模块原生编译验证；不安装 SDK、不修改宿主项目。
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { spawnSync } from 'node:child_process';
import { pathToFileURL } from 'node:url';

export function verifyNative(packageRoot,{namespace='com.lenovo.downloadmanager',binder='DownloadManagerBinder.kt',project='download-manager'}={}) {
  const required = ['DOWNLOAD_AAPT2','DOWNLOAD_ANDROID_JAR','DOWNLOAD_JAVA_HOME','DOWNLOAD_KOTLIN_HOME'];
  for (const key of required) if (!process.env[key]) throw new Error(`原生编译验证需要设置 ${key}，或在 Android 工程运行 ./gradlew assembleRelease`);
  const native = path.join(packageRoot,'android');
  const temp = fs.mkdtempSync(path.join(os.tmpdir(),'download-native-check-'));
  const log = [];
  const run = (bin,args,env=process.env) => {
    const result=spawnSync(bin,args,{encoding:'utf8',env});
    const output=(result.stdout||'')+(result.stderr||'');
    if(result.status!==0)throw new Error(`${path.basename(bin)} 失败\n${output}`);
    if(output.trim())log.push(output.trim()); return output;
  };
  try {
    const aapt=process.env.DOWNLOAD_AAPT2, jar=process.env.DOWNLOAD_ANDROID_JAR;
    const java=process.env.DOWNLOAD_JAVA_HOME, kotlin=process.env.DOWNLOAD_KOTLIN_HOME;
    const versions={aapt2:run(aapt,['version']).trim(),java:run(path.join(java,'bin/javac'),['-version']).trim(),compileSdk:35,kotlin:'2.0.21'};
    const manifest=path.join(temp,'AndroidManifest.xml');
    fs.writeFileSync(manifest,fs.readFileSync(path.join(native,'AndroidManifest.xml'),'utf8').replace('<manifest ','<manifest package="'+namespace+'" '));
    const resources=path.join(temp,'resources.zip'), rJava=path.join(temp,'r-java'), classes=path.join(temp,'classes');
    run(aapt,['compile','--dir',path.join(native,'res'),'-o',resources]);
    run(aapt,['link','-I',jar,'--manifest',manifest,'--java',rJava,'-o',path.join(temp,'resource-check.apk'),resources]);
    run(path.join(java,'bin/javac'),['-cp',jar,'-d',classes,path.join(rJava,...namespace.split('.'),'R.java')]);
    run(path.join(kotlin,'bin/kotlinc'),[path.join(native,'kotlin',binder),'-classpath',jar+path.delimiter+classes,'-jvm-target','17','-d',path.join(temp,'binder.jar')],{...process.env,JAVA_HOME:java});
    let gradleAarBuild='not_run',aar=null;
    if(process.env.DOWNLOAD_ANDROID_SDK) {
      const output=run(path.join(native,'gradlew'),['-p',native,'assembleRelease','--no-daemon'],{...process.env,JAVA_HOME:java,ANDROID_HOME:process.env.DOWNLOAD_ANDROID_SDK});
      if(!output.includes('BUILD SUCCESSFUL'))throw new Error('Gradle 未返回构建成功');
      const built=path.join(native,'build/outputs/aar/'+project+'-release.aar');
      const target=path.join(native,'artifacts/'+project+'-release.aar');
      fs.mkdirSync(path.dirname(target),{recursive:true}); fs.copyFileSync(built,target);
      aar='android/artifacts/'+project+'-release.aar'; gradleAarBuild=true;
      fs.rmSync(path.join(native,'build'),{recursive:true,force:true});fs.rmSync(path.join(native,'.gradle'),{recursive:true,force:true});fs.rmSync(path.join(native,'.kotlin'),{recursive:true,force:true});
    }
    return {aapt2Compile:true,aapt2Link:true,generatedRJavaCompile:true,kotlinCompile:true,gradleAarBuild,aar,deviceVisualAcceptance:'not_run',versions,log};
  } finally {fs.rmSync(temp,{recursive:true,force:true});}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(path.resolve(process.argv[1])).href) {
  const packageRoot=path.resolve(process.argv[2]||'generated/packages/v2_download_manager');
  console.log(JSON.stringify(verifyNative(packageRoot),null,2));
}
