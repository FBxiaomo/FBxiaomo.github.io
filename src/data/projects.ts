// ============================================================
//  作品 / 项目卡片
//  href 可以是外链（https://...）也可以是站内路径（/xxx/）
//  external: true 时会在新标签页打开，并显示 ↗ 图标
//
//  B 站视频在 videos.ts 里维护（只填 BV 号和一句话介绍），
//  标题 / 封面 / 时长由 pnpm sync:videos 自动抓取，
//  存进 bilibili-videos.snapshot.json（封面只存 URL），由本文件合并。
// ============================================================

import { videos } from './videos';
import videoSnapshot from './bilibili-videos.snapshot.json';

export type Project = {
  name: string;
  desc: string;
  href: string;
  tags?: string[];
  status?: 'active' | 'wip' | 'archived';
  external?: boolean;
  /** 首页默认显示，设为 false 则仅在作品页显示 */
  featured?: boolean;
  /** 封面图：/images/xxx.jpg 或远程 URL（B 站封面即远程 URL，渲染时自动带 no-referrer 防防盗链）。留空会自动用暖色渐变兜底 */
  cover?: string;
  /** 悬停浮层和弹窗里的大图；不设就用 cover。适合给 logo 类封面单独配一张页面截图 */
  preview?: string;
  /** 视频类作品：作品页单独归到「视频」一组 */
  kind?: 'video';
  /** 视频时长（秒），封面右下角的角标 */
  duration?: number;
  /** 作品（工具或视频均可）在关于页轨道里替换的概念卡标题（见 AboutOrbit 的 cards 列表） */
  orbit?: string;
};

export const statusLabel = { active: '维护中', wip: '开发中', archived: '已归档' } as const;

/** 秒 → m:ss，视频封面右下角的时长角标 */
export function formatDuration(sec: number): string {
  return `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;
}

/** sync:videos 写进快照的每条视频信息 */
interface VideoSnapshotEntry {
  title: string;
  cover: string;
  duration?: number;
  pubdate?: string;
  fetchedAt: string;
}

const snapshot = videoSnapshot as Record<string, VideoSnapshotEntry>;

/** 工具 / 站点类作品：手工维护 */
const toolProjects: Project[] = [
  {
    name: '末时钟 Morrow',
    desc: '低干扰全屏时钟：四种场景、实时天气氛围与专注计时，可安装为桌面应用。',
    href: 'https://fbxiaomo.github.io/Morrow/landing.html',
    tags: ['Web', '时钟', '专注'],
    status: 'active',
    external: true,
    featured: true,
    cover: '/images/morrow-cover.svg',
    preview: '/images/morrow-shot.webp',
    orbit: '开源项目',
  },
  {
    name: '数码图鉴',
    desc: '手机 · 充电宝 · 充电器 · 处理器参数图鉴，液态玻璃 UI，支持拼音与别名搜索。',
    href: 'https://xiaomowiki.top/landing.html',
    tags: ['Web', '工具', '数据库'],
    status: 'active',
    external: true,
    featured: true,
    cover: '/images/digital-gallery-cover.png',
    preview: '/images/digital-gallery-shot.jpg',
  },
  {
    name: '声墨',
    desc: '语音输入法，让声音化为文字，减少日常打字负担。',
    href: 'https://fbxiaomo.github.io/shengmo/',
    tags: ['语音输入', 'Tauri', 'Rust'],
    status: 'active',
    external: true,
    featured: true,
    cover: '/images/shengmo-cover.svg',
  },
];

/** 视频作品：videos.ts 的 BV 号 + 快照里的标题封面拼成卡片 */
const videoProjects: Project[] = videos.map((v) => {
  const info = snapshot[v.bvid];
  return {
    name: v.name ?? info?.title ?? v.bvid,
    desc: v.desc,
    href: `https://www.bilibili.com/video/${v.bvid}/`,
    tags: v.tags,
    external: true,
    featured: v.featured,
    kind: 'video',
    cover: info?.cover,
    duration: info?.duration,
    orbit: v.orbit,
  };
});

export const projects: Project[] = [...toolProjects, ...videoProjects];
