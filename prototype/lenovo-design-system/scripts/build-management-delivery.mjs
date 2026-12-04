#!/usr/bin/env node
// 完整交付：构建六个我的相关模块，不触发全站回归。
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {execFileSync} from 'node:child_process';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
for(const file of ['build-mine-storage-delivery.mjs','build-download-manager-delivery.mjs','build-management-extras.mjs','finalize-management-delivery.mjs'])execFileSync(process.execPath,[path.join(root,'scripts',file)],{cwd:root,stdio:'inherit'});
