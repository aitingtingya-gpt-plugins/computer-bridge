# Computer Bridge 0.2.8-beta

这是 Beta 预发布版。正式更新渠道继续提供 `0.2.7`。

## 搜索消息并跳到原文

在网页或终端输入 `/search`，选择「本会话」或「本设备」。普通 Chat 和 Super Agent 都可以搜索。结果按会话列出所有匹配的消息，显示会话标题、编号、发送时间和高亮片段。点击结果或按 Enter 即可跳到原消息。

- `/search --chat 会议纪要` 查找当前对话中的消息和附件名。
- `/search --device 会议纪要` 跨本设备的可访问对话查找。终端还可用 Tab 切换范围、方向键选择、PgUp 和 PgDn 翻页。

搜索不会向模型发送关键词，也不会把匹配项批量标为已读。附件只匹配文件名。

## 桌面与工具

- 更新至 DeepSeek Harness `0.3.0-rc.2`。支持并行执行相互兼容的工具调用，保留原有工具范围、工作区和权限规则。
- 客户端随包提供 DSH 原生桌面组件，支持 Apple 芯片和 Intel Mac、Windows x64。安装时优先复用当前用户已安装的匹配组件。
- 在设备卡或终端 `/cua` 管理桌面操作。设备同时开启完全访问和桌面操作后即可使用系统键鼠，保留明确拒绝的应用和操作系统权限要求。
- Windows 网卡发生变化时先确认当前连接，连接仍然正常就继续使用。

## 智能体与附件

- 工作台导航中的「聊天」更名为「智能体」。输入框支持更大的自动高度和手动拖动。
- 排队和自动重试期间显示「正在发送中」。会话、设备和导航栏同步更新未读数。
- 附件上传进度以服务端确认的字节数为准。网络中断或服务切换后从已保存的位置续传，传输结束后显示校验状态。

## 多服务器部署

自动切换只由实际达到切换线且独立复核通过的额度触发。日同步遇到暂时缺失的统计时会单独等待目标节点，其他节点继续同步。服务恢复后，入口身份不再携带旧同步批次。[多服务器部署与跨云适配](https://github.com/aitingtingya-gpt-plugins/computer-bridge/blob/v0.2.8-beta/docs/multi-server.md)

## 安装与更新

首次安装请下载 [computer-bridge-0.2.8-beta-install.zip](https://github.com/aitingtingya-gpt-plugins/computer-bridge/releases/download/v0.2.8-beta/computer-bridge-0.2.8-beta-install.zip)，用同页的 `SHA256SUMS` 核对文件，按包内的 `安装说明.md` 部署服务端和电脑组件。

已有部署请先在工作台的「设置 → 服务器版本与更新」中选择包含预发布版的渠道并更新服务端，再在空闲电脑上检查和安装 Beta。

```bash
cs update --beta --check
cs update --beta
```

更新后刷新网页，或退出终端对话再进入，即可使用 `/search`。详见[安装说明](https://github.com/aitingtingya-gpt-plugins/computer-bridge/blob/v0.2.8-beta/源码安装说明.md)。
