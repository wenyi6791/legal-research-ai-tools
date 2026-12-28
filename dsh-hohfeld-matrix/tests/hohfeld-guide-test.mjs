import assert from 'node:assert/strict'

// Load the real client bundle with the minimal browser globals it touches at import time.
globalThis.window = globalThis
globalThis.localStorage = { getItem() { return null }, setItem() {}, removeItem() {} }
let moduleDef = null
window.__ModuleLoader__ = { load(def) { moduleDef = def } }

await import('../lib/client.js')
assert.ok(moduleDef, 'bundle called __ModuleLoader__.load')
const bootstrap = moduleDef.factory(function (name) {
  if (name === 'react') return { createElement() {}, useState() {}, useEffect() {}, useMemo(fn) { return fn() } }
  throw new Error('unexpected require: ' + name)
})
assert.ok(bootstrap, 'factory returned module definition')
const core = window.__hohfeldCore
const host = await import('../index.js')

// 1) Every concept has a complete, host/client-identical guide.
assert.ok(core.GUIDES, 'client exposes GUIDES')
assert.deepEqual(core.GUIDES, host.GUIDES, 'host and client GUIDES are identical')
for (const k of core.ORDER) {
  const g = core.GUIDES[k]
  assert.ok(g && g.standard && g.standard.length > 10, k + ': standard')
  assert.ok(g.rationale.includes('{H}') && g.rationale.includes('{O}'), k + ': rationale placeholders')
  assert.ok(Array.isArray(g.requirements) && g.requirements.length >= 3, k + ': at least 3 requirements')
  assert.ok(g.caution && g.caution.length > 4, k + ': caution')
  const filled = core.fillRoles(g.rationale, '甲', '乙')
  assert.ok(!filled.includes('{H}') && !filled.includes('{O}'), k + ': all placeholders filled')
}
assert.ok(core.fillRoles(core.GUIDES.claimRight.rationale, '甲', '乙').includes('甲'))
assert.ok(host.reference('claimRight').guide.requirements.length >= 3, 'host reference includes guide')
assert.ok(host.reference().concepts.every((c) => c.guide && c.guide.standard), 'full reference includes guides')

// 2) Render the real component with stubbed hooks, including a selected matrix cell.
function createElement(type, props) {
  const children = Array.prototype.slice.call(arguments, 2)
  const nextProps = Object.assign({}, props || {})
  if (children.length === 1) nextProps.children = children[0]
  else if (children.length > 1) nextProps.children = children
  return { type, props: nextProps }
}

function renderWithSelected(selected) {
  let hookIndex = 0
  const ReactStub = {
    createElement,
    useState(initial) {
      const index = hookIndex++
      if (index === 6) return [selected, function () {}] // HohfeldWorkbench: caseData,holder,kind,matter,note,message,selected
      return [typeof initial === 'function' ? initial() : initial, function () {}]
    },
    useEffect() {},
    useMemo(fn) { return fn() },
  }
  const mod = moduleDef.factory(function (name) {
    if (name === 'react') return ReactStub
    throw new Error('unexpected require: ' + name)
  })
  const registered = []
  mod.apply({
    slots: {
      inject(name, fn) { return fn() },
      register(meta, component) { registered.push({ meta, component }); return meta },
    },
  })
  const main = registered.find((r) => r.meta.name === 'main')
  assert.ok(main, 'main component registered')
  hookIndex = 0
  return main.component()
}

function textOf(tree) {
  return JSON.stringify(tree)
}

// Explicit claimRight: why this cell + what it takes.
const landRight = renderWithSelected({ party: '甲', kind: 'claimRight' })
const landRightText = textOf(landRight)
assert.ok(landRightText.includes('hm-selected'), 'selected detail is rendered')
assert.ok(landRightText.includes('hm-why-explicit-L1'), 'explicit source reason is rendered')
assert.ok(landRightText.includes('为什么归入「权利」'), 'heading explains why this cell')
assert.ok(landRightText.includes('要成立 / 改成「权利」，需要什么'), 'heading lists what is needed')
assert.ok(landRightText.includes('规范基础'), 'claimRight requirements are rendered')
assert.ok(landRightText.includes('hm-guide-howto'), 'modeling steps are rendered')
assert.ok(landRightText.includes('甲（对乙）'), 'direct entry names holder and other party')

// Derived duty: the reason must mention it comes from the other side's claimRight.
const derivedDuty = renderWithSelected({ party: '乙', kind: 'duty' })
const derivedText = textOf(derivedDuty)
assert.ok(derivedText.includes('hm-why-derived-L1'), 'derived source reason is rendered')
assert.ok(derivedText.includes('权利 ↔ 义务'), 'derived reason shows the correlative pair')
assert.ok(derivedText.includes('要成立 / 改成「义务」，需要什么'), 'derived cell also shows requirements')

// Empty cell: still shows standards/requirements plus an invitation to build the fact.
const emptyCell = renderWithSelected({ party: '乙', kind: 'claimRight' })
const emptyText = textOf(emptyCell)
assert.ok(emptyText.includes('hm-guide-empty-note'), 'empty cell explains that it has no sources yet')
assert.ok(emptyText.includes('要成立 / 改成「权利」，需要什么'), 'empty cell still shows requirements')

// Every concept can be selected and rendered without throwing.
for (const k of core.ORDER) {
  const tr = renderWithSelected({ party: '甲', kind: k })
  assert.ok(textOf(tr).includes('为什么归入「' + core.CONCEPTS[k].zh + '」'), 'render guide for ' + k)
}

console.log('HOHFELD GUIDE TESTS: PASS')
console.log('GUIDES: 8 concepts; claimRight requirements=' + core.GUIDES.claimRight.requirements.length)
console.log('selected explicit:', landRightText.includes('hm-why-explicit-L1'))
console.log('selected derived:', derivedText.includes('hm-why-derived-L1'))
console.log('selected empty:', emptyText.includes('hm-guide-empty-note'))
