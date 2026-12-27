# vork-admin

Vork 生态统一管理后台，基于 **Vue 3 + TypeScript + Vite + `vork-ui`** 构建，对接 **`vork-server`** `/api/v1` 接口，承接系统 RBAC、博客 CMS、文件库、AI 网关、访问分析与小程序配置等运营管理能力。

- **线上地址**：`https://cms.vorkweb.cn`
- **包名**：`@vork/admin`
- **运行要求**：Node.js >= 22 / pnpm `10.33.3`

## 核心功能

- **系统与权限管理**：用户（`/users`）、角色（`/roles`）、权限（`/permissions`）、菜单（`/menus`）及个人账户（`/account`），按 `pageIndex`（从 1 开始）和 `pageSize` 分页读取。
- **博客内容与 CMS**：文章列表与编辑器（服务端分页与筛选：`status`、`category`、`contentType`、`source`、`featured`、`q`，列表项不含正文）、受控分类（`/categories`）、发布令牌（`/publish-tokens`）、文章审计日志（`/article-audit-logs`），以及评论、归档、书签、作品与站点资料管理。
- **文件库与媒体**：文件库位于 `/files`（侧栏「博客管理」），走 `GET /api/v1/admin/files` 分页查询（支持 `folder`、`q`、`visibility`）；上传使用 `POST /api/v1/admin/files`（multipart 字段 `file`，默认 `HIDDEN`）；预览读取 `GET /api/v1/admin/files/:id/content`（图片内嵌、Markdown/文本渲染、HTML 沙箱 iframe、PDF 浏览器查看器），需要 `file:list` 与 `file:write` 权限（由后端 V8 迁移写入）。另支持 SVG 媒体管理（`media-svgs`）。
- **AI 网关与对话**：AI 网关配置（`ai-gateway`）与对话记录查看（`chats`）。
- **统计与小程序配置**：访问分析（`analytics`）、数据看板（`dashboard`）及微信小程序配置（`miniapp-config`）。

## 架构与目录结构

![vork-admin 架构图](./docs/architecture.svg)

```text
vork-admin/
├── deploy/
│   ├── automation/       # 发布、接收、校验与测试脚本
│   └── nginx/            # 站点配置说明（vork-admin.conf）
├── docs/
│   └── architecture.svg  # 项目架构图
└── src/
    ├── api/              # 接口客户端、统一响应解包与类型定义
    ├── components/       # 后台壳层、表格、弹窗与通用组件
    ├── composables/      # 表格、确认框、访问统计等组合式函数
    ├── router/           # 路由与元信息
    ├── stores/           # Pinia 状态管理（auth / ui）
    ├── utils/            # Markdown、Slug、文件与时间工具
    └── views/            # 各业务管理页面
```

所有响应统一解包 `success / message / msgType / code / data / timestamp` 信封结构，请求失败时展示服务端返回的 `message`。

## 技术栈

- **框架 / 运行时**：Vue 3、Vue Router 4、Pinia 3、TypeScript ~5.9
- **UI 与数据**：`vork-ui`、Tailwind CSS v4、`@tanstack/vue-query`、`@tanstack/vue-table`、`@vueuse/core`
- **请求与内容**：Axios、Marked、DOMPurify
- **工程化与测试**：Vite 7、ESLint 9、Prettier 3、Vitest 3、`vue-tsc`

## 快速开始

### 1. 安装依赖

```bash
pnpm install
```

### 2. 配置环境变量

参考 [`.env.example`](./.env.example) 创建 `.env`（可选，本地默认代理到 `https://api.vorkweb.cn`）：

| 变量名                  | 说明                                          | 必填 | 默认值 / 示例            |
| ----------------------- | --------------------------------------------- | ---- | ------------------------ |
| `BLOG_API_PROXY_TARGET` | 本地开发代理 `/api` 的目标后端地址            | 否   | `https://api.vorkweb.cn` |
| `VITE_BLOG_API_BASE`    | 跨域部署时的 API 服务地址（仅地址，勿放凭据） | 否   | 空（默认同源调用）       |

### 3. 启动开发

```bash
pnpm dev
```

## 常用脚本

| 命令                | 说明                                                      |
| ------------------- | --------------------------------------------------------- |
| `pnpm dev`          | 启动本地开发服务器（`127.0.0.1`）                         |
| `pnpm build`        | 执行 `vue-tsc --noEmit` 类型检查并构建生产产物（`dist/`） |
| `pnpm preview`      | 本地预览生产构建产物                                      |
| `pnpm typecheck`    | TypeScript / Vue 类型检查                                 |
| `pnpm lint`         | ESLint 代码检查                                           |
| `pnpm format:check` | Prettier 格式检查                                         |
| `pnpm test`         | 运行 Vitest 单元测试                                      |

## 部署说明

- 由 `.github/workflows/deploy.yml` 负责构建并发布静态产物到服务器 `/srv/vork-admin/current/admin`。
- 站点域名 `cms.vorkweb.cn` 的 Nginx 反代配置（HTTPS、`/api/v1/` 代理、注册接口 403、SPA 回退）说明见 [`deploy/nginx/vork-admin.conf`](./deploy/nginx/vork-admin.conf)。

## 关联项目

- `vork-server`：统一 `/api/v1` 后端服务与文件存储库
- `vork-ui`：共享 Vue 3 组件库与双主题设计令牌
- `vork-blog`：共享后端文章与文件库数据的公开博客站
