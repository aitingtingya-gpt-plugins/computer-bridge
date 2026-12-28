# Cloudflare 多节点适配器

单站部署见[源码安装说明](https://github.com/aitingtingya-gpt-plugins/computer-bridge/blob/v0.2.8/源码安装说明.md)。本目录提供按节点接入的 Worker 和 Pages 适配器，以及固定入口和云端调度器。以下路径从仓库的 `gateway` 或源码安装包的 `server` 目录起算。先执行 `npm ci` 和 `npm run build`。

## 加入通用控制器

在[集群清单](../../cluster.example.json)中将相应节点的 `adapter` 设成 `./adapters/cloudflare/provider.mjs`。同一清单可以包含 Node 节点。每个 Cloudflare 节点填写以下字段。

| 字段 | 用途 |
|---|---|
| `id`、`accountId`、`origin` | 节点名、所属账号和控制器访问的 HTTPS 源站。额度池按账号划分。 |
| `endpoint`、`projectName` | 使用 Pages 时填 `pages` 和项目名，源站为对应的 `https://<projectName>.pages.dev`。使用 Worker 时填写 Worker 源站。 |
| `tokenEnv`、`originTokenEnv`、`usageTokenEnv` | 保存控制口令、源站口令、Analytics 令牌的环境变量名。 |
| `provision` | 可选的本地部署程序，相对清单目录解析，参数为节点 ID 和代次。 |
| `quota`、`accountPolicy` | 节点成本模型与采样策略。按自己的账号方案和实际用量填写。 |

`quota.dimensions` 为对象数组，每项含 `key`、`limit`、`migrateIn`、`migrateOut`、`burnPerMs`，可另设迁出比例 `threshold` 与服务比例 `serviceThreshold`。必须计入 `workers`。除 `workers`、`do_writes` 外的维度，在 `quota.queries` 补充查询。相同账号使用一致的用量和成本模型。

按 [quota-policy.mjs](quota-policy.mjs) 导出的 `replicationOperations` 填写 `quota.operationCosts`。每个操作用 `base` 和 `perUnit` 按维度描述成本，至少一项为正。计量 `do_writes` 时，`apply_delta.perUnit.do_writes` 覆盖每次变更。另设 `quota.transferCosts.source` 和 `quota.transferCosts.target` 两侧的成本。额度和计费窗口由适配器读取，缺少所需用量时节点不会被视为空闲容量。

## 部署节点与固定入口

1. 为每个账号准备 Hub Worker 和独立的存储绑定。接入已有部署时，使用 [hub-config.mjs](hub-config.mjs) 的 `cloudflareHubConfiguration` 生成配置，指定 `nodeId`、初始主节点 `sourceId`、现有 Wrangler 配置 `config`、统一的 `publicOrigin`、原 OAuth 的 `legacyOAuth.accountId` 与 `legacyOAuth.namespaceId`。使用静态资源时提供构建后的绝对目录 `assetsDirectory`。保留原有存储迁移和授权记录。按生成配置的 `secrets.required` 设置 Worker 密钥。各节点共享 `BRIDGE_SECRET` 和 `BRIDGE_CLUSTER_WRAP_KEY`，后者为 32 个随机字节的无填充 Base64URL 编码。各节点分别配置 `PILOT_CONTROL_TOKEN` 和 `PILOT_ORIGIN_TOKEN`。
2. 使用 Pages 节点时，准备与 Hub 同账号的独立 Pages 项目，复制 [node.example.json](node.example.json) 到私有目录。填写项目、Hub、分支、代次和凭据变量名。命令 `node adapters/cloudflare/deploy.mjs private/node.json private/node-receipts.json` 部署该节点并保存回执。固定入口保护模式使用 `originTokenSha256` 绑定源站口令的 SHA256。正式地址与源站地址分开。
3. 需要全云端调度时，在私有清单中配置 `publicOrigin`、`nodes`、`schedulerNode`、`schedulerName`、`frontProject` 和 `controller`。固定入口使用独立的 Pages 项目，和调度 Worker 在同一账号。将 `controller.sourceId`、`initialGeneration`、`initialMigrationId` 设为当前写入节点的真实状态。每个节点提供 `id`、`accountId`、`projectName`、`origin`、`quota` 和凭据引用。一个集群只启用一个批次调度器。
4. 节点的 `pagesCredential`、`workerCredential`、`controlCredential`、`originCredential`、`usageCredential` 均使用引用，例如 `{"type":"env","name":"SECOND_PAGES_TOKEN"}`。也可用 `{"type":"file","path":"node.token"}` 引用私有目录中权限为 600 的文件，或在 macOS 上使用 `type: keychain` 并指定 `service`、`account`。令牌文件和回执存放在版本控制与站点资源目录之外。

按需运行下面的命令。`deploy` 会写入所选的云账号。部署调度器时生成的控制凭据保存在私有清单旁，后续查询和更新继续使用同一目录。

```sh
node adapters/cloudflare/deploy-daily-scheduler.mjs private/cluster.json dry-run
node adapters/cloudflare/deploy-daily-scheduler.mjs private/cluster.json deploy
node adapters/cloudflare/deploy-fixed-front.mjs private/cluster.json prepare
node adapters/cloudflare/deploy-fixed-front.mjs private/cluster.json deploy
node adapters/cloudflare/deploy-fixed-front.mjs private/cluster.json check
node adapters/cloudflare/deploy-daily-scheduler.mjs private/cluster.json status
```

固定入口部署与域名绑定是独立步骤。已有自定义域名从旧 Pages 项目迁入时，使用 [handoff-front-domain.mjs](handoff-front-domain.mjs) 的 `prepare`、`apply`、`arm` 流程，按原项目、目标部署、DNS 记录和写入代次固定交接对象。日常切换由固定入口更新后端路由，保留对外地址。固定入口与调度器同样消耗所属账号的额度。

## 额度统计与恢复

默认切换线为 90%。首次按账号汇总用量，达到切换线时跳过缓存，以相同截止时间逐小时统计并累加。请求数、数据库读取和写入分别记录。Workers 请求统计为空时，控制器每个计费窗口最多通过正式入口向当前主节点查询一次路由身份。无需提前访问备用节点。

同步前在线核对两端额度和暂存空间。某个节点的统计暂时不可用时，控制器可先检查其他候选节点。全池保留一份独立备份，新备份验证通过后再回收旧数据。可通过日期批次查看首次报价、重试时间、额度恢复和复制版本。详见[多服务器部署说明](https://github.com/aitingtingya-gpt-plugins/computer-bridge/blob/v0.2.8/docs/multi-server.md)。
