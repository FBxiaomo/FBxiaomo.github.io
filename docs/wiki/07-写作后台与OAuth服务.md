# 07 · 写作后台与 OAuth 服务

[← 返回导航](./Home.md)

写作后台让站主在浏览器里直接写文章，落库到 `Study-Note`，并自动触发网站更新。由三部分协作：

1. **`src/pages/admin/index.astro`** —— 托管在 `/admin/` 的 Decap CMS 页面（随网站一起静态部署）；
2. **`scripts/cms-config.mjs` + `cms.config.json`** —— 服务端生成 CMS 配置；
3. **`workers/study-note-oauth/worker.mjs`** —— 部署在 Cloudflare 的 GitHub OAuth 登录代理 + 发布触发器。

部署与维护手册：[docs/写作后台部署.md](../写作后台部署.md)。

## 1. 端到端流程

```
站主打开 /admin/
   │  Decap CMS 跳转 Worker /auth?provider=github
   ▼
GitHub OAuth 授权页 ──回调──► Worker /callback
   │  校验 state cookie + 兑换 token + 校验"是否站主本人"
   ▼
Worker 返回小窗口页面，postMessage 把 token 交给原页面的 Decap CMS
   │
   ▼
站主在 CMS 中编辑文章 ──保存──► Decap CMS 用 token 直接 commit 到 Study-Note/博客/
   │  触发 postSave 事件
   ▼
CMS 页面调用 Worker POST /publish（Bearer token）
   │  再次校验站主身份 + Origin
   ▼
Worker 调 GitHub API：dispatches FBxiaomo/FBxiaomo.github.io 的 deploy.yml（ref=main）
   ▼
网站仓库工作流运行：同步文章 → 构建 → 发布 GitHub Pages
```

非站主 GitHub 账号在第 2 步（登录）和第 6 步（发布）都会被 403 拒绝。每 6 小时的定时同步作为兜底更新渠道。

## 2. `/admin/` 页面（`src/pages/admin/index.astro`）

- 不使用 `BaseLayout`（避免站点脚本干扰 CMS），`noindex, nofollow` + `no-referrer`；
- **服务端**组装配置：`createCmsConfig({ source: blog-source.config.json, cms: cms.config.json })` 传入页面；
- `cms.config.json` 未填 `oauthBaseUrl` 时显示"准备中"占位页；
- 加载 CDN 上的 `decap-cms@3.16.3`（`CMS_MANUAL_INIT = true` 手动初始化）；
- 客户端脚本：
  - "更新网站"按钮 → `publishSite()`：从 `localStorage['decap-cms-user']` 取 token，`POST <worker>/publish`（`Authorization: Bearer <token>`），按结果显示状态文案；重复点击有 busy 防抖；
  - `CMS.registerEventListener({ name: 'postSave', handler: publishSite })` —— **保存成功后自动请求更新网站**；失败可手动点按钮重试；
  - `CMS.init({ config })`。

## 3. CMS 配置生成（`scripts/cms-config.mjs`）

```js
export function createCmsConfig({ source, cms })
```

- `oauthBaseUrl` 必须是 **HTTPS 根地址**（无路径 / 查询 / hash / userinfo），否则抛错；只取 origin 作为 `base_url`；
- backend：`github` + `repo/branch`（指向 Study-Note）+ `auth_endpoint: 'auth'`；
- `media_folder: 博客/images`、`public_folder: ./images`（图片随文章仓库）；
- 集合 `blog`：`create/delete` 均可，字段与网站 schema 一一对应——`title`、`description`、`pubDate`（日期控件，`YYYY-MM-DD`）、`updatedDate`、`tags`（默认 `['学习笔记']`）、`cover`（图片）、`draft`、`slug`（提示"已有文章请保留，新文章可留空"）、`body`（markdown 编辑器）。

该函数在服务端（admin 页构建时）执行，配置随 HTML 输出，**不需要额外的配置接口**。

## 4. 旧文章一次性迁移（`scripts/prepare-cms-content.mjs`）

```js
export function prepareCmsMarkdown(markdown, normalizedMarkdown): string
```

- 已有完整信息头（title/description/pubDate 齐全）的文章原样返回；
- 否则把同步管线推断出的字段补进信息头，**正文、日期与网站地址保持原值**，也不带入网站的 `source` 字段；
- 主流程读 `.cache/blog-sync/manifest.json`，把需要补头的副本写到 `.cache/blog-sync/cms-prepared/`（不直接改远端仓库），核对后手动更新到 Study-Note。

这是**一次性适配工具**，之后的写作直接在后台进行。

## 5. Cloudflare Worker（`workers/study-note-oauth/worker.mjs`）

单文件、零第三方依赖，可直接粘贴到 Cloudflare 编辑器。导出 `createWorker({ fetcher, now })` 工厂（依赖注入，供测试 mock 网络 / 时间）与默认 `export default createWorker()`。

### 环境变量

| 变量 | 类型 | 说明 |
| --- | --- | --- |
| `GITHUB_CLIENT_ID` / `GITHUB_CLIENT_SECRET` | Secret | GitHub OAuth App 密钥，缺失 → 503 fail closed |
| `CMS_ORIGIN` | var | 网站来源，默认 `https://fbxiaomo.github.io`；必须是 HTTPS 根地址 |
| `ALLOWED_GITHUB_LOGIN` | var | 允许的登录名，默认 `FBxiaomo` |
| `ALLOWED_GITHUB_ID` | var | 可选数字 ID，双重校验 |

### 关键内部函数

```js
function settings(env)          // 读取并校验以上配置，任何一项不合法抛错 → 503
async function sign(value, secret)   // HMAC-SHA256('study-note-oauth:' + value)
function same(a, b)             // 常量时间字符串比较（防时序攻击）
async function isOwner(token, config) // GET api.github.com/user，比对 login + 可选 id
function callbackPage(origin, token)  // 生成回传页（CSP nonce + postMessage）
```

### 路由

| 路由 | 方法 | 行为 |
| --- | --- | --- |
| `/`、`/health` | GET | 健康检查：`{ready, owner, site}`，不泄密钥 |
| `/auth` | GET | 生成 64 位随机 `state`，写入 `__Host-study_note_oauth` cookie（`state.过期时间.HMAC签名`，Secure + HttpOnly + SameSite=Lax，10 分钟），302 到 GitHub 授权页（`scope: public_repo`） |
| `/callback` | GET | 校验：cookie 与 query 的 `state` 一致（常量时间比较）、未过期、签名正确；兑换 access_token；`isOwner` 不通过 → 403"仅允许站主本人登录"；通过 → 返回回传页 |
| `/publish` | POST | 校验 `Origin === CMS_ORIGIN`（CORS 仅回该来源）；Bearer token 需通过 `isOwner`；随后 dispatch **硬编码**的 `repos/FBxiaomo/FBxiaomo.github.io/actions/workflows/deploy.yml`（`ref: main`） |
| 其他 | — | 404 |

任意步骤抛错统一 502，**错误信息不含密钥内容**，且失败即清除 state cookie。

### 回传页安全细节

- 消息只发给 `window.opener`，并校验 `event.origin === 网站来源` 与 `event.source === window.opener`（不广播到 `'*'`）；
- `Content-Security-Policy: default-src 'none'; script-src 'nonce-...'`，脚本随机 nonce；
- 回传成功即清 cookie（`Max-Age=0`）并尝试 `window.close()`。

**安全模型小结**：state 防 CSRF（签名 + 时效 + 一次性）、站主双重校验（login + 可选 ID）、发布目标服务端固定（请求体里的仓库 / ref 一律忽略）、Origin 白名单、密钥 fail closed。

## 6. 配套文件

- `workers/study-note-oauth/wrangler.jsonc`：Worker 名与公开 vars；密钥仍存 Cloudflare Secret；
- `cms.config.json`：`oauthBaseUrl`（Worker 地址）、`siteUrl`、`websiteRepository` / `websiteBranch` / `websiteWorkflow`（记录发布目标）；
- 测试覆盖见 [10 · 测试体系](./10-测试体系.md)。
