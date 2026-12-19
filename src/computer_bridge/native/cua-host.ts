/** Bridge owns the transport and lifetime. DSH's standalone MCP profile owns the
 * three tools, program execution, native channels, image projection and consent. */
import {Context} from '@deepseek-ai/cordis'
import {Client, InMemoryTransport} from '@modelcontextprotocol/client'
import {createCuaMcpServer} from '@deepseek-ai/dsh-cua-mcp'
import * as macOS from '@deepseek-ai/dsh-cua-macos'
import * as windows from '@deepseek-ai/dsh-cua-windows'
import ComputerUse from '@deepseek-ai/dsh-computer-use'
import Tools from '@deepseek-ai/dsh-tools'
import * as nativeRegistry from '@deepseek-ai/dsh-tool-registry-native'
import AttachmentStore from '@deepseek-ai/dsh-attachment-local'
import Storage from '@deepseek-ai/dsh-storage'
import * as storageJson from '@deepseek-ai/dsh-storage-json'
import * as storageDomain from '@deepseek-ai/dsh-storage-domain'
import Subprocess from '@deepseek-ai/dsh-subprocess-local'
import Files from '@deepseek-ai/dsh-fs-sandbox'
import UserQuestions from '@deepseek-ai/dsh-user-questions'
import {agentCarrier} from '@deepseek-ai/dsh-agent'
import {NodeConfig} from '@deepseek-ai/dsh-ptc-runtime-node/config'
import {join} from 'node:path'
import {Console} from 'node:console'
import {createInterface} from 'node:readline'
import {readFileSync} from 'node:fs'

interface Configuration {
  cwd: string
  profile: string
  storage: string
  helper: string
  sandbox_prefix: string[]
  roots: string[]
}
const config: Configuration = JSON.parse(readFileSync(process.argv[2], 'utf8'))
const send = (value: unknown) => process.stdout.write(JSON.stringify(value) + '\n')
globalThis.console = new Console({stdout: process.stderr, stderr: process.stderr})
const ctx = new Context()
const lifetime = new AbortController()
const client = new Client({name: 'computer-bridge', version: '1'})
const programLimits = NodeConfig({})
let program: string | undefined
let host: Awaited<ReturnType<typeof createCuaMcpServer>> | undefined

/** One MCP connection, no language model or turn-taking session. */
async function mountConnection(owner: Context) {
  const sections = new Map<string, {name: string; text: string | (() => string)}>()
  const policy = {mode: 'workspace-write', workspaceRoot: config.roots[0], additionalWritableRoots: config.roots.slice(1)}
  let connection: any
  owner.provide('profileContext', {dir: config.profile})
  owner.provide('workingDirectory', {async ensure() {return config.cwd}})
  owner.provide('sandboxPolicy', {defaultMode: policy.mode, resolve() {return {...policy, sessionId: connection?.id}}})
  owner.provide('sandbox', {
    async confine(argv: string[], requested: typeof policy, signal: AbortSignal) {
      signal.throwIfAborted()
      if (requested.mode !== policy.mode || !config.sandbox_prefix.length) throw new Error('CUA requires workspace confinement')
      return {argv: [...config.sandbox_prefix, ...argv], enforcement: process.platform === 'win32' ? 'partial' : 'full',
        denialSignatures: ['access is denied', 'access to the path', 'permission denied', 'operation not permitted'],
        runnerFailureRules: [{allowedExitCodes: [127], fatalSignatures: ['computer-bridge-sandbox: ']}]}
    },
  })
  owner.provide('systemPrompt', {
    tools() { return () => {} },
    section(section: {name: string; text: string | (() => string)}) {
      sections.set(section.name, section)
      return () => sections.delete(section.name)
    },
    getSectionOrder() {return 0},
    async assemble() {
      return {sections: Array.from(sections.values(), section => ({name: section.name,
        text: typeof section.text === 'string' ? section.text : section.text()}))}
    },
  })
  owner.provide('agentPresets', {
    async resolve() { return {id: 'cua-mcp'} },
    async mount() {},
    composedPreset() { return 'cua-mcp' },
  })
  owner.provide('agents', {
    list() {return connection ? [connection] : []},
    get(id: string) {return connection?.id === id ? connection : undefined},
    withInitiator<T>(_agent: unknown, run: () => T) {return run()},
    turnBoundaryOf() {return {lastTurn: 0, openTurnStartSeq: null}},
    async create({sessionId, meta, setup}: {sessionId: string; meta: object; setup: (scope: Context) => Promise<void>}) {
      let active: AbortController | undefined
      let idle = Promise.resolve()
      let seq = 0
      const session = {id: sessionId, header: {id: sessionId, ...meta}, firstLiveSeq: 0,
        append(type: string, data: object) {
          const event = {seq: seq++, type, data}
          owner.emit('session/event', session, event)
          return event
        }}
      const fiber = ctx.plugin({name: 'cua-connection', inject: ['tools', 'systemPrompt'], async apply(scope: Context) {
        connection = {
          id: sessionId, session, ctx: scope, inbox: {nextStep: [], nextTurn: []},
          async runMaintenance<T>(run: (signal: AbortSignal) => Promise<T>) {
            const abort = new AbortController()
            active = abort
            const task = run(AbortSignal.any([lifetime.signal, abort.signal]))
            idle = task.then(() => {}, () => {})
            try {return await task} finally {active = undefined}
          },
          cancel() {active?.abort()},
          whenIdle() {return idle},
        }
        await setup(scope)
      }})
      await fiber
      await owner.serial(agentCarrier(connection), 'agent/created', {agent: connection})
      return {agent: connection, async dispose() {
        connection.cancel()
        await connection.whenIdle()
        await owner.parallel(agentCarrier(connection), 'agent/disposed', {agent: connection})
        await fiber.dispose()
        connection = undefined
      }}
    },
  })
}

async function start() {
  await ctx.plugin(mountConnection)
  await ctx.plugin(Storage)
  await ctx.plugin(storageJson, {root: join(config.profile, 'storage')})
  await ctx.plugin(storageDomain, {backend: 'json'})
  await ctx.plugin(Subprocess)
  await ctx.plugin(Files)
  await ctx.plugin(AttachmentStore, {dshHome: config.storage})
  await ctx.plugin(Tools)
  await ctx.plugin(nativeRegistry)
  await ctx.plugin(UserQuestions)
  await ctx.plugin(ComputerUse)
  await ctx.plugin(process.platform === 'win32' ? windows : macOS, {
    agentPreset: 'ptc', offerSkill: false, blockSystemInput: false,
    requireSystemInputApproval: false, helperPath: config.helper, screenshotTarget: {longEdge: 2048, maxBytes: 2097152},
  })
  host = await createCuaMcpServer(ctx, {consent: 'allow', cwd: config.cwd, signal: lifetime.signal})
  const [left, right] = InMemoryTransport.createLinkedPair()
  await host.server.connect(right)
  await client.connect(left)
  const {tools} = await client.listTools()
  if (tools.length !== 3) throw new Error('DSH CUA provider did not initialize')
  send({event: 'ready', tools})
}

async function perform(id: string, method: string, args: Record<string, any>) {
  const access = ctx.cuaAccess
  switch (method) {
    case 'applications': return await access.applications()
    case 'revoke': await access.revoke(args.application); return await access.applications()
    case 'retry_approval': await access.retryApproval(args.application); return await access.applications()
    case 'permissions': return await access.systemStatus()
    case 'request_permission': return await access.requestPermission(args.permission, 'zh-CN')
    case 'open_settings': await access.openSettings(args.permission, 'zh-CN'); return {}
    case 'cua_run_code':
      if (program) throw new Error('A desktop program is already running in this session')
      program = id
      break
    case 'cua_reset':
    case 'cua_get_api_reference': break
    default: throw new Error('Unknown desktop action')
  }
  try {
    return await client.callTool({name: method, arguments: args}, {
      timeout: programLimits.maxTimeoutMs! + programLimits.graceMs!, signal: lifetime.signal,
    })
  } finally {
    if (program === id) program = undefined
  }
}

const errorValue = (error: unknown) => ({code: 'cua_runtime', message: error instanceof Error ? error.message : String(error)})
const input = createInterface({input: process.stdin, terminal: false})
try {
  await start()
  for await (const line of input) {
    const {id, method, args = {}} = JSON.parse(line)
    if (method === 'close') break
    void perform(id, method, args).then(result => send({id, result}), error => send({id, error: errorValue(error)}))
  }
} catch (error) {
  send({event: 'failure', error: errorValue(error)})
  console.error(error)
  process.exitCode = 1
} finally {
  lifetime.abort()
  input.close()
  await client.close().catch(() => {})
  await host?.dispose()
  await ctx.fiber.dispose()
}
