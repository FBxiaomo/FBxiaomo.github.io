# Code Wiki · 个人博客

> 本文档由代码分析自动生成，覆盖项目架构、模块职责、关键函数、依赖关系与运行方式。

## 项目速览

**个人博客（`personal-blog`）** 是一个基于 **Astro 5** 的纯静态个人网站，部署在 **GitHub Pages**。文章不在本仓库维护，而是统一保存在独立仓库 [`FBxiaomo/Study-Note`](https://github.com/FBxiaomo/Study-Note) 的 `博客/` 目录中，网站在构建时通过 GitHub API 同步并适配这些文章。同时提供一个部署在站点 `/admin/` 路径下的 **Decap CMS 在线写作后台**，由一个 **Cloudflare Worker**（`study-note-oauth`）代理 GitHub OAuth 登录并触发网站更新。

| 项 | 说明 |
| --- | --- |
| 网站地址 | `https://fbxiaomo.github.io` |
| 写作入口 | `https://fbxiaomo.github.io/admin/`（仅站主可用） |
| 文章来源 | `FBxiaomo/Study-Note` 仓库 `main` 分支 `博客/` 目录 |
| 技术栈 | Astro 5 · TypeScript(strict) · 原生 CSS/JS · Decap CMS · Cloudflare Worker · GitHub Actions |
| 运行环境 | Node.js 24（`>=24 <25`）· pnpm 11.10.0 |
| 包管理 | pnpm workspace（仅用于放行 esbuild / sharp 构建脚本） |

## 文档地图

| 文档 | 内容 |
| --- | --- |
| [01 - 架构总览](./01-架构总览.md) | 整体架构、三仓一服务关系、数据流、核心设计原则 |
| [02 - 目录结构](./02-目录结构.md) | 完整目录树与各目录职责 |
| [03 - 内容同步管线](./03-内容同步管线.md) | `sync-blog.mjs` / `blog-source.mjs` / 内容集合 / remark 插件 / frontmatter 推断规则 |
| [04 - 页面与路由](./04-页面与路由.md) | `src/pages/` 下全部页面的职责与关键逻辑 |
| [05 - 组件与动效系统](./05-组件与动效系统.md) | `BaseLayout` 与 12 个组件的说明、动效约定与降级矩阵 |
| [06 - 数据与工具模块](./06-数据与工具模块.md) | `src/data/`、`src/utils/` 全部数据文件与工具函数 |
| [07 - 写作后台与 OAuth 服务](./07-写作后台与OAuth服务.md) | `/admin/` 页面、CMS 配置生成、Cloudflare Worker 安全设计 |
| [08 - 依赖关系](./08-依赖关系.md) | npm 依赖、模块依赖图、外部服务依赖 |
| [09 - 构建运行与部署](./09-构建运行与部署.md) | 命令、本地开发、CI/CD、部署步骤与注意事项 |
| [10 - 测试体系](./10-测试体系.md) | 两个测试套件的逐条覆盖说明 |

## 快速开始

```bash
pnpm install        # 安装依赖
pnpm dev            # 优先读缓存启动开发服务器（首次自动同步文章）→ http://localhost:4321
pnpm build          # 同步文章 + 类型检查 + 构建到 dist/
pnpm test:blog      # 内容管线测试
pnpm test:cms       # 写作后台 / OAuth 安全测试
```

详细说明见 [09 - 构建运行与部署](./09-构建运行与部署.md)。

## 面包屑导航

- 顶层：本页（Home）
- 相关独立文档：[写作后台部署](../写作后台部署.md)、[README](../../README.md)、[个人博客建站计划](../../个人博客建站计划.md)
