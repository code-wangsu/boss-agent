# Wangsu Desktop

Vue 3 + TypeScript + Electron + Element Plus。账号、模型和用量复用当前 Wangsu 服务。本地代码区原生访问文件，网页功能在不带本地 IPC 的独立窗口中打开。此版提供参考 Cursor 的需求迭代与审阅流程，不宣称完整复刻 Cursor 的编辑器、索引或扩展生态。

## 使用

1. Windows 解压后打开 `Wangsu Agent.exe`；macOS 根据 Intel / Apple Silicon 选择对应安装包。
2. 使用现有账号登录，打开并授权具体项目文件夹。
3. 在“需求设计”中连续补充需求。Agent 读取现有项目和 OpenSpec 规范，提出 proposal / design / specs / tasks 文件。
4. 审阅差异，接受并在本机弹窗确认写入规范后，进入“代码实现”。新需求可切回设计阶段重新讨论。
5. 代码每轮停在审阅区；可放弃、补充需求重新生成，或接受写入。文件被外部编辑器改动时拒绝覆盖。
6. “本地终端与测试”由用户填写命令，每次运行显示本机确认；结果不会伪称模型已测试。可恢复上次备份，恢复前检查后续修改。

网页原有聊天、个人模型及 Key、Git 仓库、OpenSpec 云端执行、管理员和 Token 统计通过顶部独立功能窗口保留。首次打开网页窗口可能需要再次登录；本地权限不会注入远程页面。

## 开发与构建

`npm ci` → `npm run build` → `npm start`。`npm test` 验证审阅、冲突及备份恢复。

- Windows：`npm run package:win`
- macOS：`npm run package:mac`，分别生成 x64 / arm64。
- GitHub Actions：仓库 `.github/workflows/desktop.yml`，Windows、Mac Intel、Mac ARM 三个作业全部成功后发布预览下载。

当前构建为未签名预览版本。正式分发还需要 Windows 发行者证书和 Apple Developer 签名 / 公证配置；不要通过关闭系统防护来运行被系统拦截的文件。

`resources/server-cert.pem` 仅为服务器公开证书链，不含私钥。HTTPS 校验保持启用；服务器换证后须更新证书并重新构建。登录 Token 与设备密钥只保存在主进程内存；本地对话记录和备份保存在 Electron userData，仅用于选定项目。项目秘密文件默认不可读，文件内容按需发送到用户选择的模型。

## 网页入口

`web-integration/` 提供可部署的下载页、替换入口及幂等安装脚本。它只移除网页上的本地连接 UI，保留桌面端使用的受鉴权 API。GitHub Release 尚未生成时不会伪造 Mac 下载链接。
