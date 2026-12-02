// ============================================================
//  视频作品（B 站）
//  加新视频：补一条 bvid + desc，然后跑一次 pnpm sync:videos ——
//  标题、封面、时长会自动从 B 站接口抓取，写进
//  src/data/bilibili-videos.snapshot.json（封面只存 URL，不下载图片），
//  再由 projects.ts 合并进作品列表。
// ============================================================

export type Video = {
  /** B 站视频 BV 号（视频页地址里那串 BV…） */
  bvid: string;
  /** 卡片上的一句话介绍 */
  desc: string;
  /** 默认用 B 站视频标题，想自定义卡片标题时才填 */
  name?: string;
  tags?: string[];
  /** 首页默认显示，设为 false 则仅在作品页显示 */
  featured?: boolean;
  /** 关于页轨道里替换哪张概念卡（内圈显示视频封面，外圈保留原卡）。
   *  可选值见 AboutOrbit.astro 的 cards 列表；'随手拍' 被 B 站头像占用，别填 */
  orbit?: string;
};

export const videos: Video[] = [
  {
    bvid: 'BV1d2kqz9Eae',
    desc: '校园采访短片，聊聊「恋爱病」。',
    tags: ['B站', '采访'],
    orbit: '阅读随记',
  },
  {
    bvid: 'BV1B215zTEko',
    desc: '南川研学之行拍的记录短片。',
    tags: ['B站', '短片'],
    orbit: '生活片段',
  },
  {
    bvid: 'BV1p3qDBBEAs',
    desc: '专业课课程作业：选一首歌做 MV，剪辑练习。',
    tags: ['B站', 'MV'],
    orbit: '小小灵感',
  },
  {
    bvid: 'BV1UVmeBtEnH',
    desc: '专业期末作业，三点半风格的小动画。',
    tags: ['B站', '动画'],
    orbit: '正在学习',
  },
  {
    bvid: 'BV1LN4y137th',
    desc: '班级冬奥主题手势舞《一起向未来》。',
    tags: ['B站', '记录'],
    orbit: '未完待续',
  },
];
