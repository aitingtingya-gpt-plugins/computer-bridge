# 多服务器部署与跨云适配

外部用户始终访问同一 HTTPS 地址。固定入口维护当前服务节点和写入代次，业务节点各自保存数据。单机部署可以继续使用 `npm start`。

## 使用 Node 控制器

源码仓库在 `gateway` 目录、源码安装包在 `server` 目录执行 `npm ci` 和 `npm run build`。Node 运行包已包含 `build/cluster.mjs` 和 `build/adapters/node.mjs`，只需安装运行依赖。以下命令都在含有 `cluster.example.json` 的目录运行。

1. 准备业务节点。所有节点使用同一 `PUBLIC_URL` 和 `BRIDGE_SECRET`，每个代次使用独立的 `DATA_DIR`。保留原主节点的已有数据，备用代次从空目录开始。开启 `BRIDGE_PAGED_SNAPSHOTS=1`，每个节点分别设置控制密钥 `BRIDGE_STAGE_TOKEN` 和复制密钥 `BRIDGE_REPLICA_TOKEN`。混合部署还要在各节点配置相同的 `BRIDGE_CLUSTER_WRAP_KEY`。
2. 按下表设置环境变量，在各自的主机或端口启动业务服务。管理端点只向控制器开放。控制器独立运行，将正式地址指向控制器的 `listen` 地址。可用反向代理终止 TLS，或在清单中设置 `tls.key` 和 `tls.cert`。
3. 在控制器上复制 `cluster.example.json` 为 `cluster.json`，替换 `publicOrigin` 和各代次的 `origin`。节点按清单顺序排列。在控制器私有的 `.env` 中，为 `tokenEnv`、`businessTokenEnv` 指定的变量填写对应的节点密钥。为 `statePath` 准备持久目录，保留协调数据库及封存数据。

| 环境变量 | 初始主节点 `first` | 备用节点 `second` |
|---|---|---|
| `BRIDGE_STAGE_ROLE` | `source` | `replica` |
| `BRIDGE_BUSINESS_REPLICA_ROLE` | `active` | `standby` |
| `BRIDGE_STAGE_EPOCH` | `0` | `1` |
| 控制器上的密钥变量 | `FIRST_STAGE`、`FIRST_REPLICA` | `SECOND_STAGE`、`SECOND_REPLICA` |

启动入口并保持进程运行。

```sh
npm run cluster -- ./cluster.json serve
```

在另一终端中，按需查询状态、查询指定日期的同步记录、请求同步或切换。将 `YYYY-MM-DD` 换成实际日期。同一次切换重试时沿用原迁移编号。

```sh
npm run cluster -- ./cluster.json status
npm run cluster -- ./cluster.json daily-status YYYY-MM-DD
npm run cluster -- ./cluster.json sync
npm run cluster -- ./cluster.json switch second move-001
```

示例 `window` 使用 UTC+8 的 06:00 至 08:00。`offsetMinutes` 为时区偏移，`startMinute` 和 `endMinute` 从当地零点起算。供应商计费周期由节点适配器独立提供。初始主节点是第 0 代，下一台接管第 1 代。再轮回原节点前准备第 2 代端点和独立目录，补齐数据。旧代次继续封写。

## 切换与同步

- **切换**　新节点先显示匿名进度，然后按设置与登录、设备、聊天、远控的顺序开放。每一阶段核对写入代次、数据版本和入口。中断后从已提交的版本或页面继续。旧主失联且没有可用封存数据时，入口维持等待状态。工作台保留当前页面和草稿，自动重连原网址。
- **定时同步**　先在线检查额度和空间，选定接收节点并共同预留预算后才暂停业务。此时入口显示“正在进行服务器数据自动同步”。本批使用固定的数据版本。同步完成、空闲且达到服务额度线的首台节点恢复全部服务，新写入留给后续同步。
- **调度归属**　每个集群使用一个调度器。使用 Node 控制器时由它管理批次。采用 Cloudflare 独立调度时由云端定时器管理批次。固定入口和控制器的可用性取决于承载它们的主机或云账号。

### 自动切换与用量统计

控制器按适配器提供的实际用量判断是否需要切换。首次达线后，适配器在同一计费窗口对同一额度池独立复核。两次读数中至少同一个维度达到切换线，控制器才按配置顺序检查备用节点的可用额度、就绪状态和接管能力。缺少必要统计、读数过期、复核失败或没有合格目标时，当前节点保留服务权。健康检查失败、离线、超时或预估消耗不会单独触发换主。

适配器可在查询错误的 `partialMeasurement` 中保留 `pool`、`at`、`used` 和 `missing`。有效的零用量写入 `used`，缺失的维度在 `missing` 中说明原因。对明确返回 `empty_usage` 的维度，适配器可指定 `probeOnEmpty`。控制器每个计费窗口至多向正式入口读取一次当前主节点身份，先持久化再请求。重启不会重复探测。后续检查在 `measurements` 中记录缺失原因、探测结果和恢复用时。

### 同步预算与恢复

每个服务器池在主数据之外保留一份已验证的独立备份。控制器优先更新可写的现有备份，再按配置顺序检查其他节点。接收端必须有独立存储和足够的暂存空间。遇到额度或空间不足时继续检查下一个候选节点。未选中的节点仍可在之后接管，批次中的 `not_selected` 表示本轮无需再复制。

适配器为每个计费维度提供报价。同步可用额度受切换线和迁移预留共同约束。以写入次数为例，先取切换线与总额度减去迁移预留后的较小值，再扣除已用次数、统计延迟余量和未计入实测的有效占用。两端预算一起预留。若所有路径都已确认额度不足，跳过本次传输，业务继续运行。

统计暂缺时仍可尝试其他节点。控制器按 30、60、120、300 秒退避，之后每 300 秒重查，遵守适配器要求的更长间隔。控制器重启后从同一批次继续，直到窗口结束。可按日期查询预算、数据版本和各节点进度。

### 备份验证和空间回收

日志连续时，在独立存储区以现有备份为基础分片写入增量。超出日志保留范围时另建分页快照，传输时间会更长。中断后从已经提交的版本或页面继续。在新副本发布前保留上一份有效备份。

若接收节点接管服务，已封存且验证通过的原主可成为只读备份。新备份确认后，控制器再分批回收旧快照、分页回执和退出使用的存储代次。回收也消耗额度，预算不足时暂缓清理，短期内可能同时占用新旧快照的空间。

用 Node 的 `status` 或经身份验证的 `GET /controller/status?inventory=1` 查询。字段 `backup.current` 指明唯一有效备份的节点、代次、版本和批次。`lag` 是与当前主节点相差的提交数，新写入会使差值增大。无法确认时返回 `null`。`pending` 表示待清理项数，`storage` 显示存储用量。普通状态查询不会额外访问备机。

入口身份仅在暂停同步或同步接管尚未开放时返回 `batchId`。恢复服务后，可通过日期批次查看历史进度。

## 接入其他服务商

`adapter` 是相对于清单目录的本地模块路径。自建 Linux 或云主机可以直接使用 `./build/adapters/node.mjs`，该适配器按无计量的基础设施处理。需要独立的额度、部署或路由策略时，为对应节点提供适配脚本。相同计费账号应共用一个额度池。不同节点可使用不同脚本。

Cloudflare 示例见[适配器说明](https://github.com/aitingtingya-gpt-plugins/computer-bridge/blob/v0.2.8/gateway/adapters/cloudflare/README.md)。源码仓库和源码安装包都提供 `adapters/cloudflare/provider.mjs`。自定义的可执行配置可参考 `cluster.example.mjs`，它读取独立的 `cluster.nodes.json`。

每个节点脚本导出 `openNode(config,{directory,publicOrigin,sourceId})`。脚本返回的对象只描述一个节点：

| 接口 | 职责 |
|---|---|
| `pool`、`dimensions`、`measure(node, options)`、`verdict(sample,status)` | 返回额度池及按维度计量的数据、迁出条件和是否可对外服务；明确无计量的自建节点使用空维度。未知额度不作为合格证据。 |
| `quote(request)`、`quoteResult(request)`、`billingWindow(at)` | 给出预算账本作用域、已测余额、操作成本和原操作标识，不能支出时报拒绝；计费窗口返回可稳定比较的标识。每端使用该节点的脚本报价；即使共用同一计费账户，也各按自己的成本、一起扣款或一起回滚。 |
| `deploy(generation)`、`availability(generation)` | 准备或核实指定代次；可配置幂等的预置程序。可用性区分可用、明确不可用、未知。 |
| `peer(generation)` | 返回这个代次的传输路由、阶段控制和业务复制接口。包括匿名接管、封写、按模块导入与验证、同步暂停/恢复、固定水位快照和增量；账号撤销、附件字节、设备操作索引都属于迁移数据。 |

实现计量的节点在收到 `options.confirmAt` 时，应以该毫秒时间戳为截止时间发起独立查询，跳过首次查询的缓存。`quoteResult` 用于区分报价成功、统计未知、确认不足、窗口结束和配置错误，原有 `quote` 接口仍可使用。

内置控制器提供固定入口、SQLite 状态与排他租约、封存档及定时唤醒。需要其他存储或独立路由服务时可指定本地 `controlAdapter`，导出 `openControl(spec,context)`：`openStore(path)` 替换存储，`startWake(callback,intervalMs)` 安装唤醒并返回清理函数；`routeDriver` 替换内置监听（不再填写 `listen`）。直接路由驱动的 `publish(intent)` 发布**匿名连接**，`readback(intent)` 必须通过正式入口读取真实后端的节点、迁移 ID、代次和阶段。现有 Pages 自定义域名解绑/重绑是冷切模式；需要立即接入等待页时使用固定入口。
