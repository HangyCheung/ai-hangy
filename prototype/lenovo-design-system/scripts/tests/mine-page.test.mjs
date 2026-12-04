import test from 'node:test';
import assert from 'node:assert/strict';
import { sameUpdateVersion, reconcileIgnoredUpdates, maskAccount, systemUpdateSamples, updatePreviewLimit, updateDisplayCount, updateDownloadMb, updateBatchDownloadMb, formatCleanupSize, cleanupSummary, unusedAppCandidates, isLowStorage } from '../../src/mine-page-data.js';

test('手机号与邮箱使用确认的脱敏格式', () => {
  assert.equal(maskAccount('15612348888'), '156****8888');
  assert.equal(maskAccount('15312341287'), '153****1287');
  for (const [account, masked] of [
    ['terryfox0505@qq.com', 'ter******505@qq.com'],
    ['terryfox@qq.com', 't******x@qq.com'],
    ['terry@qq.com', 't***y@qq.com'],
    ['ty@qq.com', 't*@qq.com'],
    ['t@qq.com', '*@qq.com'],
    ['hangyu@example.com', 'h****u@example.com'],
  ]) {
    assert.equal(maskAccount(account), masked);
  }
});

test('更新显示封顶99，不截断实际列表', () => {
  const apps = Array.from({ length: 100 }, (_, id) => ({ id }));
  assert.equal(updateDisplayCount(apps), 99);
  assert.equal(apps.length, 100);
  assert.equal(updateDisplayCount(apps.slice(0, 1)), 1);
});

test('批量更新总下载量优先计入省流量差分包大小', () => {
  const mb = 1024 * 1024;
  // 没有差分包数据时按整包 10% 估算，并限制在 2–30MB。
  assert.equal(updateDownloadMb({ sizeBytes: 100 * mb }), 10);
  assert.equal(updateDownloadMb({ sizeBytes: 10 * mb }), 2);
  assert.equal(updateDownloadMb({ sizeBytes: 1024 * mb }), 30);
  // 显式下发本次下载字节数时，直接使用差分包大小，不再按整包估算。
  assert.equal(updateDownloadMb({ sizeBytes: 100 * mb, diffSizeBytes: 6 * mb }), 6);
  assert.equal(updateDownloadMb({ updateDownloadBytes: 3 * mb, patchSizeBytes: 1 * mb }), 3);
  assert.equal(updateBatchDownloadMb([
    { diffSizeBytes: 5 * mb },
    { sizeBytes: 50 * mb },
  ]), 10);
  // 系统应用样例没有包体大小，也必须有稳定的正数下载量。
  const systemMb = updateDownloadMb({ appId: '535886823', name: 'Chrome' });
  assert.ok(systemMb >= 8 && systemMb <= 20);
  // 忽略或安装完成只移除对应应用，剩余批次的总量按同一应用的固定值递减。
  const batch = [{ appId: 'a' }, { appId: 'b' }, { appId: 'c' }];
  assert.equal(updateBatchDownloadMb(batch.slice(1)), updateBatchDownloadMb(batch) - updateDownloadMb(batch[0]));
});

test('推荐集合与近30天列表同源，先汇总再格式化容量', () => {
  const apps = Array.from({ length: 12 }, (_, id) => ({ id }));
  const recommended = unusedAppCandidates(apps);
  assert.deepEqual(recommended.map(app => app.id), [3, 4, 5]);
  assert.deepEqual(cleanupSummary(recommended), { count: 3, size: '758 MB' });
  assert.equal(formatCleanupSize(1023.9), '1023 MB');
  assert.equal(formatCleanupSize(1024), '1.00 GB');
  assert.equal(formatCleanupSize(1536), '1.50 GB');
  assert.equal(cleanupSummary([{ __sizeMb: 511.9 }, { __sizeMb: 512.1 }]).size, '1.00 GB');
});

test('按原始存储容量判断低于20%，恰好20%不高亮', () => {
  assert.equal(isLowStorage({ totalGb: 256, usedGb: 204.8 }), false);
  assert.equal(isLowStorage({ totalGb: 256, usedGb: 204.81 }), true);
  assert.equal(isLowStorage({ totalGb: 256, usedGb: 204.79 }), false);
});

test('更新分组按设备平分额度，不因少量数据补给另一组', () => {
  for (const [columns, single, dual] of [[1, 4, 2], [2, 12, 6], [3, 6, 3]]) {
    assert.equal(updatePreviewLimit(columns, 1), single);
    assert.equal(updatePreviewLimit(columns, 2), dual);
    assert.equal(Math.min(1, dual), 1);
    assert.equal(Math.min(20, dual), dual);
  }
  assert.equal(systemUpdateSamples.length, 8);
  assert.equal(new Set(systemUpdateSamples.map(app => app.appId)).size, 8);
  assert.ok(systemUpdateSamples.every(app => app.updateGroup === 'system'));
});

test('忽略仅对当前版本生效，旧无版本记录失效，新版本重新进入候选', () => {
  const current = { appId: 'a', updateVersion: '2', updateGroup: 'system' };
  assert.equal(sameUpdateVersion(current, { ...current }), true);
  assert.equal(sameUpdateVersion(current, { ...current, updateVersion: '3' }), false);
  assert.deepEqual(reconcileIgnoredUpdates([{ appId: 'a' }, current, { ...current }], [current]), [current]);
  assert.deepEqual(reconcileIgnoredUpdates([current], [{ ...current, updateVersion: '3' }]), []);
  assert.deepEqual(reconcileIgnoredUpdates(JSON.parse(JSON.stringify([current])), [current]), [current]);
});
