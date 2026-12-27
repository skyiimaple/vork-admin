<div align="center">

# vork-admin

Vork 生态统一管理后台 · Vue 3 + TypeScript + `vork-ui`

[线上后台](https://cms.vorkweb.cn) · [快速上手](#快速上手) · [架构与脚本](#架构与开发脚本)

<br />

<img alt="vork-admin 架构图" src="./docs/architecture.svg" width="100%" />

<sub>对接 `vork-server` `/api/v1` · RBAC 权限、博客 CMS、文件与 SVG 图标库、AI 网关与访问分析</sub>

</div>

<br />

## 核心特性

- **系统与 RBAC 权限**：用户（`/users`）、角色（`/roles`）、权限（`/permissions`）、菜单（`/menus`）与个人账户（`/account`），统一按 `pageIndex`（从 1 开始）与 `pageSize` 分页。
- **博客内容与 CMS**：文章列表与编辑器（服务端多维筛选）、受控分类（`/categories`）、发布令牌（`/publish-tokens`）、文章审计日志（`/article-audit-logs`），以及评论、归档、书签、作品与站点资料管理。
- **文件库与 SVG 媒体**：文件库位于 `/files`（按目录、关键词、可见性筛选，上传默认 `HIDDEN`，内置图片/Markdown/HTML 沙箱/PDF 预览，需 `file:list` 与 `file:write` 权限）；支持 SVG 媒体资产管理（`media-svgs`）。
- **AI 网关与数据看板**：AI 平台/令牌管理（`ai-gateway`）、对话记录查看（`chats`）、访问分析（`analytics`）、数据看板（`dashboard`）及微信小程序配置（`miniapp-config`）。

## 快速上手

```bash
pnpm install
pnpm dev
```

> 运行要求：Node.js `>= 22` / pnpm `10.33.3`。参考 [`.env.example`](./.env.example) 创建 `.env`（默认代理 `/api` 到 `https://api.vorkweb.cn`，也可配置 `BLOG_API_PROXY_TARGET` 或 `VITE_BLOG_API_BASE`）。

## 架构与开发脚本

<details>
<summary>查看目录结构与技术栈</summary>

<br />

```text
vork-admin/
├── deploy/
│   ├── automation/       # 发布、接收、校验与测试脚本
│   └── nginx/            # 站点配置说明（vork-admin.conf）
├── docs/
│   └── architecture.svg  # 项目架构图
└── src/
    ├── api/              # 接口客户端、信封响应解包与类型定义
    ├── components/       # 后台壳层、表格、弹窗与通用组件
    ├── composables/      # 表格、确认框、访问统计等组合式函数
    ├── router/           # 路由与权限元信息
    ├── stores/           # Pinia 状态管理（auth / ui）
    ├── utils/            # Markdown、Slug、文件与时间工具
    └── views/            # 各业务管理页面
```

- **技术栈**：Vue 3、Vue Router 4、Pinia 3、TypeScript ~5.9、`vork-ui`、Tailwind CSS v4、`@tanstack/vue-query`、`@tanstack/vue-table`、`@vueuse/core`、Axios、Marked、DOMPurify、Vite 7、Vitest 3。

</details>

<details>
<summary>环境变量、常用脚本与部署说明</summary>

<br />

| 变量名                  | 说明                                  | 必填 | 默认值 / 示例            |
| ----------------------- | ------------------------------------- | ---- | ------------------------ |
| `BLOG_API_PROXY_TARGET` | 本地开发代理 `/api` 的目标后端地址    | 否   | `https://api.vorkweb.cn` |
| `VITE_BLOG_API_BASE`    | 跨域部署时的 API 服务地址（勿放凭据） | 否   | 空（默认同源调用）       |

| 命令                | 说明                                                      |
| ------------------- | --------------------------------------------------------- |
| `pnpm dev`          | 启动本地开发服务器（`127.0.0.1`）                         |
| `pnpm build`        | 执行 `vue-tsc --noEmit` 类型检查并构建生产产物（`dist/`） |
| `pnpm preview`      | 本地预览生产构建产物                                      |
| `pnpm typecheck`    | 运行 TypeScript / Vue 类型检查                            |
| `pnpm lint`         | 运行 ESLint 代码检查                                      |
| `pnpm format:check` | 运行 Prettier 格式校验                                    |
| `pnpm test`         | 运行 Vitest 单元测试                                      |

由 `.github/workflows/deploy.yml` 自动构建并发布静态产物到 `/srv/vork-admin/current/admin`，Nginx 反代配置见 [`deploy/nginx/vork-admin.conf`](./deploy/nginx/vork-admin.conf)。

</details>

## 关联项目

- `vork-server` · `vork-ui` · `vork-blog`
