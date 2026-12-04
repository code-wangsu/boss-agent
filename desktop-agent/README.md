# Wangsu Desktop 0.2

Vue 3 + Electron + Element Plus，网页完整工作空间与本地规范驱动开发整合在同一个应用窗口中。

## 完整网页功能与一致的界面

主工作空间直接复用现有 Wangsu 网页前端：登录、流式聊天、多模型协作、历史与搜索、笔记、工作空间、模型与 Key、Git 仓库、OpenSpec 变更、云端代码执行、导出、管理员与 Token 统计均在应用内使用。此部分依赖现有服务器，不是离线前端重写。没有打开独立网页窗口的替代入口。

登录会话由隔离页面报告给主进程，并通过现有鉴权接口验证；本地开发复用同一账号和模型权限，不需要第二次登录。主题、Logo 和配色与网页共用；网页功能更新后桌面主工作空间随服务同步。远程内容没有本地文件 IPC 权限。

## 本地 OpenSpec 开发

1. 登录后切换“本地开发”，选择并授权具体项目文件夹。
2. 可载入同账号网页 SDD 工作台已有变更，审阅并写入本地；也可通过对话逐步完善需求，生成 proposal / design / specs / tasks。
3. 设计阶段由主进程限制为仅生成当前 OpenSpec 变更目录，不能生成业务代码。
4. 查看规范文件和 Monaco 差异。写入后，明确点击“批准规范”。校验 delta Requirements、SHALL/MUST、WHEN/THEN 场景和任务清单后记录当前文件指纹。
5. 实现阶段先核对批准指纹，再要求模型读取这些规范，按规范生成代码。需求或规范改变后，批准失效，必须重新审阅。
6. 所有修改都先停在差异区，确认后写入；支持冲突检测、备份恢复和编辑器内 Ctrl/Cmd+S 审阅保存。
7. 本地终端供用户主动执行命令，每次执行前显示本机确认；不会把未执行的测试标为通过。

Monaco 提供语法高亮、查找、编辑和逐行差异显示。此版不宣称实现 Cursor 的全部索引、语言服务或扩展生态。

## 构建

`npm ci` → `npm run build` → `npm start`。
`npm test` 验证审阅、冲突、备份恢复、规范批准与失效流程。

- Windows：`npm run package:win`
- macOS Intel / Apple Silicon：在 Mac 上 `npm run package:mac`
- GitHub Actions：`.github/workflows/desktop.yml` 三平台通过后发布预览包。

当前未配置发行者签名和 Apple 公证。正式公开分发还需要相应证书，不应通过关闭系统防护运行被拦截的文件。

## 服务端与网页入口

`resources/server-cert.pem` 为公开证书链，不包含私钥。保持 HTTPS 校验，换证后需更新并重建。
`web-integration/install.py` 在服务器 `/opt/sdd-workstation` 下备份并替换网页侧栏、下载入口和需求澄清兼容逻辑，保留受鉴权的本地设备 API。

桌面远程页面与本地文件操作分离。凭据仅在主进程内存；本地历史与备份位于 Electron userData。默认拒绝项目之外、链接和秘密文件路径。
