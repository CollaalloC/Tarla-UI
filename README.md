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

## 跨平台测试

在项目目录执行下列命令。安装浏览器后，`verify` 会运行单元测试、构建生产版本，再在独立的本机 5197 端口运行浏览器测试。可以继续使用已有的开发预览。

```sh
npm ci
npx playwright install --only-shell chromium firefox webkit
npm run verify
```

Linux 如缺少系统依赖，可给上面的安装命令加 `--with-deps`。单独复测一项时使用 `npm run test:ui -- --project=iphone`，项目名为 `chromium`、`firefox`、`webkit`、`iphone`、`android`、`ipad`。后面三项通过模拟触控与视口验证，仍需在真机确认软键盘、系统分享和主屏行为。要单独测试机器上已安装的 Chrome 或 Edge，可设置环境变量 `TARLA_BROWSER` 为 `chrome` 或 `msedge`。

### 使用真实核心

在相邻的 Tarla 源码目录执行 `cargo build --locked -p tarla-cli -p tarlad`，再回到 Tarla-UI 执行 `npm run test:core`。如果二进制不在 `../Tarla/target/debug`，把 `TARLA_TEST_BIN` 设为包含 tarla 和 tarlad 的目录。Windows 自动使用 .exe 文件。

脚本新建临时数据目录，以随机回环端口启动一个空白的 gui-test 工作空间，使用该空间自动生成的凭据验证消息、记忆写入、冲突与解决后的实际内容，然后停止进程并清理目录。无需提供日常工作空间的地址、令牌或模型服务。

[GitHub Actions](https://github.com/CollaalloC/Tarla-UI/actions/workflows/platforms.yml) 在 Linux、Windows、macOS 上分别构建并测试界面和固定版本的原生核心。可手动运行，或由主分支代码更新和拉取请求触发。报告保留 7 天，真实核心测试关闭截图和 HTML 报告。
