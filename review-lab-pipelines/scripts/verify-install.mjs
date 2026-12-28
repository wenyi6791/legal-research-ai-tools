#!/usr/bin/env node
// verify-install.mjs — 可移植自检。不依赖原始资料目录、不联网、不写盘（除失败时入口自己写的 DIAG.log）。
//
// 用途：把本包拷到**另一台设备**后，安装前后各跑一次 `node scripts/verify-install.mjs`，
// 确认包本身完整、入口能注册出 2 个技能。它不替代宿主的 install_bundle，只证明「包是好的」。
//
// 退出码：0 = 全部通过；1 = 有 FAIL。

import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const EXPECT = { 'review-gen': 7, 'gap-analysis': 5 }
let pass = 0
let fail = 0

function ok(label, detail = '') {
  pass += 1
  console.log(`PASS  ${label}${detail ? ' — ' + detail : ''}`)
}
function bad(label, detail = '') {
  fail += 1
  console.log(`FAIL  ${label}${detail ? ' — ' + detail : ''}`)
}
function check(label, cond, detail = '') {
  cond ? ok(label, detail) : bad(label, detail)
}

// 1. package.json 形态
const pkgPath = join(ROOT, 'package.json')
check('package.json 存在', existsSync(pkgPath))
let pkg = {}
try {
  pkg = JSON.parse(readFileSync(pkgPath, 'utf8'))
} catch (e) {
  bad('package.json 可解析', String(e.message))
}
check('type = module', pkg.type === 'module', String(pkg.type))
check('main 指向 lib/index.js', pkg.main === 'lib/index.js', String(pkg.main))
check('dsh.bundle.patch 已声明', pkg.dsh?.bundle?.patch === './cordis.patch.yml', String(pkg.dsh?.bundle?.patch))
check('name 非空', typeof pkg.name === 'string' && pkg.name.length > 0, String(pkg.name))
check('version 非空', typeof pkg.version === 'string' && pkg.version.length > 0, String(pkg.version))

// 2. patch：自注册行 + 无加载期表达式
const patchPath = join(ROOT, 'cordis.patch.yml')
check('cordis.patch.yml 存在', existsSync(patchPath))
if (existsSync(patchPath)) {
  const patch = readFileSync(patchPath, 'utf8').replace(/\r\n/g, '\n')
  // 去掉整行注释再判：注释里说明「零 !!js」不算违规，只有真实 YAML 值里的 !!js 才是加载期执行面。
  const patchCode = patch
    .split('\n')
    .filter((line) => !/^\s*#/.test(line))
    .join('\n')
  check('patch 含自注册行（id/name 与包名一致）', new RegExp(`id:\\s*${pkg.name}|name:\\s*${pkg.name}`).test(patchCode))
  check('patch 不含 !!js 加载期表达式', !patchCode.includes('!!js'))
}

// 3. 入口：不 import 宿主包、不含本机绝对路径
const entryPath = join(ROOT, 'lib', 'index.js')
check('入口 lib/index.js 存在', existsSync(entryPath))
if (existsSync(entryPath)) {
  const entry = readFileSync(entryPath, 'utf8')
  check('入口不 import 宿主包（@deepseek-ai/*）', !/from\s+['"]@deepseek-ai\//.test(entry))
  check('入口不含本机绝对路径（盘符:\）', !/[A-Za-z]:\\/.test(entry))
}

// 4. 角色卡：数量、frontmatter、正文长度
for (const [dir, expected] of Object.entries(EXPECT)) {
  const rolesDir = join(ROOT, 'skills', dir, 'roles')
  if (!existsSync(rolesDir)) {
    bad(`${dir}/roles 存在`)
    continue
  }
  const cards = readdirSync(rolesDir).filter((f) => f.endsWith('.md'))
  check(`${dir} 角色卡数量 = ${expected}`, cards.length === expected, `实际 ${cards.length}`)
  let allGood = true
  for (const f of cards) {
    const text = readFileSync(join(rolesDir, f), 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
    if (!text.startsWith('---\n')) allGood = false
    const fm = text.split('\n---')[0]
    if (!/^role:\s*\S/m.test(fm) || !/^pipeline:\s*\S/m.test(fm) || !/^roleKind:\s*(primary|subagent)\s*$/m.test(fm)) allGood = false
    if (text.length < 800) allGood = false
  }
  check(`${dir} 每张卡有 role/pipeline/roleKind 且正文非空`, allGood)
  const skillMd = join(ROOT, 'skills', dir, 'SKILL.md')
  check(`${dir}/SKILL.md 存在`, existsSync(skillMd))
  if (existsSync(skillMd)) {
    const t = readFileSync(skillMd, 'utf8').replace(/^\uFEFF/, '').replace(/\r\n/g, '\n')
    check(`${dir}/SKILL.md frontmatter name = 目录名`, new RegExp(`^name:\\s*"?${dir}"?\\s*$`, 'm').test(t))
    check(`${dir}/SKILL.md 提到 roles/ 与 subagent`, t.includes('roles/') && t.includes('subagent'))
  }
}

// 5. 入口真跑一遍：假 ctx，看能否注册出 2 个技能
const registered = []
const fakeCtx = {
  logger: { info() {}, warn() {}, error() {}, debug() {} },
  effect(fn) {
    return fn()
  },
  skills: {
    register(skill) {
      registered.push(skill)
      return () => {}
    },
  },
}
try {
  const mod = await import(pathToFileURL(entryPath).href)
  check('入口导出 apply()', typeof mod.apply === 'function')
  check('入口导出 name = ' + pkg.name, mod.name === pkg.name, String(mod.name))
  if (typeof mod.apply === 'function') {
    mod.apply(fakeCtx, {})
    check('注册出 2 个技能', registered.length === 2, `实际 ${registered.length}`)
    const names = registered.map((s) => s.name).sort()
    check('技能名齐全', JSON.stringify(names) === JSON.stringify(['gap-analysis', 'review-gen']), names.join(','))
    for (const s of registered) {
      check(`技能 ${s.name} 带 resourceBase 目录且存在`, s.resourceBase?.kind === 'directory' && existsSync(s.resourceBase.path))
      check(`技能 ${s.name} 正文非空（>2500 字符）`, typeof s.content === 'string' && s.content.length > 2500, String(s.content?.length))
      const rolesDir = join(s.resourceBase.path, 'roles')
      check(`技能 ${s.name} 的 roles/ 可列出`, existsSync(rolesDir) && statSync(rolesDir).isDirectory())
    }
  }
} catch (e) {
  bad('入口可被 import 并执行 apply()', String(e.message))
}

console.log(`\n${pass} 项通过，${fail} 项失败`)
process.exit(fail === 0 ? 0 : 1)
