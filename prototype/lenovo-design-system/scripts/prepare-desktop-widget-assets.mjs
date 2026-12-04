// 仅处理桌面小部件的 3× PNG：保留原图，候选未达质量或改变透明边缘则回退无损。
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { createHash } from "node:crypto";
import { spawnSync } from "node:child_process";
import sharp from "sharp";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const sourceDir = path.join(root, "assets-source/desktop-widgets");
const outputDir = path.join(root, "public/device-preview/widgets");
const manifest = JSON.parse(await fs.readFile(path.join(sourceDir, "manifest.json"), "utf8"));
const temp = await fs.mkdtemp(path.join(os.tmpdir(), "desktop-widget-compression-"));
const report = [];
const hash = (buffer) => createHash("sha256").update(buffer).digest("hex");
await fs.mkdir(outputDir, { recursive: true });
try {
  for (const asset of [...manifest.assets, ...manifest.padAssets]) {
    const input = path.join(sourceDir, asset.file);
    const output = path.join(outputDir, asset.file);
    const candidate = path.join(temp, asset.file);
    const original = await fs.readFile(input);
    const sourceMeta = await sharp(original).metadata();
    if (sourceMeta.width !== asset.width * manifest.scale || sourceMeta.height !== asset.height * manifest.scale) throw new Error(asset.id + ": 源图不是 3×");
    const run = spawnSync(process.env.PNGDEER_BIN || "pngdeer", [input, "-o", candidate, "--target", "90"], { encoding: "utf8" });
    const resultLine = [run.stdout, run.stderr].join("\n").split("\n").findLast((line) => line.trim().startsWith("{"));
    const quality = resultLine ? JSON.parse(resultLine) : null;
    let method = "sharp-lossless";
    if (run.status === 0 && quality?.miss === false && quality.score >= 90) {
      const candidateMeta = await sharp(candidate).metadata();
      const sourceAlpha = await sharp(original).ensureAlpha().extractChannel(3).raw().toBuffer();
      const candidateAlpha = await sharp(candidate).ensureAlpha().extractChannel(3).raw().toBuffer();
      if (candidateMeta.width === sourceMeta.width && candidateMeta.height === sourceMeta.height && sourceAlpha.equals(candidateAlpha) && (await fs.stat(candidate)).size < original.length) {
        await fs.copyFile(candidate, output);
        method = "pngdeer";
      }
    }
    if (method === "sharp-lossless") {
      await sharp(original).png({ palette: false, compressionLevel: 9, adaptiveFiltering: true }).toFile(output);
      const before = await sharp(original).ensureAlpha().raw().toBuffer();
      const after = await sharp(output).ensureAlpha().raw().toBuffer();
      if (!before.equals(after)) throw new Error(asset.id + ": 无损回退像素发生变化");
      if ((await fs.stat(output)).size >= original.length) { await fs.writeFile(output, original); method = "original"; }
    }
    const compressed = await fs.readFile(output);
    report.push({ id: asset.id, nodeId: asset.nodeId, file: asset.file, scale: manifest.scale, width: sourceMeta.width, height: sourceMeta.height, method, target: 90, candidateScore: quality?.score ?? null, candidateMiss: quality?.miss ?? null, sourceBytes: original.length, outputBytes: compressed.length, sourceSha256: hash(original), outputSha256: hash(compressed) });
  }
  await fs.writeFile(path.join(outputDir, "compression-report.json"), JSON.stringify(report, null, 2) + "\n");
  console.log(JSON.stringify(report.map(({ id, method, sourceBytes, outputBytes, candidateScore }) => ({ id, method, sourceBytes, outputBytes, candidateScore }))));
} finally {
  await fs.rm(temp, { recursive: true, force: true });
}
