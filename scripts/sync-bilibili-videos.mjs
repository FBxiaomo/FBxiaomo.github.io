#!/usr/bin/env node
// 抓取 src/data/videos.ts 里所有 B 站视频的标题 / 封面 / 时长，
// 写进 src/data/bilibili-videos.snapshot.json。
// 封面只存 B 站图片的 URL，不下载文件（卡片渲染时带 no-referrer 防防盗链）。
// 用法：pnpm sync:videos
// 想加新视频：先在 src/data/videos.ts 补一条（bvid + desc），再跑一次本脚本。

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { videos } from '../src/data/videos.ts';

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const snapshotFile = path.join(root, 'src', 'data', 'bilibili-videos.snapshot.json');

let existing = {};
try {
  existing = JSON.parse(fs.readFileSync(snapshotFile, 'utf8'));
} catch {
  // 快照还不存在 → 全新生成
}

const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0 Safari/537.36';

const fetchedAt = new Date().toISOString();
const next = { ...existing };
let failed = 0;

for (const { bvid } of videos) {
  try {
    const res = await fetch(`https://api.bilibili.com/x/web-interface/view?bvid=${bvid}`, {
      headers: { 'User-Agent': UA, Accept: 'application/json' },
      signal: AbortSignal.timeout(10000),
    });
    if (!res.ok) throw new Error(`B 站接口返回 ${res.status}`);
    const json = await res.json();
    const data = json?.data;
    if (json?.code !== 0 || !data?.pic) throw new Error(`没拿到视频信息：${json?.message ?? '未知错误'}`);

    next[bvid] = {
      title: data.title ?? '',
      cover: String(data.pic).replace(/^http:/, 'https:'),
      duration: typeof data.duration === 'number' ? data.duration : undefined,
      pubdate: data.pubdate ? new Date(data.pubdate * 1000).toISOString() : undefined,
      fetchedAt,
    };
    console.log(`✓ ${bvid}《${data.title}》`);
  } catch (err) {
    failed++;
    console.warn(`✗ ${bvid} 抓取失败：${err.message}${existing[bvid] ? '，沿用旧快照' : ''}`);
  }
}

const missing = videos.filter((v) => !next[v.bvid]).map((v) => v.bvid);
if (missing.length) console.warn(`注意：${missing.join('、')} 没有快照数据，对应卡片暂时没有封面。`);

fs.writeFileSync(snapshotFile, JSON.stringify(next, null, 2) + '\n');
console.log(`已写入 ${path.relative(root, snapshotFile)}${failed ? `（${failed} 个失败）` : ''}`);
