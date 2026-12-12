# Tarla UI

[Tarla](https://github.com/CollaalloC/Tarla) 的独立图形客户端。一个初始布局，四个入口。把「等我处理」放到第一项，手机就能打开待办。桌面可以继续以对话为主，旁边只留进行中的任务。

![桌面演示空间](docs/desktop.png)

## 先试布局

需要 Node.js 22.18+，推荐 Node.js 24。运行以下命令，打开终端打印的本机地址。

```sh
npm ci
npm run dev
```

首次打开是本地演示空间。不需要模型、账号或核心。示例行程卡片只出现在演示对话，点击日期可展开。演示消息和记忆会在刷新后重置。

1. 点右上角「自定义布局」，选择侧边栏、图标栏或顶部横栏。拖动导航排序，也可以用箭头。第一项决定下一次打开时的启动页。
2. 在「概览面板」选择要显示的组件、排序和左右位置。主视图已经展示的内容会自动略过。桌面上可直接拖动分隔线，也可聚焦后按左右键。
3. 在「外观」选择明暗模式、配色、字号和间距。随时取消预览，或点「恢复初始」后保存。
4. 要带到手机，在桌面点「导出」，把 `tarla.layout.json` 传到手机。手机打开同一应用，点「自定义布局 → 导入 → 保存布局」。在「手机」取消「跟随桌面顺序」，就能单独改底栏和启动页。

布局平时保存在当前浏览器的本地存储中。导出的是当前预览，只包含布局偏好。跨设备通过文件传递，目前没有云端自动同步。

<img src="docs/mobile.png" alt="移动端对话和底部导航" width="310"> <img src="docs/mobile-editor.png" alt="移动端独立排序" width="310">

[查看布局编辑器](docs/layout.png) · [查看自定义桌面示例](docs/custom.png) · [布局协议与架构](docs/architecture.md)

## 连接自己的核心

开发服务器默认把本机 `/v1/` 请求转给 `http://127.0.0.1:7878`。其他端口可用 `TARLA_URL=http://127.0.0.1:17878 npm run dev`。运行中的核心需要提供协议代际 2，并兼容客户端版本 0.2.0。已在 [Core 337bf79](https://github.com/CollaalloC/Tarla/tree/337bf7919c3bc0bf94d75e97eb0e178772df3ad7) 上联调。

- 在可信的站点点「演示空间」或「演示」，填写该空间的 `runtime/api.token`。令牌由浏览器在本页内存持有，刷新或断开后重新连接。不要使用节点之间的配对密钥。
- 首次可发 `/help` 检查连接。自然语言对话需要核心已配置模型。连接真实空间后，发送消息、保存记忆和确认审批会操作该空间。
- 对话显示最近 100 条消息。任务提供状态、节点、工位和回执。待办支持确认或拒绝审批、比较和处理记忆冲突。终端输入、工位登录仍需在 CLI 或执行机完成。记忆支持查看、创建与按版本修改。
- 这个版本是响应式 Web 应用，包含主屏图标和应用清单。暂未提供原生安装包、离线消息队列、实时终端接管或 V3 交付看板。

## 在手机上用

执行 `npm run build`，把 `dist/` 发布到自己控制的 HTTPS 站点根目录，反向代理同源的 `/v1/` 到目标工作空间。手机通过这个站点访问，可将站点添加到主屏。开发服务器只用于本机开发。请把服务放在受信任的访问边界内，关闭 API 响应缓存与敏感请求头日志。下面是同机部署的 Caddy 路由示例，按实际环境替换域名和目录。

```caddyfile
tarla.example.net {
    handle /v1/* {
        header Cache-Control "no-store"
        reverse_proxy 127.0.0.1:7878
    }
    handle {
        root * /srv/tarla-ui/dist
        file_server
    }
}
```

## 验证

```sh
npm test
npm run build
npx playwright install chromium
npm run test:ui
```

浏览器测试使用回环端口 5179。默认只测演示空间。真实接口用例要求单独初始化名为 `gui-test` 的临时工作空间，并让同一核心监听 17878。以下命令使用你已构建的 Tarla CLI 和守护进程。测试会写入消息、记忆与冲突决定，请勿指向日常数据目录。

```sh
TEST_HOME="$(mktemp -d)"
tarla --home "$TEST_HOME" --workspace gui-test init --node local
tarlad --home "$TEST_HOME" --workspace gui-test --listen 127.0.0.1:17878 &
TEST_PID=$!
TARLA_URL=http://127.0.0.1:17878 \
TARLA_TEST_TOKEN_FILE="$TEST_HOME/workspaces/gui-test/runtime/api.token" \
npm run test:ui
kill "$TEST_PID"
```
