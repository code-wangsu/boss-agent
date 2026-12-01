# boss-agent

保险商城与智能顾问项目，包含 Vue 3 前端、Python 智能体服务及部署配置。

## 项目结构

- `front-agent/`：主要前端，Vue 3 + TypeScript + Pinia + Vue Router；PC 使用 Element Plus，移动端使用 Vant。支持中英文、绿／蓝／紫三套主题及页面动画。
- `frontend/`：前期前端迁移版本。
- `agent-service/`：智能体服务、聊天及产品模块、RAG 检索。
- `service-agent/`：服务实验代码。
- `deploy/`：数据库、向量检索及相关 Docker 部署配置。

## 前端开发

需要 Node.js 20.19+ 或 22.12+、npm 和 Git。

```sh
npm ci
npm run bootstrap
npm run dev
```

PC 访问 `http://localhost:5713/`，移动端访问 `http://localhost:5713/m`。
开发服务监听 `0.0.0.0:5713`，同一局域网可使用运行电脑的 IP 访问。
后端代理默认指向 `http://127.0.0.1:8001`；通过 `front-agent/.env.local` 配置后端地址，参考其 `.env.example`。

```sh
npm run check
npm run build
```

前端完整运行、测试和部署说明见 [front-agent/README.md](front-agent/README.md)。
Python 依赖由根目录 `pyproject.toml` 和 `uv.lock` 管理，本地使用 `uv sync` 安装。
后端所需数据库及模型配置请通过本地环境变量提供，不提交真实密钥。

## Git 与 Husky

- `main`：主分支。
- `dev`：日常开发分支。
- 根目录 `npm ci` 会通过 `prepare` 自动安装 Husky hooks。
- `.husky/pre-commit` 在每次提交前执行 `npm run check`，检查主要前端的 TypeScript 类型与自动测试；失败将阻止提交。
- 新克隆仓库先执行 `npm ci` 和 `npm run bootstrap`，再提交代码。

依赖目录、虚拟环境、构建产物、本地 `.env`、日志及测试截图由 `.gitignore` 排除。

## 当前集成范围

前端保留原有 `/api/v1` API 契约。部分方案确认、结构化流式消息及投保状态接口尚需对应后端实现；现有浏览器回归使用明确模拟的 API，不代表真实支付或全部后端流程已经联调。
