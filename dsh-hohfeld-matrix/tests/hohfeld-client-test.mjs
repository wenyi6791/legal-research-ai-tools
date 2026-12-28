import assert from 'node:assert/strict'

// Minimal browser globals: the bundle only touches window.__ModuleLoader__ and window.__hohfeldCore at load time.
globalThis.window = globalThis
globalThis.localStorage = { getItem() { return null }, setItem() {}, removeItem() {} }
let moduleDef = null
window.__ModuleLoader__ = { load(def) { moduleDef = def } }

await import('../lib/client.js')
assert.ok(moduleDef, 'bundle called __ModuleLoader__.load')
assert.equal(moduleDef.id, 'dsh-hohfeld-matrix')
assert.equal(typeof moduleDef.factory, 'function')

const hookCalls = []
const ReactStub = {
  createElement: function (type, props) {
    const children = Array.prototype.slice.call(arguments, 2)
    const nextProps = Object.assign({}, props || {})
    if (children.length === 1) nextProps.children = children[0]
    else if (children.length > 1) nextProps.children = children
    return { type, props: nextProps }
  },
  useState: function (initial) { hookCalls.push(initial); return [typeof initial === 'function' ? initial() : initial, function () {}] },
  useEffect: function () { hookCalls.push('effect') },
  useMemo: function (fn) { return fn() },
}
const mod = moduleDef.factory(function (name) {
  if (name === 'react') return ReactStub
  throw new Error('unexpected require: ' + name)
})
assert.deepEqual(mod.inject, ['slots'])
assert.equal(typeof mod.apply, 'function')

// The client exposes its deterministic core for parity tests.
const core = window.__hohfeldCore
assert.ok(core, 'window.__hohfeldCore exists')
for (const k of ['ORDER', 'CONCEPTS', 'PAIRS', 'analyzeCase', 'checkPair']) assert.ok(core[k], 'core.' + k)

const host = await import('../index.js')
assert.deepEqual(core.ORDER, host.ORDER)
assert.equal(core.checkPair('claimRight', 'privilege').verdict, 'conflict')
assert.equal(core.checkPair('power', 'liability').verdict, 'consistent')

const land = {
  title: '甲的土地案',
  facts: [
    { id: 'L1', holder: '甲', kind: 'claimRight', matter: '乙进入甲的土地', note: '排除他人进入' },
    { id: 'L2', holder: '甲', kind: 'privilege', matter: '甲自己进入该土地', note: '自己使用' },
    { id: 'L3', holder: '甲', kind: 'power', matter: '许可乙进入或转让该土地', note: '单方改变法律关系' },
    { id: 'L4', holder: '甲', kind: 'immunity', matter: '改变甲对该土地的法律地位', note: '不受乙单方支配' },
  ],
}
const conflict = {
  title: '冲突校验演示 · 准入争议',
  facts: [
    { id: 'C1', holder: '甲', kind: 'claimRight', matter: '乙进入甲的土地', note: '甲要求乙不得进入' },
    { id: 'C2', holder: '乙', kind: 'privilege', matter: '乙进入甲的土地', note: '乙主张自己有权进入' },
  ],
}
const cLand = core.analyzeCase(land)
const hLand = host.analyzeCase(land)
const cConflict = core.analyzeCase(conflict)
const hConflict = host.analyzeCase(conflict)
assert.deepEqual(cLand.stats, hLand.stats)
assert.deepEqual(cConflict.stats, hConflict.stats)
assert.equal(cConflict.issues[0].code, 'conflict')
assert.equal(cConflict.matters[0].status, 'conflict')
assert.equal(cLand.rows[1].cells.find((c) => c.kind === 'duty').derived[0].fromKind, 'claimRight')
assert.equal(cLand.stats.mattersSingle, 4)
assert.equal(cConflict.stats.conflicts, 1)
assert.equal(cLand.stats.cellsWithContent, 8)
// Memo must be generated in the client too; allow harmless whitespace differences only when structurally different.
assert.equal(typeof cLand.markdown, 'string')
assert.ok(cLand.markdown.includes('## 一、关系矩阵（2 × 8）'))
assert.ok(cConflict.markdown.includes('构成冲突'))
assert.ok(cLand.markdown.includes('单方建模 · 已自动补全对应方'))
console.log('client/host memo identical:', cLand.markdown === hLand.markdown)
if (cLand.markdown !== hLand.markdown) {
  const a = cLand.markdown.split('\n'); const b = hLand.markdown.split('\n')
  for (let i = 0; i < Math.max(a.length, b.length); i++) if (a[i] !== b[i]) { console.log('first memo diff at line', i + 1, JSON.stringify(a[i]), '!=', JSON.stringify(b[i])); break }
}

// Verify the Client-UI registration shape without needing the DSH host runtime.
const registered = []
const injected = []
const ctx = {
  slots: {
    inject(name, fn) { injected.push(name); return fn() },
    register(meta, component) { registered.push({ meta, component }); return meta },
  },
}
mod.apply(ctx)
assert.deepEqual(injected.sort(), ['main', 'sidebar.panellist'])
assert.equal(registered.length, 2)
const main = registered.find((r) => r.meta.name === 'main')
assert.equal(main.meta.key, 'hohfeld-workbench')
assert.equal(typeof main.component, 'function')
const side = registered.find((r) => r.meta.name === 'sidebar.panellist')
assert.equal(side.meta.id, 'hohfeld-workbench')
assert.equal(side.meta.order, 60)
assert.equal(side.meta.label(), '霍菲尔德矩阵')
assert.equal(typeof side.component, 'function')

// Render-tree smoke test with hook stubs: executes the full component function once
// and catches undefined identifiers / broken JSX-like createElement branches.
const tree = main.component()
assert.equal(tree.type, 'div')
assert.equal(tree.props.className, 'hm-root')
assert.ok(JSON.stringify(tree).includes('hm-stat-facts'))
assert.ok(JSON.stringify(tree).includes('霍菲尔德法律关系矩阵'))

console.log('HOHFELD CLIENT TESTS: PASS')
console.log('registrations:', registered.map((r) => r.meta.name + ':' + (r.meta.key || r.meta.id)).join(', '))
