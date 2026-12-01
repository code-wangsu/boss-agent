# front-agent

保险商城与智能顾问前端，使用 Vue 3、TypeScript、Pinia、Vue Router 和 Vue I18n。
PC 使用 Element Plus，移动端使用 Vant。两端拥有独立页面、组件、布局及路由，共享业务 hooks 和现有后端 API。

## 运行

```powershell
cd front-agent
npm ci
npm run dev
```

开发服务默认访问 http://localhost:5713。PC 路由为 `/`、`/advisor`、`/apply`；移动路由为 `/m`、`/m/advisor`、`/m/apply`。首次进入会根据屏幕宽度自动选择移动端。
通过 `.env.local` 的 `VITE_PLATFORM=pc` 或 `VITE_PLATFORM=mobile` 可固定端；不设置时自动识别。

```powershell
npm run typecheck
npm test
npm run build
npm run preview
```

## 目录职责

```text
src/
├── pages/           # pc、mobile 两套页面入口
├── components/      # pc、mobile 平台组件及 shared 业务展示组件
├── directives/      # DOM 指令注册
├── utils/           # 现有 API、SSE、会话存储、路由和数据转换
├── hooks/           # 商品加载、登录导航、顾问会话、投保业务
├── configs/         # 国际化消息、主题元数据、分类、平台配置
├── layouts/         # 独立平台布局及组件库样式入口
├── routes/          # pc/mobile 路由和登录守卫
├── stores/          # Pinia session/preferences 共享状态
└── styles/          # 主题 token、Flex 布局、PC 和移动端适配
```

## 状态、国际化与主题

`stores/session.ts` 管理登录会话，保留原项目 `insurance-mall-auth-v2` 存储键和演示账号行为；`hooks/useSession.ts` 是现有业务调用的适配层。演示账号不代表真实认证服务。
`stores/preferences.ts` 管理语言与主题，以 `front-agent-preferences` 保存到本地。语言为 `zh-CN`、`en-US`，主题为 `green`（清新绿）、`blue`（科技蓝）、`purple`（炫酷紫）。主题写入根节点 `data-theme`，语言同步 Vue I18n 和根节点 `lang`。

Pinia 在 Router 之前安装，避免登录守卫调用 Store 时未初始化。需要跨组件解构 state 时使用 `storeToRefs`；业务动作通过 store actions 修改。
页面和表单暂态位于 hooks；跨页面共享会话、主题与语言位于 stores。后端商品名称、顾问生成内容和保险条款来自当前 API，不进行自动翻译。

## 后端接口与部署

保持 `/api/v1` 接口、`x-user-id` 请求头和现有 Cookie 行为。开发代理默认 `http://127.0.0.1:8001`；复制 `.env.example` 为 `.env.local` 可修改 `VITE_BACKEND_HOST`、`VITE_BACKEND_PORT`。

Dockerfile 构建当前目录的 `dist`，Nginx 通过 `BACKEND_HOST`、`BACKEND_PORT` 配置代理，默认 `backend:8001`。独立部署可从仓库根执行：

```powershell
docker build -t insurance-front-agent ./front-agent
docker run --rm -p 8080:80 -e BACKEND_HOST=host.docker.internal -e BACKEND_PORT=8001 insurance-front-agent
```

现有演示五步投保流程保持不变：最后一步调用现有方案项投保状态接口，不接入真实付款渠道。

## 移动适配、布局与动画

业务布局统一采用 Flex。移动端使用 750rpx 设计基准，`src/configs/rpx.ts` 中的 PostCSS 插件仅转换 `src/styles/mobile.css` 内的 rpx：`32rpx → min(4.266667vw, 30.72px)`（最大按 720px 移动容器缩放，防止桌面直接打开 `/m` 放大）；PC 与第三方库样式不参与转换。字体和触控区域保留最低可用尺寸，配合媒体查询和安全区处理 320px 手机至桌面屏幕。

页面使用 Vue Transition 的 `page` 过渡；产品卡、消息、加载提示使用 CSS 关键帧，按钮和弹层有交互反馈。系统启用“减少动态效果”时关闭非必要动画。

设计依据已安装的 `ui-ux-pro-max` 技能，设计记录位于 `design-system`。三套主题共用语义 token，并同步 Element Plus 与 Vant 变量；页头可以即时切换主题和中英文。

## 当前后端联调范围

原前端依赖的 API 契约完整保留。当前仓库中的 agent-service 只提供基础消息流，尚未提供 `decision` 请求、`interrupt/additional_info` 消息流及 `insurance-plans` 路由。方案确认、结构化消息和投保状态更新已用模拟 API 做前端回归；真实联调需对应后端实现这些既有契约。

## 浏览器功能回归（模拟 API）

先启动 `npm run dev`，在另一个终端执行：

```powershell
# 首次安装浏览器
npm exec playwright install chromium
node tests/browser-flows.mjs

# 或指定已有 Playwright 模块入口
$env:PLAYWRIGHT_MODULE='file:///绝对路径/playwright/index.mjs'
$env:FRONT_AGENT_URL='http://127.0.0.1:5713'
node tests/browser-flows.mjs
```

脚本通过 Playwright `page.route` 明确模拟现有 `/api/v1`，覆盖 PC、移动端：未登录投保链接续接及方案参数、五步投保 PATCH 路径和用户请求头、历史消息条款引用、推荐产品、保单快照、已投保产品操作、方案批准与拒绝决策请求、语言主题持久化和减少动态效果偏好。它验证前端契约与交互，不代表真实后端或付款渠道已联调。
