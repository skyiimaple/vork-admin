# admin

Vue 3 + Vite 应用，保留现有 shadcn-vue 组件和界面。

![vork-admin 架构图](./docs/architecture.svg)

安装依赖：`pnpm install`。开发：`pnpm dev`。接口类型从 `@telosia/vork-sdk` 引入。

默认代理 `/api` 到统一 API 服务 `https://api.vorkweb.cn`；可用环境变量 `BLOG_API_PROXY_TARGET` 覆盖。浏览器默认同源调用；跨域部署可设置 `VITE_BLOG_API_BASE`（仅服务地址，不放凭据）。API 使用 `/api/v1`。

用户、角色、权限和菜单仍按 pageIndex（从 1 开始）和 pageSize 逐页读取全部结果。文章列表改为服务端分页与筛选（`status`、`category`、`contentType`、`source`、`featured`、`q`），列表项不含正文。响应统一解包 success/message/msgType/code/data/timestamp；失败消息展示服务端 message。

内容管理还包含受控分类 `/categories`、发布令牌 `/publish-tokens` 和文章审计 `/article-audit-logs`。`@telosia/vork-sdk` 仍固定为 `1.0.0`，新增博客字段由本仓库自己的 API 客户端与类型承接。
