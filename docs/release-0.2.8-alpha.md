# Computer Bridge 0.2.8-alpha

本版为 Alpha 预发布版。正式更新渠道仍为 `0.2.7`。

## 本版变化

- **自动切换与重连**　多节点部署可以按额度策略切换服务器。新节点先接入原网址并显示进度，随后依次开放设置与登录、设备、聊天和远控。工作台自动重连，保留当前页面和草稿。
- **多服务器定时同步**　每批按固定的数据版本同步。同步期间显示进度，首台已同步、空闲且额度达标的节点恢复完整服务。支持 Node、Cloudflare 和通过适配脚本接入的混合集群。
- **定时消息**　在 Chat 或 Super Agent 中点击附件旁的闹钟，或输入 `/timer`。可以指定未来的发送时间，也可以每隔至少 30 秒循环发送，选填首次时间和截止时间。定时内容作为独立事件交给模型，不会自动创建或修改任务。
- **通知投递**　普通聊天消息遇到临时的网关拒绝时，会沿用原消息事件编号有限重试。明确的鉴权拒绝和审批消息保留原来的处理方式。

## 安装与更新

首次安装请下载 [computer-bridge-0.2.8-alpha-install.zip](https://github.com/aitingtingya-gpt-plugins/computer-bridge/releases/download/v0.2.8-alpha/computer-bridge-0.2.8-alpha-install.zip)，按包内的 `安装说明.md` 部署服务端和电脑组件。可以用同页的 `SHA256SUMS` 核对下载文件。

已安装的客户端可用 `cs update --alpha --check` 查看版本，执行 `cs update --alpha` 按提示更新。服务端可在工作台的“设置 → 服务器版本与更新”中选择包含 Alpha 的渠道。多节点部署请参阅[多服务器说明](https://github.com/aitingtingya-gpt-plugins/computer-bridge/blob/v0.2.8-alpha/docs/multi-server.md)。
