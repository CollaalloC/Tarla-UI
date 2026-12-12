# 从一份布局生成桌面与手机界面

Tarla Core 保存业务状态。客户端提供可组合的视图，并决定每个视图在哪儿显示。这样在桌面挪动面板、切到手机或在 CLI 继续同一会话，都沿用原来的 conversation_id 和工作空间权限。

## 布局协议

初始值和校验器在 [layout.ts](../src/layout.ts)。下面这份有效的布局让桌面优先显示对话，手机优先处理待办。两端使用相同的色彩、字号和概览顺序。

```json
{
  "version": 1,
  "navigation": ["chat", "runs", "actions", "memories"],
  "mobileNavigation": ["actions", "chat", "runs", "memories"],
  "rail": ["runs", "actions"],
  "side": "left",
  "width": 312,
  "navigationStyle": "top",
  "compact": false,
  "theme": "dark",
  "accent": "iris",
  "fontSize": 15
}
```

| 选项 | 约束 | 作用 |
| --- | --- | --- |
| navigation | 四个合法组件各出现一次 | 第一项是启动页，其他页面始终可达 |
| mobileNavigation | null 或独立排列 | null 跟随桌面，切换设备宽度保留当前打开的页面 |
| rail | 不重复的组件子集，允许空数组 | 隐藏当前主视图，其他项按顺序显示摘要 |
| side、width | left 或 right，272 到 380 像素 | 只影响宽屏概览 |
| navigationStyle | side、icons、top | 桌面侧栏、精简图标栏或顶部横栏 |
| theme、accent | light、dark、system 和五种配色 | 映射到内置样式变量 |
| compact、fontSize | 布尔值，14 到 18 像素 | 控制间距和正文字号 |

导入上限 16 KiB。解析器逐项检查类型、范围、重复项、完整性和未知字段。非法导入保留编辑中的草稿，本地数据损坏时回到初始值。配置中没有脚本、远程资源路径、令牌或 API 地址。扩展协议时先为旧版本提供迁移函数，再按新版本校验。增加能力时应给旧布局补上可达入口，避免新增组件导致偏好丢失。

## 设备如何解释布局

| 可用宽度 | 导航 | 主内容与概览 |
| --- | --- | --- |
| 1100 px 起 | 按桌面偏好显示 | 主视图与可调宽度的概览并排 |
| 761 到 1099 px | 沿用桌面导航 | 概览收进右上角按钮，给内容留出空间 |
| 760 px 及以下，或宽不超过 1024 px、高不超过 500 px 的触控窗口 | 底部标签和会话抽屉 | 一次查看一个功能，概览按需弹出。支持触屏排序与独立启动页 |

[App.tsx](../src/App.tsx) 在当前宽度下计算投影。[Editor.tsx](../src/Editor.tsx) 在草稿上操作，预览、保存和撤销只改变布局。业务请求不由布局驱动。手动切换页面或调整宽度时，未发送的消息按会话留在当前工作空间的内存中。

[ui.tsx](../src/ui.tsx) 注册组件名称和图标。[Chat.tsx](../src/Chat.tsx) 展示对话，[PanelList.tsx](../src/PanelList.tsx) 提供摘要和完整列表，[Details.tsx](../src/Details.tsx) 处理任务、待办和记忆详情。组件标识连接视图与布局，具体请求收在 [core.ts](../src/core.ts) 的 Workspace 接口后。演示空间使用同一个接口实现，进入真实连接会重新挂载整个工作区。

## 与 tarlad 的分工

- 握手读取 `GET /v1/hello`，检查协议代际和最低版本。后续请求携带 Bearer 令牌与 `X-Tarla-Workspace`。连接切换会清空旧的页面状态和草稿。执行机连接仅开放读取。
- 读取 conversations、runs、actions、memories 和当前会话的 messages。前台约每 15 秒刷新，重新回到页面立即刷新。当前版本适用于小型个人空间。业务量变大后，优先用 `/v1/events` 和 `/v1/sync` 让受影响的视图刷新，并增加历史分页。
- 向消息接口提交 `channel=gui` 和唯一的 `source_msg_id`，原样重试复用标识。记忆写入携带 `base_version`。版本冲突由 Core 生成候选，用户核对当前文本和建议文本，再提交带 `expected_version` 的决定。
- 客户端只通过业务 API 操作。若后续加入原生终端或通知，应将票据握手、系统密钥库和推送分别放入平台适配层，保留共用布局协议。移动版可继续使用当前 Web 视图或实现独立的原生渲染器。

初始发布先验证可移植性。若用户希望多设备自动跟随，建议由 Core 增加独立的个人偏好接口，按用户和工作空间存储版本与修订号。共享布局和设备覆盖值分开提交，冲突时保留本机副本并显示差异。界面偏好无需写入模型记忆。
