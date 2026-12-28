// review-lab-pipelines — DSH bundle 入口。
//
// 只做一件事：把随包的 2 个技能目录（review-gen / gap-analysis）注册成 DSH 技能。
// 技能正文里的相对引用（roles/**、references/**）经 directory resourceBase 解析到技能目录，
// 因此在任意 cwd 下都能读角色卡（progressive disclosure：只有真派发时才读那张卡）。
//
// 设计约束（沿用论衡踩过的坑）：
//   1. **入口不 import 宿主包**——peerDependency 只是元数据；宿主用 pnpm 安装时未声明依赖解析不到，
//      静态 import 会让「入口 import 失败 → 技能也不注册」。本文件只用 node: 内置模块。
//   2. **技能名唯一真源 = SKILL.md frontmatter 的 name**；与目录名不一致时响亮警告，不静默。
//   3. **收下 disposer**——宿主 HMR / 插件重载时把技能贡献移除，避免残留（论衡 v19.11.2 同型修复）。
//   4. 解析失败不静默：frontmatter 缺失时用兜底 description 注册，但打警告并指出文件路径。
import { appendFileSync, existsSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

export const name = 'review-lab-pipelines'
export const inject = ['skills']

const PACKAGE_ROOT = dirname(dirname(fileURLToPath(import.meta.url)))

// 加载期诊断：技能注册失败在宿主里是**静默**的（包进了 bundles ≠ 入口被执行，入口抛错也只是一行
// warning），而这正是本包最容易坏的地方（加/删一行 patch、技能名撞车、宿主服务改名）。
// 所以任何异常都往包根写一行 DIAG.log——只在失败时写，成功不产生噪音。
const DIAG_PATH = join(PACKAGE_ROOT, 'DIAG.log')
function diag(stage, error) {
  try {
    const detail = error ? ` ${error.stack || error.message || String(error)}` : ''
    appendFileSync(DIAG_PATH, `${new Date().toISOString()} ${stage}${detail}\n`, 'utf8')
  } catch {
    /* 诊断自身绝不抛错（否则把诊断变成新的故障源） */
  }
}

const SKILLS = [
  {
    dir: 'review-gen',
    fallback: 'review-gen：中文文献综述生成流水线（检索→筛选→提取→大纲→逐节写作→评审→润色→终审），4 个研究判断闸口人在环；把 review-lab 的 7 个 OpenCode agent 映射为 7 张角色卡。',
  },
  {
    dir: 'gap-analysis',
    fallback: 'gap-analysis：研究缺口识别与核验流水线（抽取→三档核验→四维侦察→末端裁决），把 5 个 OpenCode agent 映射为 5 张角色卡。',
  },
]

/** 极简 frontmatter 拆分：只认首行 `---` 起的 `key: value` 单行标量。够用即可，不引 YAML 依赖。 */
export function splitFrontmatter(text) {
  const normalized = text.replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
  if (!normalized.startsWith('---\n')) return { fields: {}, body: normalized, parsed: false }
  const end = normalized.indexOf('\n---', 3)
  if (end === -1) return { fields: {}, body: normalized, parsed: false }
  const head = normalized.slice(4, end)
  const body = normalized.slice(end + 4).replace(/^\n+/, '')
  const fields = {}
  for (const line of head.split('\n')) {
    const m = /^([A-Za-z0-9_-]+):\s*(.*)$/.exec(line.trim())
    if (!m) continue
    let value = m[2].trim()
    if ((value.startsWith('"') && value.endsWith('"')) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1)
    }
    if (value) fields[m[1]] = value
  }
  return { fields, body, parsed: Object.keys(fields).length > 0 }
}

export function apply(ctx, config = {}) {
  const quiet = config?.quiet === true
  // 必须以**成员调用**写 `logger.warn(...)`：宿主 LoggerService 的方法拿的是 `this`
  // （cordis lib/index.js:1228 的 `<computed>`），先取到局部变量再 `fn(msg)` 会丢接收者，
  // 报 `TypeError: this is not a function`——而这个错会冒泡成「整包未激活、技能全没注册」。
  // 日志本身绝不能成为故障源：整段 try 包住，失败只落诊断。
  const say = (level, msg) => {
    if (quiet && level === 'info') return
    const text = `[review-lab-pipelines] ${msg}`
    try {
      const logger = ctx?.logger
      if (!logger) return
      if (level === 'warn') logger.warn?.(text)
      else logger.info?.(text)
    } catch (error) {
      diag(`logger.${level} failed: ${msg}`, error)
    }
  }

  if (!ctx?.skills?.register) {
    diag('no skills service')
    say('warn', '宿主没有 skills 服务（ctx.skills.register 缺失）——2 个技能未注册；这是宿主违约，不是本包的降级路径。')
    return
  }

  const registerAll = () => {
    const disposers = []
    for (const spec of SKILLS) {
      const skillDir = join(PACKAGE_ROOT, 'skills', spec.dir)
      const skillPath = join(skillDir, 'SKILL.md')
      if (!existsSync(skillPath)) {
        diag(`missing SKILL.md: ${skillPath}`)
        say('warn', `技能目录缺 SKILL.md，跳过：${skillPath}`)
        continue
      }
      const { fields, body, parsed } = splitFrontmatter(readFileSync(skillPath, 'utf8'))
      const skillName = fields.name ?? spec.dir
      if (!parsed) {
        say('warn', `SKILL.md frontmatter 未解析（首行须为成行 ---、需闭合），已退回兜底 description：${skillPath}`)
      }
      if (skillName !== spec.dir) {
        say('warn', `技能名与目录名不一致：frontmatter "${skillName}" ≠ 目录 "${spec.dir}"——按 frontmatter 注册（宿主按 name 去重）。`)
      }
      try {
        disposers.push(
          ctx.skills.register({
            name: skillName,
            source: 'runtime',
            description: fields.description ?? spec.fallback,
            ...(fields.whenToUse ? { whenToUse: fields.whenToUse } : {}),
            content: body,
            resourceBase: { kind: 'directory', path: skillDir },
          }),
        )
      } catch (error) {
        diag(`register threw: ${skillName}`, error)
        say('warn', `技能注册失败（该技能不可用，其余继续）：${skillName}——${String(error?.message || error)}`)
      }
    }
    say('info', `已注册 ${disposers.length} 个技能（review-gen / gap-analysis），共 12 张角色卡。`)
    return () => {
      for (const dispose of disposers) {
        try {
          dispose?.()
        } catch (e) {
          say('warn', `注销技能失败（忽略，继续注销其余）：${String(e?.message || e)}`)
        }
      }
    }
  }

  if (typeof ctx.effect === 'function') {
    try {
      ctx.effect(registerAll)
    } catch (error) {
      diag('ctx.effect threw', error)
      throw error
    }
  } else {
    registerAll()
  }
}
